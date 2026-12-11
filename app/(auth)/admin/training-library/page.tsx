"use client";

import {
    useCallback,
    useEffect,
    useState,
    type FormEvent,
} from "react";

import {
    Users,
    LibraryBig,
    BookOpen,
    ShoppingBag,
    Wallet,
    Plus,
    RefreshCw,
    Search,
    FileText,
    Image as ImageIcon,
    Video,
    Pencil,
    Trash2,
    Eye,
    EyeOff,
    ChevronLeft,
    ChevronRight,
    Loader2,
    X,
    AlertTriangle,
    type LucideIcon,
} from "lucide-react";

import toast from "react-hot-toast";

import AssignUsersDialog from "@/components/admin/training-library/assign-users-dialog";

import ResourceFormDialog from "@/components/admin/training-library/resource-form-dialog";

import {
    getTrainingResources,
    getTrainingLibraryEarnings,
    updateTrainingResource,
    deleteTrainingResource,
    getResourcePurchases,
    type TrainingResource,
    type TrainingLibraryEarnings,
    type ResourceListResponse,
    type ResourcePurchase,
} from "@/lib/admin-training-library";


function formatPrice(
    amount: number | string,
    currency = "GBP",
) {
    return new Intl.NumberFormat("en-GB", {
        style: "currency",
        currency: currency.toUpperCase(),
    }).format(Number(amount));
}


function formatDate(value?: string | null) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}


function formatFileSize(bytes: number) {
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}


function statusClasses(status: string) {
    switch (status) {
        case "published":
        case "active":
        case "ready":
            return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";

        case "draft":
        case "pending":
        case "processing":
            return "border-amber-400/20 bg-amber-400/10 text-amber-300";

        case "deleted":
        case "failed":
        case "refunded":
        case "revoked":
            return "border-red-400/20 bg-red-400/10 text-red-300";

        default:
            return "border-white/10 bg-white/[0.04] text-copy-soft";
    }
}


function getFileIcon(type: string) {
    switch (type) {
        case "image":
            return ImageIcon;

        case "video":
            return Video;

        default:
            return FileText;
    }
}


function StatCard({
    title,
    value,
    description,
    icon: Icon,
}: {
    title: string;
    value: string | number;
    description: string;
    icon: LucideIcon;
}) {
    return (
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
            <div className="flex items-center justify-between">
                <p className="text-sm text-copy-soft">
                    {title}
                </p>

                <div className="rounded-xl border border-brand/20 bg-brand/10 p-2.5">
                    <Icon className="size-4 text-brand-soft" />
                </div>
            </div>

            <p className="mt-5 font-title text-3xl font-semibold text-foreground">
                {value.toLocaleString()}
            </p>

            <p className="mt-2 text-xs text-copy-muted">
                {description}
            </p>
        </div>
    );
}


