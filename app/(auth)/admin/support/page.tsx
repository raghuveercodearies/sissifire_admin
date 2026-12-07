
"use client";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { useRouter } from "next/navigation";

import {
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Filter,
    RefreshCw,
    Search,
    Headset,
    Ticket,
    XCircle,
    Loader2,
    MessageSquare,
    UserRound,
    Mail,
    CalendarDays,
    X,
    Save,
    AlertCircle,
    type LucideIcon,
} from "lucide-react";

import toast from "react-hot-toast";

import { adminDashboardFetch } from "@/lib/admin-dashboard-api";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type TicketStatus =
    | "pending"
    | "in_progress"
    | "resolved"
    | "rejected";

type StatusFilter = TicketStatus | "all";

interface SupportTicket {
    ticket_id: string;
    user_id: string;
    user_name?: string | null;
    user_email?: string | null;
    subject: string;
    description: string;
    category: string;
    status: TicketStatus;
    admin_response?: string | null;
    created_at: string;
    updated_at: string;
    closed_at?: string | null;
    version: number;
}

interface TicketListResponse {
    tickets: SupportTicket[];
    has_more: boolean;
}

/* -------------------------------------------------------------------------- */
/* Configuration                                                              */
/* -------------------------------------------------------------------------- */

const statusConfig: Record<
    TicketStatus,
    {
        label: string;
        icon: LucideIcon;
        className: string;
    }
> = {
    pending: {
        label: "Pending",
        icon: Clock,
        className:
            "border-yellow-400/15 bg-yellow-400/[0.06] text-yellow-300",
    },

    in_progress: {
        label: "In Progress",
        icon: Loader2,
        className:
            "border-blue-400/15 bg-blue-400/[0.06] text-blue-300",
    },

    resolved: {
        label: "Resolved",
        icon: CheckCircle2,
        className:
            "border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300",
    },

    rejected: {
        label: "Rejected",
        icon: XCircle,
        className:
            "border-red-400/15 bg-red-400/[0.06] text-red-300",
    },
};

const categories = [
    { value: "all", label: "All Categories" },
    { value: "general", label: "General Enquiry" },
    { value: "technical", label: "Technical Issue" },
    { value: "account", label: "Account and Profile" },
    { value: "billing", label: "Billing and Payments" },
    { value: "subscription", label: "Subscription" },
    { value: "training", label: "Training Roadmap" },
    { value: "ai_chat", label: "AI Chat" },
    { value: "feedback", label: "Feedback" },
    { value: "other", label: "Other" },
];

const PAGE_SIZE = 10;

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function formatDate(value?: string | null) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function formatNumber(value: number) {
    return new Intl.NumberFormat("en-IN").format(value);
}

function getCategoryLabel(category: string) {
    return (
        categories.find((item) => item.value === category)?.label ??
        category.replaceAll("_", " ")
    );
}

function getInitials(name?: string | null) {
    if (!name) return "U";

    return name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();
}

/* -------------------------------------------------------------------------- */
/* Stat Card                                                                  */
/* -------------------------------------------------------------------------- */

function StatCard({
    title,
    value,
    description,
    icon: Icon,
    color,
}: {
    title: string;
    value: number;
    description: string;
    icon: LucideIcon;
    color: "purple" | "yellow" | "blue" | "green" | "red";
}) {
    const colors = {
        purple:
            "border-purple-400/15 bg-purple-400/[0.06] text-purple-300",
        yellow:
            "border-yellow-400/15 bg-yellow-400/[0.06] text-yellow-300",
        blue:
            "border-blue-400/15 bg-blue-400/[0.06] text-blue-300",
        green:
            "border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300",
        red:
            "border-red-400/15 bg-red-400/[0.06] text-red-300",
    };

    return (
        <div className="rounded-2xl border border-border bg-card/80 p-5 transition hover:border-purple-400/20">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-xs text-muted-foreground">
                        {title}
                    </p>

                    <h3 className="mt-3 text-2xl font-semibold text-foreground">
                        {formatNumber(value)}
                    </h3>

                    <p className="mt-2 text-xs text-muted-foreground">
                        {description}
                    </p>
                </div>

                <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl border ${colors[color]}`}
                >
                    <Icon className="size-4" />
                </div>
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Status Badge                                                               */
/* -------------------------------------------------------------------------- */

function StatusBadge({ status }: { status: TicketStatus }) {
    const config = statusConfig[status];

    if (!config) {
        return (
            <span className="text-xs text-muted-foreground">
                {status}
            </span>
        );
    }

    const Icon = config.icon;

    return (
        <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-medium ${config.className}`}
        >
            <Icon className="size-3" />
            {config.label}
        </span>
    );
}

