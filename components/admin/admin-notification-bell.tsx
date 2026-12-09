
"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Bell,
    BellOff,
    Check,
    CheckCheck,
    Loader2,
    RefreshCw,
    UserPlus,
    X,
} from "lucide-react";

import toast from "react-hot-toast";

import {
    adminAlertsApi,
    type AdminAlert,
} from "@/lib/admin-alerts-api";


const POLLING_INTERVAL = 30_000;
const PAGE_SIZE = 20;


function formatNotificationTime(value: string) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    const seconds = Math.max(
        0,
        Math.floor(
            (Date.now() - date.getTime()) / 1000,
        ),
    );

    if (seconds < 60) {
        return "Just now";
    }

    const minutes = Math.floor(seconds / 60);

    if (minutes < 60) {
        return `${minutes} min ago`;
    }

    const hours = Math.floor(minutes / 60);

    if (hours < 24) {
        return `${hours} hr ago`;
    }

    const days = Math.floor(hours / 24);

    if (days < 7) {
        return `${days}d ago`;
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}


function getRegistrationMethod(
    method: AdminAlert["registration_method"],
) {
    switch (method) {
        case "google":
            return "Google registration";

        case "password_reset":
            return "Account verification";

        default:
            return "Email registration";
    }
}


export function AdminNotificationBell() {
    const containerRef = useRef<HTMLDivElement>(null);
    const requestInProgress = useRef(false);

    const [open, setOpen] = useState(false);

    const [alerts, setAlerts] = useState<AdminAlert[]>([]);

    const [unreadCount, setUnreadCount] =
        useState<number | null>(null);

    const [loading, setLoading] = useState(false);

    const [actionLoading, setActionLoading] =
        useState<string | null>(null);

    const [error, setError] =
        useState<string | null>(null);

    const [hasMore, setHasMore] = useState(false);

    const [unreadOnly, setUnreadOnly] = useState(false);


    // ---------- Load notification data ----------

    const fetchUnreadCount = useCallback(async () => {
        if (requestInProgress.current) return;

        requestInProgress.current = true;

        try {
            const data =
                await adminAlertsApi.unreadCount();

            setUnreadCount(data.unread_count);
        } catch (err) {
            console.error(
                "Unable to fetch notification count",
                err,
            );
        } finally {
            requestInProgress.current = false;
        }
    }, []);


    const fetchAlerts = useCallback(
        async (
            onlyUnread = false,
            offset = 0,
            append = false,
        ) => {
            if (requestInProgress.current) return;

            requestInProgress.current = true;

            try {
                setLoading(true);
                setError(null);

                const data = await adminAlertsApi.list(
                    PAGE_SIZE,
                    offset,
                    onlyUnread,
                );

                setAlerts((previous) => {
                    if (!append) return data.items;

                    const existingIds = new Set(
                        previous.map(
                            (item) => item.notification_id,
                        ),
                    );

                    return [
                        ...previous,
                        ...data.items.filter(
                            (item) =>
                                !existingIds.has(
                                    item.notification_id,
                                ),
                        ),
                    ];
                });

                setUnreadCount(data.unread_count);
                setHasMore(data.has_more);

            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load notifications",
                );
            } finally {
                setLoading(false);
                requestInProgress.current = false;
            }
        },
        [],
    );


    // ---------- Initial count and polling ----------

    useEffect(() => {
        const refresh = () => {
            if (document.visibilityState !== "visible") {
                return;
            }

            if (open) {
                void fetchAlerts(unreadOnly);
            } else {
                void fetchUnreadCount();
            }
        };

        refresh();

        const interval = window.setInterval(
            refresh,
            POLLING_INTERVAL,
        );

        window.addEventListener("focus", refresh);

        return () => {
            window.clearInterval(interval);

            window.removeEventListener(
                "focus",
                refresh,
            );
        };
    }, [
        open,
        unreadOnly,
        fetchAlerts,
        fetchUnreadCount,
    ]);


    // ---------- Close dropdown outside click ----------

    useEffect(() => {
        if (!open) return;

        function handleOutsideClick(event: MouseEvent) {
            if (
                containerRef.current &&
                !containerRef.current.contains(
                    event.target as Node,
                )
            ) {
                setOpen(false);
            }
        }

        function handleEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setOpen(false);
            }
        }

        document.addEventListener(
            "mousedown",
            handleOutsideClick,
        );

        document.addEventListener(
            "keydown",
            handleEscape,
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleOutsideClick,
            );

            document.removeEventListener(
                "keydown",
                handleEscape,
            );
        };
    }, [open]);


    // ---------- Mark one notification as read ----------

    async function handleMarkAsRead(
        notificationId: string,
    ) {
        if (
            actionLoading ||
            requestInProgress.current
        ) return;

        requestInProgress.current = true;
        setActionLoading(notificationId);

        try {
            const result =
                await adminAlertsApi.markAsRead(
                    notificationId,
                );

            setAlerts((previous) => {
                const updated = previous.map((item) =>
                    item.notification_id === notificationId
                        ? {
                            ...item,
                            is_read: true,
                            read_at: result.read_at,
                        }
                        : item,
                );

                return unreadOnly
                    ? updated.filter((item) => !item.is_read)
                    : updated;
            });

        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : "Unable to mark notification as read",
            );
        } finally {
            setActionLoading(null);
            requestInProgress.current = false;

            await fetchAlerts(unreadOnly);
        }
    }


    // ---------- Mark all notifications as read ----------

    async function handleMarkAllAsRead() {
        if (
            actionLoading ||
            requestInProgress.current ||
            !unreadCount
        ) return;

        requestInProgress.current = true;
        setActionLoading("all");

        try {
            const result =
                await adminAlertsApi.markAllAsRead();

            setUnreadCount(result.unread_count);

            toast.success(
                "Notifications marked as read",
            );

        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : "Unable to mark notifications as read",
            );
        } finally {
            setActionLoading(null);
            requestInProgress.current = false;

            await fetchAlerts(unreadOnly);
        }
    }


    // ---------- Notification UI ----------

    return (
        <div
            ref={containerRef}
            className="relative shrink-0"
        >
            {/* Bell button */}

            <button
                type="button"
                aria-label={`Notifications, ${unreadCount ?? "unknown"
                    } unread`}
                aria-expanded={open}
                aria-controls="admin-notification-panel"
                onClick={() => setOpen((value) => !value)}
                className={`relative flex size-9 items-center
                    justify-center rounded-xl border
                    transition-all duration-200
                    ${open
                        ? "border-purple-400/30 bg-purple-400/15 text-brand-soft"
                        : "border-border bg-card/70 text-muted-foreground hover:border-purple-400/25 hover:text-brand-soft"
                    }`}
            >
                <Bell className="size-[18px]" />

                {unreadCount !== null &&
                    unreadCount > 0 && (
                        <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-[#08080b] bg-red-500 px-1 text-[9px] font-bold text-white">
                            {unreadCount > 99
                                ? "99+"
                                : unreadCount}
                        </span>
                    )}
            </button>


            {/* Notification dropdown */}

            {open && (
                <div
                    id="admin-notification-panel"
                    className="fixed inset-x-3 top-[76px] z-50 overflow-hidden rounded-2xl border border-border bg-[#111116] shadow-2xl shadow-black/40 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 sm:w-[390px]"
                >
                    {/* Dropdown header */}

                    <div className="border-b border-border px-4 py-4">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <h3 className="text-sm font-semibold text-foreground">
                                    Notifications
                                </h3>

                                <p className="mt-1 text-xs text-muted-foreground">
                                    {unreadCount === null
                                        ? "Notification count unavailable"
                                        : `${unreadCount} unread notifications`}
                                </p>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    title="Refresh notifications"
                                    aria-label="Refresh notifications"
                                    disabled={loading || !!actionLoading}
                                    onClick={() =>
                                        fetchAlerts(unreadOnly)
                                    }
                                    className="rounded-lg p-2 text-muted-foreground transition hover:bg-white/5 hover:text-brand-soft disabled:opacity-50"
                                >
                                    <RefreshCw
                                        className={`size-3.5 ${loading
                                                ? "animate-spin"
                                                : ""
                                            }`}
                                    />
                                </button>

                                <button
                                    type="button"
                                    aria-label="Close notifications"
                                    onClick={() => setOpen(false)}
                                    className="rounded-lg p-2 text-muted-foreground hover:bg-white/5 hover:text-foreground"
                                >
                                    <X className="size-4" />
                                </button>
                            </div>
                        </div>


                        {/* Filters and mark all */}

                        <div className="mt-4 flex items-center justify-between gap-2">
                            <div className="flex rounded-lg border border-border bg-background/60 p-0.5">
                                <button
                                    type="button"
                                    disabled={loading || !!actionLoading}
                                    onClick={() =>
                                        setUnreadOnly(false)
                                    }
                                    className={`rounded-md px-3 py-1.5 text-xs transition ${!unreadOnly
                                            ? "bg-purple-400/15 text-brand-soft"
                                            : "text-muted-foreground hover:text-foreground"
                                        }`}
                                >
                                    All
                                </button>

                                <button
                                    type="button"
                                    disabled={loading || !!actionLoading}
                                    onClick={() =>
                                        setUnreadOnly(true)
                                    }
                                    className={`rounded-md px-3 py-1.5 text-xs transition ${unreadOnly
                                            ? "bg-purple-400/15 text-brand-soft"
                                            : "text-muted-foreground hover:text-foreground"
                                        }`}
                                >
                                    Unread
                                </button>
                            </div>

                            <button
                                type="button"
                                disabled={
                                    !unreadCount ||
                                    !!actionLoading ||
                                    loading
                                }
                                onClick={handleMarkAllAsRead}
                                className="flex items-center gap-1.5 text-[11px] font-medium text-brand-soft transition hover:text-purple-200 disabled:opacity-40"
                            >
                                {actionLoading === "all" ? (
                                    <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                    <CheckCheck className="size-3.5" />
                                )}

                                Mark all as read
                            </button>
                        </div>
                    </div>


                    {/* Notification list */}

                    <div className="max-h-[min(420px,60vh)] overflow-y-auto">

                        {loading && alerts.length === 0 ? (
                            <div className="flex flex-col items-center justify-center gap-3 py-12">
                                <Loader2 className="size-6 animate-spin text-brand-soft" />

                                <p className="text-xs text-muted-foreground">
                                    Loading notifications...
                                </p>
                            </div>

                        ) : error ? (
                            <div className="px-4 py-8 text-center">
                                <p className="text-xs text-red-300">
                                    {error}
                                </p>

                                <button
                                    type="button"
                                    onClick={() =>
                                        fetchAlerts(unreadOnly)
                                    }
                                    className="mt-3 text-xs text-brand-soft hover:underline"
                                >
                                    Try again
                                </button>
                            </div>

                        ) : alerts.length === 0 ? (
                            <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
                                <div className="mb-4 flex size-12 items-center justify-center rounded-2xl border border-purple-400/15 bg-purple-400/10">
                                    <BellOff className="size-5 text-brand-soft" />
                                </div>

                                <p className="text-sm font-medium text-foreground">
                                    {unreadOnly
                                        ? "You're all caught up"
                                        : "No notifications yet"}
                                </p>

                                <p className="mt-2 text-xs text-muted-foreground">
                                    {unreadOnly
                                        ? "You have no unread notifications."
                                        : "New user registrations will appear here."}
                                </p>
                            </div>

                        ) : (
                            <div className="divide-y divide-border/60">
                                {alerts.map((alert) => (
                                    <div
                                        key={alert.notification_id}
                                        className={`px-4 py-4 transition ${alert.is_read
                                                ? "hover:bg-white/[0.02]"
                                                : "bg-purple-400/[0.045] hover:bg-purple-400/[0.07]"
                                            }`}
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-purple-400/15 bg-purple-400/10">
                                                <UserPlus className="size-[18px] text-brand-soft" />
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between gap-2">
                                                    <p className="text-xs font-semibold text-foreground">
                                                        {alert.title}
                                                    </p>

                                                    {!alert.is_read && (
                                                        <span className="size-2 shrink-0 rounded-full bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,0.6)]" />
                                                    )}
                                                </div>

                                                <p className="mt-1 break-words text-xs leading-relaxed text-muted-foreground">
                                                    {alert.message}
                                                </p>

                                                <p className="mt-1 break-all text-[11px] text-muted-foreground/80">
                                                    {alert.user_email}
                                                </p>

                                                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                                                    <span className="rounded-md bg-purple-400/10 px-1.5 py-0.5 text-brand-soft">
                                                        {getRegistrationMethod(
                                                            alert.registration_method,
                                                        )}
                                                    </span>

                                                    <span>·</span>

                                                    <span>
                                                        {formatNotificationTime(
                                                            alert.created_at,
                                                        )}
                                                    </span>
                                                </div>

                                                {!alert.is_read ? (
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            !!actionLoading ||
                                                            loading
                                                        }
                                                        onClick={() =>
                                                            handleMarkAsRead(
                                                                alert.notification_id,
                                                            )
                                                        }
                                                        className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-brand-soft hover:text-purple-200 disabled:opacity-50"
                                                    >
                                                        {actionLoading ===
                                                            alert.notification_id ? (
                                                            <Loader2 className="size-3 animate-spin" />
                                                        ) : (
                                                            <Check className="size-3" />
                                                        )}

                                                        Mark as read
                                                    </button>
                                                ) : (
                                                    <span className="mt-3 flex items-center gap-1 text-[10px] text-muted-foreground">
                                                        <CheckCheck className="size-3" />
                                                        Read
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}


                        {/* Pagination */}

                        {hasMore && !error && (
                            <div className="border-t border-border p-3 text-center">
                                <button
                                    type="button"
                                    disabled={
                                        loading ||
                                        !!actionLoading
                                    }
                                    onClick={() =>
                                        fetchAlerts(
                                            unreadOnly,
                                            alerts.length,
                                            true,
                                        )
                                    }
                                    className="text-xs font-medium text-brand-soft hover:text-purple-200 disabled:opacity-50"
                                >
                                    {loading
                                        ? "Loading..."
                                        : "Load more notifications"}
                                </button>
                            </div>
                        )}
                    </div>


                    {/* Dropdown footer */}

                    <div className="flex items-center justify-center gap-2 border-t border-border px-4 py-3">
                        <span className="size-1.5 rounded-full bg-purple-400" />

                        <p className="text-[10px] text-muted-foreground">
                            Automatically refreshes every 30 seconds
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