export default function AdminTrainingLibraryPage() {
    const [earnings, setEarnings] =
        useState<TrainingLibraryEarnings | null>(null);

    const [resourceData, setResourceData] =
        useState<ResourceListResponse | null>(null);

    const [loading, setLoading] = useState(true);

    const [tableLoading, setTableLoading] =
        useState(true);

    const [actionLoading, setActionLoading] =
        useState<string | null>(null);

    const [page, setPage] = useState(1);

    const [searchInput, setSearchInput] = useState("");

    const [search, setSearch] = useState("");

    const [typeFilter, setTypeFilter] = useState("");

    const [statusFilter, setStatusFilter] = useState("");

    const [assignmentResource, setAssignmentResource] = useState<TrainingResource | null>(null);

    const [formOpen, setFormOpen] = useState(false);

    const [editingResource, setEditingResource] =
        useState<TrainingResource | null>(null);

    const [deletingResource, setDeletingResource] =
        useState<TrainingResource | null>(null);

    const [purchaseResource, setPurchaseResource] =
        useState<TrainingResource | null>(null);

    const [purchases, setPurchases] =
        useState<ResourcePurchase[]>([]);

    const [purchaseLoading, setPurchaseLoading] =
        useState(false);

    const [purchaseError, setPurchaseError] =
        useState<string | null>(null);

    const [tableError, setTableError] =
        useState<string | null>(null);

    const pageSize = 10;


    const loadEarnings = useCallback(async () => {
        try {
            setLoading(true);

            const data = await getTrainingLibraryEarnings();

            setEarnings(data);

            return true;
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to load library earnings",
            );

            return false;
        } finally {
            setLoading(false);
        }
    }, []);


    const loadResources = useCallback(async () => {
        try {
            setTableLoading(true);
            setTableError(null);

            const data = await getTrainingResources({
                page,
                page_size: pageSize,
                search,
                status: statusFilter,
                file_type: typeFilter,
            });

            setResourceData(data);

            return true;
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : "Unable to load training resources";

            setTableError(message);
            toast.error(message);

            return false;
        } finally {
            setTableLoading(false);
        }
    }, [page, search, statusFilter, typeFilter]);


    useEffect(() => {
        void loadEarnings();
    }, [loadEarnings]);


    useEffect(() => {
        void loadResources();
    }, [loadResources]);


    async function refreshData(showToast = false) {
        const results = await Promise.all([
            loadEarnings(),
            loadResources(),
        ]);

        if (showToast && results.every(Boolean)) {
            toast.success("Training library refreshed");
        }
    }


    function handleSearch(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        setPage(1);
        setSearch(searchInput.trim());
    }


    function openCreateDialog() {
        setEditingResource(null);
        setFormOpen(true);
    }


    function openEditDialog(resource: TrainingResource) {
        setEditingResource(resource);
        setFormOpen(true);
    }


    async function toggleResourceStatus(
        resource: TrainingResource,
    ) {
        const newStatus =
            resource.status === "published"
                ? "unpublished"
                : "published";

        try {
            setActionLoading(resource.resource_id);

            await updateTrainingResource(
                resource.resource_id,
                {
                    status: newStatus,
                },
            );

            toast.success(
                newStatus === "published"
                    ? "Resource published successfully"
                    : "Resource unpublished successfully",
            );

            await refreshData();
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to update resource status",
            );
        } finally {
            setActionLoading(null);
        }
    }


    async function handleDelete() {
        if (!deletingResource) return;

        try {
            setActionLoading(
                deletingResource.resource_id,
            );

            await deleteTrainingResource(
                deletingResource.resource_id,
            );

            toast.success(
                "Training resource deleted successfully",
            );

            setDeletingResource(null);

            if (
                resourceData?.resources.length === 1 &&
                page > 1
            ) {
                setPage((current) => current - 1);
                await loadEarnings();
            } else {
                await refreshData();
            }
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to delete resource",
            );
        } finally {
            setActionLoading(null);
        }
    }


    async function openPurchases(
        resource: TrainingResource,
    ) {
        setPurchaseResource(resource);
        setPurchases([]);
        setPurchaseError(null);
        setPurchaseLoading(true);

        try {
            const data = await getResourcePurchases(
                resource.resource_id,
            );

            setPurchases(data.purchases);
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : "Unable to load resource purchases";

            setPurchaseError(message);
            toast.error(message);
        } finally {
            setPurchaseLoading(false);
        }
    }


    const resources = resourceData?.resources ?? [];


    return (
        <main className="mx-auto max-w-[1600px] space-y-7 p-5 md:p-8">

            {/* Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <div className="flex items-center gap-2 text-xs text-copy-muted">
                        <span>Admin</span>
                        <span>/</span>
                        <span className="text-brand-soft">
                            Training Library
                        </span>
                    </div>

                    <h1 className="mt-3 font-title text-2xl font-semibold text-foreground sm:text-3xl">
                        Training Library
                    </h1>

                    <p className="mt-2 text-sm text-copy-soft">
                        Manage premium training resources,
                        purchases and earnings.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={() => refreshData(true)}
                        disabled={loading || tableLoading}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm text-copy-soft transition hover:bg-white/[0.08] disabled:opacity-50"
                    >
                        <RefreshCw
                            className={`size-4 ${loading || tableLoading
                                ? "animate-spin"
                                : ""
                                }`}
                        />

                        Refresh
                    </button>

                    <button
                        type="button"
                        onClick={openCreateDialog}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-medium text-brand-foreground transition hover:bg-brand-hover"
                    >
                        <Plus className="size-4" />

                        Add Resource
                    </button>
                </div>
            </div>


            {/* Overview */}
            <section>
                <div className="mb-4 flex items-center gap-2">
                    <LibraryBig className="size-4 text-brand-soft" />

                    <h2 className="font-title text-base font-semibold text-foreground">
                        Library Overview
                    </h2>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        title="Total Resources"
                        value={earnings?.total_resources ?? "—"}
                        description="All uploaded training materials"
                        icon={LibraryBig}
                    />

                    <StatCard
                        title="Published Resources"
                        value={earnings?.published_resources ?? "—"}
                        description="Published resources eligible for assignment"
                        icon={BookOpen}
                    />

                    <StatCard
                        title="Total Purchases"
                        value={earnings?.total_purchases ?? "—"}
                        description="Recorded resource purchases"
                        icon={ShoppingBag}
                    />

                    <StatCard
                        title="Gross Revenue"
                        value={
                            earnings?.gross_revenue != null
                                ? formatPrice(
                                    earnings.gross_revenue,
                                    earnings.currency,
                                )
                                : "—"
                        }
                        description="Before refunds and Stripe fees"
                        icon={Wallet}
                    />
                </div>
            </section>


            {/* Resource Management */}
            <section className="space-y-4">
                <div>
                    <h2 className="font-title text-base font-semibold text-foreground">
                        Training Resources
                    </h2>

                    <p className="mt-1 text-xs text-copy-muted">
                        Upload and manage PDFs, images and
                        videos for the user training library.
                    </p>
                </div>


                {/* Filters */}
                <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 lg:flex-row">
                    <form
                        onSubmit={handleSearch}
                        className="flex min-w-0 flex-1 gap-2"
                    >
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-copy-muted" />

                            <input
                                value={searchInput}
                                onChange={(event) =>
                                    setSearchInput(event.target.value)
                                }
                                placeholder="Search training resources..."
                                className="h-10 w-full rounded-xl border border-white/10 bg-black/10 pl-10 pr-3 text-sm text-foreground outline-none transition placeholder:text-copy-muted focus:border-brand/50"
                            />
                        </div>

                        <button
                            type="submit"
                            className="rounded-xl bg-brand px-4 text-sm font-medium text-brand-foreground transition hover:bg-brand-hover"
                        >
                            Search
                        </button>
                    </form>

                    <div className="flex flex-col gap-3 sm:flex-row">
                        <select
                            value={typeFilter}
                            onChange={(event) => {
                                setTypeFilter(event.target.value);
                                setPage(1);
                            }}
                            className="h-10 rounded-xl border border-white/10 bg-black/10 px-3 text-sm text-foreground outline-none focus:border-brand/50"
                        >
                            <option value="">All types</option>
                            <option value="pdf">PDF</option>
                            <option value="image">Image</option>
                            <option value="video">Video</option>
                        </select>

                        <select
                            value={statusFilter}
                            onChange={(event) => {
                                setStatusFilter(event.target.value);
                                setPage(1);
                            }}
                            className="h-10 rounded-xl border border-white/10 bg-black/10 px-3 text-sm text-foreground outline-none focus:border-brand/50"
                        >
                            <option value="">All statuses</option>
                            <option value="published">Published</option>
                            <option value="draft">Draft</option>
                            <option value="unpublished">Unpublished</option>
                        </select>
                    </div>
                </div>


                {/* Resources Table */}
                <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025]">
                    <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
                        <div>
                            <h3 className="text-sm font-semibold text-foreground">
                                Resource Records
                            </h3>

                            <p className="mt-1 text-xs text-copy-muted">
                                {resourceData?.total ?? 0} resources found
                            </p>
                        </div>

                        <LibraryBig className="size-4 text-copy-muted" />
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1300px] text-left">
                            <thead className="border-b border-white/[0.07] bg-white/[0.02]">
                                <tr className="text-[11px] uppercase tracking-wider text-copy-muted">
                                    <th className="px-5 py-4 font-medium">
                                        Resource
                                    </th>

                                    <th className="px-5 py-4 font-medium">
                                        Type
                                    </th>

                                    <th className="px-5 py-4 font-medium">
                                        Price
                                    </th>

                                    <th className="px-5 py-4 font-medium">
                                        Status
                                    </th>

                                    <th className="px-5 py-4 font-medium">
                                        Preview
                                    </th>

                                    <th className="px-5 py-4 font-medium">
                                        Purchases
                                    </th>

                                    <th className="px-5 py-4 font-medium">
                                        Assigned Users
                                    </th>
                                    <th className="px-5 py-4 font-medium">Revenue</th>
                                    <th className="px-5 py-4 font-medium">
                                        Created
                                    </th>

                                    <th className="px-5 py-4 text-right font-medium">
                                        Actions
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-white/[0.06]">
                                {!tableLoading &&
                                    !tableError &&
                                    resources.map((resource) => {
                                        const Icon = getFileIcon(
                                            resource.file_type,
                                        );

                                        const sales = earnings?.resources.find(item => item.resource_id === resource.resource_id);
                                        const busy =
                                            actionLoading ===
                                            resource.resource_id;

                                        return (
                                            <tr
                                                key={resource.resource_id}
                                                className="transition hover:bg-white/[0.025]"
                                            >
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-brand/15 bg-brand/10">
                                                            <Icon className="size-5 text-brand-soft" />
                                                        </div>

                                                        <div className="min-w-0">
                                                            <p className="max-w-[220px] truncate text-sm font-medium text-foreground">
                                                                {resource.title}
                                                            </p>

                                                            <p className="mt-1 max-w-[220px] truncate text-xs text-copy-muted">
                                                                {resource.filename}
                                                            </p>

                                                            <p className="mt-1 text-[10px] text-copy-muted">
                                                                {formatFileSize(
                                                                    resource.size_bytes,
                                                                )}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs uppercase text-copy-soft">
                                                        {resource.file_type}
                                                    </span>
                                                </td>

                                                <td className="px-5 py-4 text-sm font-medium text-foreground">
                                                    {formatPrice(
                                                        resource.price,
                                                        resource.currency,
                                                    )}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span
                                                        className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-medium capitalize ${statusClasses(
                                                            resource.status,
                                                        )}`}
                                                    >
                                                        {resource.status}
                                                    </span>
                                                </td>

                                                <td className="px-5 py-4">
                                                    {resource.preview_status ? (
                                                        <span
                                                            className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-medium capitalize ${statusClasses(
                                                                resource.preview_status,
                                                            )}`}
                                                        >
                                                            {resource.preview_status}
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs text-copy-muted">
                                                            —
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openPurchases(resource)
                                                        }
                                                        className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-soft hover:text-brand-hover"
                                                    >
                                                        <ShoppingBag className="size-3.5" />

                                                        {sales?.total_purchases ?? resource.purchase_count ?? "View"}
                                                    </button>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <button type="button" disabled={busy || resource.status === "deleted"} onClick={() => setAssignmentResource(resource)} className="inline-flex items-center gap-2 rounded-lg border border-brand/20 px-3 py-2 text-xs text-brand-soft hover:bg-brand/10 disabled:opacity-40">
                                                        <Users className="size-4" />
                                                        {resource.assigned_users_count == null ? "Assign users" : `${resource.assigned_users_count} assigned`}
                                                    </button>
                                                </td>
                                                <td className="px-5 py-4 text-sm text-foreground">
                                                    {sales ? formatPrice(sales.gross_revenue, sales.currency) : "—"}
                                                </td>
                                                <td className="px-5 py-4 text-xs text-copy-soft">
                                                    {formatDate(
                                                        resource.created_at,
                                                    )}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <div className="flex items-center justify-end gap-2">
                                                        {busy ? (
                                                            <Loader2 className="size-4 animate-spin text-brand-soft" />
                                                        ) : (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    title="Edit resource"
                                                                    aria-label="Edit resource"
                                                                    disabled={Boolean(actionLoading)}
                                                                    onClick={() =>
                                                                        openEditDialog(resource)
                                                                    }
                                                                    className="rounded-lg border border-white/10 p-2 text-brand-soft transition hover:bg-brand/10 disabled:opacity-40"
                                                                >
                                                                    <Pencil className="size-3.5" />
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    title={
                                                                        resource.status === "published"
                                                                            ? "Unpublish resource"
                                                                            : "Publish resource"
                                                                    }
                                                                    aria-label={
                                                                        resource.status === "published"
                                                                            ? "Unpublish resource"
                                                                            : "Publish resource"
                                                                    }
                                                                    disabled={
                                                                        Boolean(actionLoading) ||
                                                                        resource.status === "deleted"
                                                                    }
                                                                    onClick={() =>
                                                                        toggleResourceStatus(resource)
                                                                    }
                                                                    className="rounded-lg border border-white/10 p-2 text-copy-soft transition hover:bg-white/[0.05] disabled:opacity-40"
                                                                >
                                                                    {resource.status === "published" ? (
                                                                        <EyeOff className="size-3.5" />
                                                                    ) : (
                                                                        <Eye className="size-3.5" />
                                                                    )}
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    title="Delete resource"
                                                                    aria-label="Delete resource"
                                                                    disabled={
                                                                        Boolean(actionLoading) ||
                                                                        resource.status === "deleted"
                                                                    }
                                                                    onClick={() =>
                                                                        setDeletingResource(resource)
                                                                    }
                                                                    className="rounded-lg border border-red-400/15 p-2 text-red-300 transition hover:bg-red-400/10 disabled:opacity-40"
                                                                >
                                                                    <Trash2 className="size-3.5" />
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}


                                {/* Loading State */}
                                {tableLoading && (
                                    <tr>
                                        <td
                                            colSpan={10}
                                            className="px-5 py-14 text-center"
                                        >
                                            <div className="flex items-center justify-center gap-2 text-sm text-copy-muted">
                                                <Loader2 className="size-4 animate-spin" />

                                                Loading training resources...
                                            </div>
                                        </td>
                                    </tr>
                                )}


                                {/* Error State */}
                                {!tableLoading && tableError && (
                                    <tr>
                                        <td
                                            colSpan={10}
                                            className="px-5 py-14 text-center"
                                        >
                                            <p className="text-sm text-red-300">
                                                {tableError}
                                            </p>

                                            <button
                                                type="button"
                                                onClick={() => loadResources()}
                                                className="mt-3 text-xs text-brand-soft hover:underline"
                                            >
                                                Try again
                                            </button>
                                        </td>
                                    </tr>
                                )}


                                {/* Empty State */}
                                {!tableLoading &&
                                    !tableError &&
                                    resources.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={10}
                                                className="px-5 py-16 text-center"
                                            >
                                                <LibraryBig className="mx-auto size-10 text-copy-muted" />

                                                <p className="mt-4 text-sm font-medium text-foreground">
                                                    No training resources found
                                                </p>

                                                <p className="mt-2 text-xs text-copy-muted">
                                                    Upload learning materials
                                                    or change your filters.
                                                </p>

                                                <button
                                                    type="button"
                                                    onClick={openCreateDialog}
                                                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-medium text-brand-foreground hover:bg-brand-hover"
                                                >
                                                    <Plus className="size-4" />

                                                    Add Resource
                                                </button>
                                            </td>
                                        </tr>
                                    )}
                            </tbody>
                        </table>
                    </div>


                    {/* Pagination */}
                    <div className="flex flex-col gap-3 border-t border-white/[0.07] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-copy-muted">
                            Page {resourceData?.page ?? page} of{" "}
                            {Math.max(
                                1,
                                resourceData?.total_pages ?? 1,
                            )}
                        </p>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={
                                    page <= 1 || tableLoading
                                }
                                onClick={() =>
                                    setPage((current) => current - 1)
                                }
                                className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-xs text-copy-soft transition hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <ChevronLeft className="size-3.5" />

                                Previous
                            </button>

                            <button
                                type="button"
                                disabled={
                                    tableLoading ||
                                    page >=
                                    (resourceData?.total_pages ?? 1)
                                }
                                onClick={() =>
                                    setPage((current) => current + 1)
                                }
                                className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-xs text-copy-soft transition hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Next

                                <ChevronRight className="size-3.5" />
                            </button>
                        </div>
                    </div>
                </div>
            </section>


            {assignmentResource && (
                <AssignUsersDialog
                    key={assignmentResource.resource_id}
                    resource={assignmentResource}
                    onClose={() => setAssignmentResource(null)}
                    onSuccess={async () => { await refreshData(); }}
                />
            )}

            {/* Upload / Edit Dialog */}
            {formOpen && (
                <ResourceFormDialog
                    key={
                        editingResource?.resource_id ??
                        "new-resource"
                    }
                    resource={editingResource}
                    onClose={() => {
                        setFormOpen(false);
                        setEditingResource(null);
                    }}
                    onSuccess={() => refreshData()}
                />
            )}


            {/* Delete Confirmation */}
            {deletingResource && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-title"
                        className="w-full max-w-md rounded-2xl border border-white/10 bg-[#100c17] p-6 shadow-2xl"
                    >
                        <div className="flex size-12 items-center justify-center rounded-xl border border-red-400/20 bg-red-400/10">
                            <AlertTriangle className="size-6 text-red-300" />
                        </div>

                        <h2
                            id="delete-title"
                            className="mt-5 font-title text-lg font-semibold text-foreground"
                        >
                            Delete Training Resource?
                        </h2>

                        <p className="mt-3 text-sm leading-relaxed text-copy-soft">
                            Are you sure you want to delete{" "}
                            <span className="font-medium text-foreground">
                                {deletingResource.title}
                            </span>
                            ?
                        </p>

                        <p className="mt-2 text-xs leading-relaxed text-copy-muted">
                            This resource will no longer be available
                            for new purchases. Existing purchase access
                            depends on the backend deletion policy.
                        </p>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                disabled={Boolean(actionLoading)}
                                onClick={() =>
                                    setDeletingResource(null)
                                }
                                className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-copy-soft hover:bg-white/[0.05] disabled:opacity-40"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                disabled={Boolean(actionLoading)}
                                onClick={handleDelete}
                                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
                            >
                                {actionLoading && (
                                    <Loader2 className="size-4 animate-spin" />
                                )}

                                Delete Resource
                            </button>
                        </div>
                    </div>
                </div>
            )}


            {/* Purchase History Dialog */}
            {purchaseResource && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="purchase-title"
                        className="max-h-[85vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/10 bg-[#100c17] shadow-2xl"
                    >
                        <div className="flex items-start justify-between border-b border-white/[0.07] p-6">
                            <div>
                                <h2
                                    id="purchase-title"
                                    className="font-title text-lg font-semibold text-foreground"
                                >
                                    Resource Purchases
                                </h2>

                                <p className="mt-1 text-sm text-copy-muted">
                                    {purchaseResource.title}
                                </p>
                            </div>

                            <button
                                type="button"
                                disabled={purchaseLoading}
                                onClick={() =>
                                    setPurchaseResource(null)
                                }
                                aria-label="Close purchase history"
                                className="rounded-lg p-2 text-copy-muted hover:bg-white/[0.05] disabled:opacity-40"
                            >
                                <X className="size-5" />
                            </button>
                        </div>

                        <div className="p-6">
                            {purchaseLoading ? (
                                <div className="flex items-center justify-center gap-2 py-10 text-sm text-copy-muted">
                                    <Loader2 className="size-4 animate-spin" />

                                    Loading purchases...
                                </div>
                            ) : purchaseError ? (
                                <p className="py-10 text-center text-sm text-red-300">
                                    {purchaseError}
                                </p>
                            ) : purchases.length === 0 ? (
                                <div className="py-10 text-center">
                                    <ShoppingBag className="mx-auto size-9 text-copy-muted" />

                                    <p className="mt-3 text-sm text-copy-soft">
                                        No purchases recorded yet.
                                    </p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[600px] text-left">
                                        <thead>
                                            <tr className="border-b border-white/10 text-[11px] uppercase text-copy-muted">
                                                <th className="px-3 py-3 font-medium">
                                                    User
                                                </th>

                                                <th className="px-3 py-3 font-medium">
                                                    Amount
                                                </th>

                                                <th className="px-3 py-3 font-medium">
                                                    Status
                                                </th>

                                                <th className="px-3 py-3 font-medium">
                                                    Purchased
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-white/[0.06]">
                                            {purchases.map((purchase) => (
                                                <tr key={purchase.purchase_id}>
                                                    <td className="px-3 py-4">
                                                        <p className="text-sm text-foreground">
                                                            {purchase.name ??
                                                                purchase.user_id}
                                                        </p>

                                                        {purchase.email && (
                                                            <p className="mt-1 text-xs text-copy-muted">
                                                                {purchase.email}
                                                            </p>
                                                        )}
                                                    </td>

                                                    <td className="px-3 py-4 text-sm text-foreground">
                                                        {formatPrice(
                                                            purchase.amount_paid,
                                                            purchase.currency,
                                                        )}
                                                    </td>

                                                    <td className="px-3 py-4">
                                                        <span
                                                            className={`rounded-full border px-2.5 py-1 text-[10px] capitalize ${statusClasses(
                                                                purchase.status,
                                                            )}`}
                                                        >
                                                            {purchase.status}
                                                        </span>
                                                    </td>

                                                    <td className="px-3 py-4 text-xs text-copy-soft">
                                                        {formatDate(
                                                            purchase.purchased_at,
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}