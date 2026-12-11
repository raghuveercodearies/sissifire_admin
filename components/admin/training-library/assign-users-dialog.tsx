"use client";

import { useEffect, useRef, useState } from "react";
import { Users, Search, X, Loader2, Check } from "lucide-react";
import toast from "react-hot-toast";
import {
    getAssignmentUsers,
    getResourceAssignments,
    updateResourceAssignments,
    type AssignmentUser,
    type TrainingResource,
} from "@/lib/admin-training-library";

type Props = {
    resource: TrainingResource;
    onClose: () => void;
    onSuccess: () => void | Promise<void>;
};

export default function AssignUsersDialog({ resource, onClose, onSuccess }: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const savingRef = useRef(false);
    const [selected, setSelected] = useState<Record<string, AssignmentUser>>({});
    const [users, setUsers] = useState<AssignmentUser[]>([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [searching, setSearching] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [searchError, setSearchError] = useState<string | null>(null);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [retry, setRetry] = useState(0);
    const [searchRetry, setSearchRetry] = useState(0);
    const [originalIds, setOriginalIds] = useState<string[]>([]);
    const ids = Object.keys(selected);
    const dirty = ids.length !== originalIds.length || ids.some(id => !originalIds.includes(id));

    useEffect(() => {
        const dialog = dialogRef.current;
        dialog?.showModal();
        return () => dialog?.close();
    }, []);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setLoadError(null);
        getResourceAssignments(resource.resource_id).then(data => {
            if (!active) return;
            setSelected(Object.fromEntries(data.assignments.map(a => [a.user_id, { user_id: a.user_id, name: a.name, email: a.email, is_active: true }])));
            setOriginalIds(data.assignments.map(a => a.user_id));
        }).catch(error => {
            if (active) setLoadError(error instanceof Error ? error.message : "Unable to load assignments");
        }).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [resource.resource_id, retry]);

    useEffect(() => {
        const controller = new AbortController();
        let active = true;
        setSearching(true);
        setSearchError(null);
        setUsers([]);
        const timer = window.setTimeout(async () => {
            try {
                const data = await getAssignmentUsers(search, controller.signal);
                if (active) setUsers(data.users);
            } catch (error) {
                if (active) setSearchError(error instanceof Error ? error.message : "Unable to search users");
            } finally { if (active) setSearching(false); }
        }, 300);
        return () => { active = false; window.clearTimeout(timer); controller.abort(); };
    }, [search, retry, searchRetry]);

    function toggle(user: AssignmentUser) {
        setSelected(previous => {
            const next = { ...previous };
            if (next[user.user_id]) delete next[user.user_id];
            else if (user.is_active) next[user.user_id] = user;
            return next;
        });
    }

    async function save() {
        if (loading || loadError || savingRef.current || !dirty) return;
        savingRef.current = true;
        setSaving(true);
        setSaveError(null);
        try {
            await updateResourceAssignments(resource.resource_id, { user_ids: ids });
        } catch (error) {
            setSaveError(error instanceof Error ? error.message : "Unable to save assignments");
            savingRef.current = false;
            setSaving(false);
            return;
        }
        toast.success("Assignments saved successfully");
        try { await onSuccess(); }
        catch { toast.error("Assignments saved, but refresh failed. Please refresh the page."); }
        finally { savingRef.current = false; setSaving(false); onClose(); }
    }

    function close() { if (!savingRef.current) onClose(); }

    return (
        <dialog ref={dialogRef} onCancel={event => { event.preventDefault(); close(); }} aria-labelledby="assignment-title" className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#100c17] p-0 text-foreground shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm">
            <header className="flex items-start justify-between border-b border-white/10 p-5">
                <div><h2 id="assignment-title" className="flex items-center gap-2 font-title text-lg font-semibold"><Users className="size-5 text-brand-soft" /> Assign Users</h2><p className="mt-2 text-sm text-copy-muted">{resource.title}</p></div>
                <button type="button" disabled={saving} onClick={close} aria-label="Close assignments" className="rounded-lg p-2 text-copy-muted hover:bg-white/5 disabled:opacity-40"><X className="size-5" /></button>
            </header>
            <div className="space-y-4 p-5">
                <p className="text-sm text-copy-soft">Selected users can view the preview and purchase this resource once it is published. Existing purchasers retain access.</p>
                {loading ? <p className="flex items-center gap-2 text-sm text-copy-muted"><Loader2 className="size-4 animate-spin" /> Loading assignments...</p> : loadError ? <div role="alert" className="rounded-xl border border-red-400/20 p-4 text-sm text-red-300">{loadError}<button type="button" onClick={() => setRetry(n => n + 1)} className="ml-3 underline">Retry</button></div> : <>
                    <div className="flex items-center justify-between"><h3 className="text-sm font-medium">Selected users ({ids.length})</h3><button type="button" disabled={saving || !ids.length} onClick={() => setSelected({})} className="text-xs text-copy-muted underline disabled:opacity-40">Clear selection</button></div>
                    <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">{Object.values(selected).map(user => <button type="button" key={user.user_id} disabled={saving} onClick={() => toggle(user)} className="inline-flex items-center gap-2 rounded-lg border border-brand/20 bg-brand/10 px-2 py-1 text-xs text-brand-soft" aria-label={`Remove ${user.email}`}>{user.name || user.email}<X className="size-3" /></button>)}{!ids.length && <p className="text-xs text-copy-muted">No users selected.</p>}</div>
                    <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-copy-muted" /><input aria-label="Search users" value={search} disabled={saving} onChange={e => setSearch(e.target.value)} placeholder="Search by name or email..." className="h-10 w-full rounded-xl border border-white/10 bg-black/10 pl-10 pr-3 text-sm outline-none focus:border-brand/50" /></div>
                    <div className="max-h-64 overflow-y-auto rounded-xl border border-white/10">
                        {searching ? <p className="flex items-center gap-2 p-4 text-sm text-copy-muted"><Loader2 className="size-4 animate-spin" /> Searching users...</p> : searchError ? <p role="alert" className="p-4 text-sm text-red-300">{searchError}<button type="button" onClick={() => setSearchRetry(n => n + 1)} className="ml-2 underline">Retry</button></p> : !users.length ? <p className="p-4 text-sm text-copy-muted">No matching users.</p> : users.map(user => <label key={user.user_id} className="flex items-center gap-3 border-b border-white/5 p-3 last:border-0 hover:bg-white/[0.025]"><input type="checkbox" checked={Boolean(selected[user.user_id])} disabled={saving || (!user.is_active && !selected[user.user_id])} onChange={() => toggle(user)} className="size-4 accent-brand" /><span className="min-w-0 flex-1"><span className="block truncate text-sm">{user.name || user.email}</span><span className="block truncate text-xs text-copy-muted">{user.email}{!user.is_active ? " · Inactive" : ""}</span></span>{selected[user.user_id] && <Check className="size-4 text-brand-soft" />}</label>)}
                    </div>
                </>}
                {saveError && <p role="alert" className="text-sm text-red-300">{saveError}</p>}
            </div>
            <footer className="flex justify-end gap-3 border-t border-white/10 p-5"><button type="button" disabled={saving} onClick={close} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-copy-soft disabled:opacity-40">Cancel</button><button type="button" disabled={saving || loading || Boolean(loadError) || !dirty} onClick={save} className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-medium text-brand-foreground disabled:opacity-40">{saving && <Loader2 className="size-4 animate-spin" />} Save Assignments ({ids.length})</button></footer>
        </dialog>
    );
}