/* -------------------------------------------------------------------------- */
/* Empty State                                                                */
/* -------------------------------------------------------------------------- */

function EmptyState() {
    return (
        <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl border border-purple-400/10 bg-purple-400/[0.05]">
                <Ticket className="size-6 text-purple-300/60" />
            </div>

            <h3 className="mt-4 text-sm font-medium text-foreground">
                No support tickets found
            </h3>

            <p className="mt-2 max-w-sm text-xs text-muted-foreground">
                There are no tickets matching your current filters.
            </p>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Admin Support Page                                                         */
/* -------------------------------------------------------------------------- */

export default function AdminSupportPage() {
    const router = useRouter();

    const [tickets, setTickets] = useState<SupportTicket[]>([]);

    const [search, setSearch] = useState("");

    const [statusFilter, setStatusFilter] =
        useState<StatusFilter>("all");

    const [categoryFilter, setCategoryFilter] =
        useState("all");

    const [page, setPage] = useState(1);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [hasMore, setHasMore] = useState(false);

    const [error, setError] = useState<string | null>(null);

    // Selected ticket
    const [selectedTicket, setSelectedTicket] =
        useState<SupportTicket | null>(null);

    const [detailLoading, setDetailLoading] = useState(false);

    const [newStatus, setNewStatus] =
        useState<TicketStatus>("pending");

    const [adminResponse, setAdminResponse] = useState("");

    const [saving, setSaving] = useState(false);
    const [updateError, setUpdateError] = useState("");

    const listRequestId = useRef(0);
    const detailRequestId = useRef(0);
    const saveLock = useRef(false);

    /* ---------------------------------------------------------------------- */
    /* Authentication errors                                                  */
    /* ---------------------------------------------------------------------- */

    const handleApiError = useCallback(
        (err: unknown, fallback: string) => {
            const message =
                err instanceof Error ? err.message : fallback;

            const normalized = message.toLowerCase();

            if (
                normalized.includes("session expired") ||
                normalized.includes("authentication token") ||
                normalized.includes("authentication required") ||
                normalized.includes("invalid token")
            ) {
                toast.error(message);
                router.push("/admin/login");
            }

            return message;
        },
        [router]
    );

    /* ---------------------------------------------------------------------- */
    /* Fetch support tickets                                                  */
    /* ---------------------------------------------------------------------- */

    const fetchTickets = useCallback(
        async (isRefresh = false) => {
            const requestId = ++listRequestId.current;

            try {
                if (isRefresh) {
                    setRefreshing(true);
                } else {
                    setLoading(true);
                }

                setError(null);

                const response =
                    await adminDashboardFetch<TicketListResponse>(
                        "/admin/support/tickets?limit=100"
                    );

                if (requestId !== listRequestId.current) return;

                setTickets(response.tickets ?? []);
                setHasMore(response.has_more ?? false);
            } catch (err) {
                if (requestId !== listRequestId.current) return;

                setError(
                    handleApiError(
                        err,
                        "Unable to load support tickets."
                    )
                );
            } finally {
                if (requestId === listRequestId.current) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        },
        [handleApiError]
    );

    useEffect(() => {
        void fetchTickets();

        return () => {
            listRequestId.current += 1;
            detailRequestId.current += 1;
        };
    }, [fetchTickets]);

    /* ---------------------------------------------------------------------- */
    /* Statistics                                                             */
    /* ---------------------------------------------------------------------- */

    const stats = useMemo(
        () => ({
            total: tickets.length,

            pending: tickets.filter(
                (ticket) => ticket.status === "pending"
            ).length,

            in_progress: tickets.filter(
                (ticket) => ticket.status === "in_progress"
            ).length,

            resolved: tickets.filter(
                (ticket) => ticket.status === "resolved"
            ).length,

            rejected: tickets.filter(
                (ticket) => ticket.status === "rejected"
            ).length,
        }),
        [tickets]
    );

    /* ---------------------------------------------------------------------- */
    /* Search and filters                                                     */
    /* ---------------------------------------------------------------------- */

    const filteredTickets = useMemo(() => {
        const query = search.trim().toLowerCase();

        return tickets
            .filter((ticket) => {
                const matchesStatus =
                    statusFilter === "all" ||
                    ticket.status === statusFilter;

                const matchesCategory =
                    categoryFilter === "all" ||
                    ticket.category === categoryFilter;

                const matchesSearch =
                    !query ||
                    [
                        ticket.ticket_id,
                        ticket.user_id,
                        ticket.user_name,
                        ticket.user_email,
                        ticket.subject,
                        ticket.description,
                    ].some((value) =>
                        value?.toLowerCase().includes(query)
                    );

                return (
                    matchesStatus &&
                    matchesCategory &&
                    matchesSearch
                );
            })
            .sort(
                (a, b) =>
                    new Date(b.created_at).getTime() -
                    new Date(a.created_at).getTime()
            );
    }, [tickets, search, statusFilter, categoryFilter]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredTickets.length / PAGE_SIZE)
    );

    const currentPage = Math.min(page, totalPages);

    const paginatedTickets = filteredTickets.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    );

    function handleSearch(value: string) {
        setSearch(value);
        setPage(1);
    }

    function handleStatusChange(value: StatusFilter) {
        setStatusFilter(value);
        setPage(1);
    }

    function handleCategoryChange(value: string) {
        setCategoryFilter(value);
        setPage(1);
    }

    function clearFilters() {
        setSearch("");
        setStatusFilter("all");
        setCategoryFilter("all");
        setPage(1);
    }

    /* ---------------------------------------------------------------------- */
    /* Open ticket details                                                    */
    /* ---------------------------------------------------------------------- */

    async function openTicket(ticket: SupportTicket) {
        if (saveLock.current) return;

        const requestId = ++detailRequestId.current;

        setSelectedTicket(ticket);
        setNewStatus(ticket.status);
        setAdminResponse(ticket.admin_response ?? "");
        setUpdateError("");
        setDetailLoading(true);

        try {
            const response =
                await adminDashboardFetch<SupportTicket>(
                    `/admin/support/tickets/${encodeURIComponent(
                        ticket.ticket_id
                    )}`
                );

            if (requestId !== detailRequestId.current) return;

            setSelectedTicket(response);
            setNewStatus(response.status);
            setAdminResponse(response.admin_response ?? "");
        } catch (err) {
            if (requestId !== detailRequestId.current) return;

            setUpdateError(
                handleApiError(
                    err,
                    "Unable to load ticket details."
                )
            );
        } finally {
            if (requestId === detailRequestId.current) {
                setDetailLoading(false);
            }
        }
    }

    function closeTicket() {
        if (saveLock.current) return;

        detailRequestId.current += 1;

        setSelectedTicket(null);
        setAdminResponse("");
        setNewStatus("pending");
        setUpdateError("");
        setDetailLoading(false);
    }

    /* ---------------------------------------------------------------------- */
    /* Update ticket status and response                                      */
    /* ---------------------------------------------------------------------- */


    async function handleUpdateTicket() {
        if (
            !selectedTicket ||
            saveLock.current ||
            detailLoading
        ) {
            return;
        }

        setUpdateError("");

        const responseText = adminResponse.trim();

        // Require a response when closing a ticket.
        if (
            (newStatus === "resolved" ||
                newStatus === "rejected") &&
            !responseText
        ) {
            setUpdateError(
                "Please provide a response explaining why this ticket is being closed."
            );

            return;
        }

        // Validate response length.
        if (responseText.length > 5000) {
            setUpdateError(
                "Response cannot exceed 5000 characters."
            );

            return;
        }

        // Prevent unnecessary API requests.
        if (
            newStatus === selectedTicket.status &&
            responseText ===
            (selectedTicket.admin_response ?? "").trim()
        ) {
            toast.error("No changes to save.");
            return;
        }

        // Validate ticket version before locking the save button.
        if (
            !Number.isInteger(selectedTicket.version) ||
            selectedTicket.version < 1
        ) {
            setUpdateError(
                "Invalid ticket version. Please reopen the ticket and try again."
            );

            return;
        }

        saveLock.current = true;
        setSaving(true);

        try {
            // Match the backend request schema.
            const payload = {
                status: newStatus,
                admin_response: responseText || null,
                expected_version: selectedTicket.version,
            };

            const updated =
                await adminDashboardFetch<SupportTicket>(
                    `/admin/support/tickets/${encodeURIComponent(
                        selectedTicket.ticket_id
                    )}/status`,
                    {
                        method: "PATCH",
                        body: JSON.stringify(payload),
                    }
                );

            // Update selected ticket with the latest backend data.
            setSelectedTicket(updated);
            setNewStatus(updated.status);
            setAdminResponse(updated.admin_response ?? "");

            // Update the ticket in the table immediately.
            setTickets((current) =>
                current.map((ticket) =>
                    ticket.ticket_id === updated.ticket_id
                        ? updated
                        : ticket
                )
            );

            toast.success(
                "Support ticket updated successfully."
            );

            // Refresh the ticket list.
            await fetchTickets(true);

        } catch (err) {
            const message = handleApiError(
                err,
                "Unable to update support ticket."
            );

            setUpdateError(message);
            toast.error(message);

        } finally {
            saveLock.current = false;
            setSaving(false);
        }
    }


    /* ---------------------------------------------------------------------- */
    /* Initial loading                                                        */
    /* ---------------------------------------------------------------------- */

    if (loading && tickets.length === 0) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-page-gradient">
                <div className="flex flex-col items-center">
                    <div className="size-10 animate-spin rounded-full border-2 border-purple-400/15 border-t-purple-400" />

                    <p className="mt-4 text-sm text-muted-foreground">
                        Loading support tickets...
                    </p>
                </div>
            </main>
        );
    }

    /* ---------------------------------------------------------------------- */
    /* Page layout                                                            */
    /* ---------------------------------------------------------------------- */

    return (
        <main className="min-h-screen bg-page-gradient text-foreground">
            <div className="mx-auto max-w-[1600px] space-y-7 p-5 md:p-8">

                {/* Header */}

                <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                        <button
                            type="button"
                            aria-label="Back to dashboard"
                            onClick={() =>
                                router.push("/admin/dashboard")
                            }
                            className="mt-1 flex size-9 items-center justify-center rounded-xl border border-border bg-card/70 text-muted-foreground transition hover:border-purple-400/20 hover:text-brand-soft"
                        >
                            <ArrowLeft className="size-4" />
                        </button>

                        <div>
                            <div className="mb-1 flex items-center gap-2">
                                <span className="size-1.5 rounded-full bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,0.8)]" />

                                <span className="text-[10px] uppercase tracking-[0.2em] text-brand-soft">
                                    Support Management
                                </span>
                            </div>

                            <h1 className="text-2xl font-semibold tracking-tight">
                                Support Tickets
                            </h1>

                            <p className="mt-1 text-sm text-muted-foreground">
                                Manage, review and resolve user support requests.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => void fetchTickets(true)}
                        disabled={refreshing || saving}
                        className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card/70 px-4 py-2.5 text-xs text-muted-foreground transition hover:border-purple-400/20 hover:text-brand-soft disabled:opacity-50"
                    >
                        <RefreshCw
                            className={`size-3.5 ${refreshing ? "animate-spin" : ""
                                }`}
                        />

                        {refreshing ? "Refreshing..." : "Refresh"}
                    </button>
                </header>

                {/* Statistics */}

                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
                    <StatCard
                        title="Loaded Tickets"
                        value={stats.total}
                        description="Support requests loaded"
                        icon={Ticket}
                        color="purple"
                    />

                    <StatCard
                        title="Pending"
                        value={stats.pending}
                        description="Awaiting review"
                        icon={Clock}
                        color="yellow"
                    />

                    <StatCard
                        title="In Progress"
                        value={stats.in_progress}
                        description="Being investigated"
                        icon={Loader2}
                        color="blue"
                    />

                    <StatCard
                        title="Resolved"
                        value={stats.resolved}
                        description="Successfully completed"
                        icon={CheckCircle2}
                        color="green"
                    />

                    <StatCard
                        title="Rejected"
                        value={stats.rejected}
                        description="Rejected requests"
                        icon={XCircle}
                        color="red"
                    />
                </section>

                {hasMore && (
                    <div className="rounded-xl border border-yellow-400/15 bg-yellow-400/[0.05] p-3 text-xs text-yellow-300">
                        Showing a limited batch of tickets. Statistics,
                        search and pagination apply only to the loaded
                        tickets.
                    </div>
                )}

                {/* Error */}

                {error && (
                    <div
                        role="alert"
                        className="flex items-start justify-between gap-4 rounded-xl border border-red-400/20 bg-red-400/[0.05] p-4"
                    >
                        <div className="flex items-start gap-3">
                            <AlertCircle className="size-5 shrink-0 text-red-300" />

                            <div>
                                <p className="text-sm font-medium text-red-300">
                                    Unable to load support tickets
                                </p>

                                <p className="mt-1 text-xs text-red-300/70">
                                    {error}
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => void fetchTickets(true)}
                            className="rounded-lg border border-red-400/20 px-3 py-1.5 text-xs text-red-300 transition hover:bg-red-400/10"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* Tickets Table */}

                <section className="overflow-hidden rounded-2xl border border-border bg-card/80 backdrop-blur-xl">

                    {/* Table Header */}

                    <div className="border-b border-border p-5">
                        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
                            <div>
                                <h2 className="text-base font-semibold">
                                    All Support Tickets
                                </h2>

                                <p className="mt-1 text-xs text-muted-foreground">
                                    Search, filter and manage support requests.
                                </p>
                            </div>

                            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">

                                {/* Search */}

                                <div className="relative sm:w-[260px]">
                                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                                    <input
                                        type="text"
                                        aria-label="Search tickets"
                                        placeholder="Search user, email or subject..."
                                        value={search}
                                        onChange={(event) =>
                                            handleSearch(event.target.value)
                                        }
                                        className="h-10 w-full rounded-xl border border-border bg-background/70 pl-10 pr-9 text-xs outline-none transition placeholder:text-muted-foreground focus:border-purple-400/40"
                                    />

                                    {search && (
                                        <button
                                            type="button"
                                            aria-label="Clear search"
                                            onClick={() => handleSearch("")}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                        >
                                            <X className="size-3.5" />
                                        </button>
                                    )}
                                </div>

                                {/* Status filter */}

                                <div className="relative">
                                    <Filter className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />

                                    <select
                                        aria-label="Filter by status"
                                        value={statusFilter}
                                        onChange={(event) =>
                                            handleStatusChange(
                                                event.target.value as StatusFilter
                                            )
                                        }
                                        className="h-10 w-full appearance-none rounded-xl border border-border bg-background/70 pl-9 pr-8 text-xs outline-none transition focus:border-purple-400/40 sm:w-[150px]"
                                    >
                                        <option value="all">
                                            All Statuses
                                        </option>

                                        <option value="pending">
                                            Pending
                                        </option>

                                        <option value="in_progress">
                                            In Progress
                                        </option>

                                        <option value="resolved">
                                            Resolved
                                        </option>

                                        <option value="rejected">
                                            Rejected
                                        </option>
                                    </select>
                                </div>

                                {/* Category filter */}

                                <select
                                    aria-label="Filter by category"
                                    value={categoryFilter}
                                    onChange={(event) =>
                                        handleCategoryChange(
                                            event.target.value
                                        )
                                    }
                                    className="h-10 rounded-xl border border-border bg-background/70 px-3 text-xs outline-none transition focus:border-purple-400/40"
                                >
                                    {categories.map((category) => (
                                        <option
                                            key={category.value}
                                            value={category.value}
                                        >
                                            {category.label}
                                        </option>
                                    ))}
                                </select>

                                {(search ||
                                    statusFilter !== "all" ||
                                    categoryFilter !== "all") && (
                                        <button
                                            type="button"
                                            onClick={clearFilters}
                                            className="rounded-xl border border-border px-3 text-xs text-muted-foreground transition hover:text-brand-soft"
                                        >
                                            Clear filters
                                        </button>
                                    )}
                            </div>
                        </div>
                    </div>

                    {/* Table */}

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1050px]">
                            <thead>
                                <tr className="border-b border-border bg-background/30">
                                    {[
                                        "Ticket",
                                        "User",
                                        "Category",
                                        "Status",
                                        "Created",
                                        "Action",
                                    ].map((heading) => (
                                        <th
                                            key={heading}
                                            className={`px-5 py-3 text-[10px] font-medium uppercase tracking-wider text-muted-foreground ${heading === "Action"
                                                ? "text-right"
                                                : "text-left"
                                                }`}
                                        >
                                            {heading}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="py-16"
                                        >
                                            <div className="flex justify-center">
                                                <Loader2 className="size-7 animate-spin text-brand-soft" />
                                            </div>
                                        </td>
                                    </tr>
                                ) : paginatedTickets.length === 0 ? (
                                    <tr>
                                        <td colSpan={6}>
                                            <EmptyState />
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedTickets.map((ticket) => (
                                        <tr
                                            key={ticket.ticket_id}
                                            className="border-b border-border/50 transition hover:bg-white/[0.015]"
                                        >

                                            {/* Ticket */}

                                            <td className="px-5 py-4">
                                                <p className="text-[10px] text-brand-soft">
                                                    #{ticket.ticket_id
                                                        .slice(0, 8)
                                                        .toUpperCase()}
                                                </p>

                                                <p className="mt-1 max-w-[250px] truncate text-xs font-medium">
                                                    {ticket.subject}
                                                </p>

                                                {ticket.admin_response && (
                                                    <div className="mt-1 flex items-center gap-1 text-[10px] text-emerald-300">
                                                        <MessageSquare className="size-3" />
                                                        Responded
                                                    </div>
                                                )}
                                            </td>

                                            {/* User */}

                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-purple-400/10 bg-purple-400/[0.07] text-[10px] font-semibold text-brand-soft">
                                                        {getInitials(
                                                            ticket.user_name
                                                        )}
                                                    </div>

                                                    <div>
                                                        <p className="text-xs font-medium">
                                                            {ticket.user_name ||
                                                                "User"}
                                                        </p>

                                                        <p className="mt-1 max-w-[200px] truncate text-[10px] text-muted-foreground">
                                                            {ticket.user_email ||
                                                                ticket.user_id}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Category */}

                                            <td className="px-5 py-4">
                                                <span className="inline-flex whitespace-nowrap rounded-lg border border-border bg-background/50 px-2.5 py-1 text-[10px] text-muted-foreground">
                                                    {getCategoryLabel(
                                                        ticket.category
                                                    )}
                                                </span>
                                            </td>

                                            {/* Status */}

                                            <td className="px-5 py-4">
                                                <StatusBadge
                                                    status={ticket.status}
                                                />
                                            </td>

                                            {/* Created date */}

                                            <td className="px-5 py-4">
                                                <span className="whitespace-nowrap text-xs text-muted-foreground">
                                                    {formatDate(
                                                        ticket.created_at
                                                    )}
                                                </span>
                                            </td>

                                            {/* Action */}

                                            <td className="px-5 py-4 text-right">
                                                <button
                                                    type="button"
                                                    disabled={saving}
                                                    onClick={() =>
                                                        void openTicket(ticket)
                                                    }
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/10 bg-purple-400/[0.04] px-3 py-1.5 text-[10px] text-brand-soft transition hover:border-purple-400/20 hover:bg-purple-400/[0.08] disabled:opacity-50"
                                                >
                                                    Manage
                                                    <ArrowRight className="size-3" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}

                    <div className="flex flex-col justify-between gap-4 border-t border-border px-5 py-4 sm:flex-row sm:items-center">
                        <p className="text-xs text-muted-foreground">
                            Showing{" "}

                            <span className="font-medium text-foreground">
                                {filteredTickets.length === 0
                                    ? 0
                                    : (currentPage - 1) * PAGE_SIZE + 1}
                            </span>

                            {" – "}

                            <span className="font-medium text-foreground">
                                {Math.min(
                                    currentPage * PAGE_SIZE,
                                    filteredTickets.length
                                )}
                            </span>

                            {" of "}

                            <span className="font-medium text-foreground">
                                {formatNumber(filteredTickets.length)}
                            </span>

                            {" loaded tickets"}
                        </p>

                        <div className="flex items-center gap-3">
                            <p className="text-xs text-muted-foreground">
                                Page {currentPage} of {totalPages}
                            </p>

                            <button
                                type="button"
                                aria-label="Previous page"
                                disabled={currentPage <= 1 || loading}
                                onClick={() =>
                                    setPage(Math.max(1, currentPage - 1))
                                }
                                className="flex size-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:text-brand-soft disabled:pointer-events-none disabled:opacity-30"
                            >
                                <ChevronLeft className="size-4" />
                            </button>

                            <button
                                type="button"
                                aria-label="Next page"
                                disabled={
                                    currentPage >= totalPages || loading
                                }
                                onClick={() =>
                                    setPage(
                                        Math.min(totalPages, currentPage + 1)
                                    )
                                }
                                className="flex size-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:text-brand-soft disabled:pointer-events-none disabled:opacity-30"
                            >
                                <ChevronRight className="size-4" />
                            </button>
                        </div>
                    </div>
                </section>

                {/* Ticket Details and Management */}

                {selectedTicket && (
                    <section className="overflow-hidden rounded-2xl border border-purple-400/20 bg-card/80">

                        {/* Details header */}

                        <div className="flex items-start justify-between gap-4 border-b border-border p-5 md:p-6">
                            <div className="flex items-start gap-3">
                                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-purple-400/15 bg-purple-400/[0.06] text-brand-soft">
                                    <Headset className="size-5" />
                                </div>

                                <div>
                                    <p className="text-[10px] uppercase tracking-wider text-brand-soft">
                                        Ticket Management
                                    </p>

                                    <h2 className="mt-1 break-words text-lg font-semibold">
                                        {selectedTicket.subject}
                                    </h2>

                                    <p className="mt-1 break-all text-xs text-muted-foreground">
                                        ID: {selectedTicket.ticket_id}
                                    </p>

                                    <div className="mt-3">
                                        <StatusBadge
                                            status={selectedTicket.status}
                                        />
                                    </div>
                                </div>
                            </div>

                            <button
                                type="button"
                                aria-label="Close ticket details"
                                onClick={closeTicket}
                                disabled={saving}
                                className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:text-foreground disabled:opacity-50"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        {detailLoading ? (
                            <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted-foreground">
                                <Loader2 className="size-5 animate-spin text-brand-soft" />
                                Loading ticket details...
                            </div>
                        ) : (
                            <div className="grid gap-6 p-5 md:p-6 xl:grid-cols-2">

                                {/* Left: User and request information */}

                                <div className="space-y-5">

                                    {/* User information */}

                                    <div className="rounded-xl border border-border bg-background/40 p-5">
                                        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold">
                                            <UserRound className="size-4 text-brand-soft" />
                                            User Information
                                        </h3>

                                        <div className="flex items-center gap-3">
                                            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-purple-400/15 bg-purple-400/[0.06] font-semibold text-brand-soft">
                                                {getInitials(
                                                    selectedTicket.user_name
                                                )}
                                            </div>

                                            <div className="min-w-0">
                                                <p className="text-sm font-medium">
                                                    {selectedTicket.user_name ||
                                                        "User"}
                                                </p>

                                                <p className="mt-1 flex items-center gap-1.5 break-all text-xs text-muted-foreground">
                                                    <Mail className="size-3 shrink-0" />

                                                    {selectedTicket.user_email ||
                                                        "Email unavailable"}
                                                </p>
                                            </div>
                                        </div>

                                        <p className="mt-4 break-all text-xs text-muted-foreground">
                                            User ID: {selectedTicket.user_id}
                                        </p>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                router.push(
                                                    `/admin/users/${selectedTicket.user_id}`
                                                )
                                            }
                                            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-purple-400/15 bg-purple-400/[0.04] px-3 py-2 text-xs text-brand-soft transition hover:bg-purple-400/[0.08]"
                                        >
                                            View User Profile
                                            <ArrowRight className="size-3" />
                                        </button>
                                    </div>

                                    {/* Ticket description */}

                                    <div className="rounded-xl border border-border bg-background/40 p-5">
                                        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold">
                                            <MessageSquare className="size-4 text-brand-soft" />
                                            User Request
                                        </h3>

                                        <div className="mb-4">
                                            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                                                Category
                                            </p>

                                            <p className="mt-1 text-sm">
                                                {getCategoryLabel(
                                                    selectedTicket.category
                                                )}
                                            </p>
                                        </div>

                                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                                            Description
                                        </p>

                                        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">
                                            {selectedTicket.description}
                                        </p>
                                    </div>

                                    {/* Ticket timeline */}

                                    <div className="rounded-xl border border-border bg-background/40 p-5">
                                        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold">
                                            <CalendarDays className="size-4 text-brand-soft" />
                                            Ticket Timeline
                                        </h3>

                                        <div className="space-y-4 text-xs">
                                            <div className="flex flex-wrap justify-between gap-2">
                                                <span className="text-muted-foreground">
                                                    Created
                                                </span>

                                                <span>
                                                    {formatDate(
                                                        selectedTicket.created_at
                                                    )}
                                                </span>
                                            </div>

                                            <div className="flex flex-wrap justify-between gap-2">
                                                <span className="text-muted-foreground">
                                                    Last updated
                                                </span>

                                                <span>
                                                    {formatDate(
                                                        selectedTicket.updated_at
                                                    )}
                                                </span>
                                            </div>

                                            <div className="flex flex-wrap justify-between gap-2">
                                                <span className="text-muted-foreground">
                                                    Closed
                                                </span>

                                                <span>
                                                    {formatDate(
                                                        selectedTicket.closed_at
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Right: Admin action */}

                                <div className="space-y-5">
                                    <div className="rounded-xl border border-border bg-background/40 p-5">
                                        <h3 className="flex items-center gap-2 text-sm font-semibold">
                                            <Headset className="size-4 text-brand-soft" />
                                            Manage Support Ticket
                                        </h3>

                                        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                                            Update the ticket status and provide
                                            a response to the user.
                                        </p>

                                        {/* Update error */}

                                        {updateError && (
                                            <div
                                                role="alert"
                                                className="mt-4 rounded-lg border border-red-400/20 bg-red-400/[0.05] p-3 text-xs text-red-300"
                                            >
                                                {updateError}
                                            </div>
                                        )}

                                        {/* Current status */}

                                        <div className="mt-6">
                                            <p className="mb-2 text-xs font-medium text-muted-foreground">
                                                Current Status
                                            </p>

                                            <StatusBadge
                                                status={selectedTicket.status}
                                            />
                                        </div>

                                        {/* Change status */}

                                        <div className="mt-6">
                                            <label
                                                htmlFor="ticket-status"
                                                className="mb-2 block text-xs font-medium"
                                            >
                                                Update Status
                                            </label>

                                            <select
                                                id="ticket-status"
                                                value={newStatus}
                                                disabled={saving}
                                                onChange={(event) =>
                                                    setNewStatus(
                                                        event.target.value as TicketStatus
                                                    )
                                                }
                                                className="h-11 w-full rounded-xl border border-border bg-background/70 px-4 text-sm outline-none transition focus:border-purple-400/40 disabled:opacity-50"
                                            >
                                                <option value="pending">
                                                    Pending
                                                </option>

                                                <option value="in_progress">
                                                    In Progress
                                                </option>

                                                <option value="resolved">
                                                    Resolved
                                                </option>

                                                <option value="rejected">
                                                    Rejected
                                                </option>
                                            </select>
                                        </div>

                                        {/* Admin response */}

                                        <div className="mt-6">
                                            <div className="mb-2 flex items-center justify-between gap-3">
                                                <label
                                                    htmlFor="admin-response"
                                                    className="text-xs font-medium"
                                                >
                                                    Response to User
                                                </label>

                                                <span className="text-[10px] text-muted-foreground">
                                                    {adminResponse.length}/5000
                                                </span>
                                            </div>

                                            <textarea
                                                id="admin-response"
                                                value={adminResponse}
                                                disabled={saving}
                                                onChange={(event) =>
                                                    setAdminResponse(
                                                        event.target.value
                                                    )
                                                }
                                                maxLength={5000}
                                                rows={8}
                                                placeholder="Write your response, investigation update or resolution here..."
                                                className="w-full resize-y rounded-xl border border-border bg-background/70 p-4 text-sm leading-relaxed outline-none transition placeholder:text-muted-foreground focus:border-purple-400/40 disabled:opacity-50"
                                            />

                                            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                                                This response will be visible to
                                                the user on their support page.
                                                Do not include internal credentials
                                                or confidential information.
                                            </p>
                                        </div>

                                        {/* Closing notice */}

                                        {(newStatus === "resolved" ||
                                            newStatus === "rejected") && (
                                                <div className="mt-4 flex items-start gap-2 rounded-xl border border-yellow-400/15 bg-yellow-400/[0.05] p-3 text-xs leading-relaxed text-yellow-300">
                                                    <AlertCircle className="mt-0.5 size-4 shrink-0" />

                                                    Please provide a clear explanation
                                                    before closing this ticket.
                                                </div>
                                            )}

                                        {/* Save button */}

                                        <button
                                            type="button"
                                            disabled={
                                                saving ||
                                                ((newStatus === "resolved" ||
                                                    newStatus === "rejected") &&
                                                    !adminResponse.trim())
                                            }
                                            onClick={() =>
                                                void handleUpdateTicket()
                                            }
                                            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-purple-500 px-4 py-3 text-sm font-medium text-white transition hover:bg-purple-600 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {saving ? (
                                                <>
                                                    <Loader2 className="size-4 animate-spin" />
                                                    Saving Changes...
                                                </>
                                            ) : (
                                                <>
                                                    <Save className="size-4" />
                                                    Save Ticket Update
                                                </>
                                            )}
                                        </button>
                                    </div>

                                    {/* Previous response */}

                                    {selectedTicket.admin_response && (
                                        <div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.04] p-5">
                                            <h3 className="flex items-center gap-2 text-xs font-medium text-emerald-300">
                                                <MessageSquare className="size-4" />
                                                Last Saved Response
                                            </h3>

                                            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">
                                                {selectedTicket.admin_response}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {/* Footer */}

                <footer className="flex items-center justify-between gap-3 border-t border-border pt-5">
                    <p className="text-[10px] text-muted-foreground">
                        Sissifier GPT Admin Console
                    </p>

                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                        <Headset className="size-3 text-brand-soft" />
                        Support Management
                    </div>
                </footer>
            </div>
        </main>
    );
}
