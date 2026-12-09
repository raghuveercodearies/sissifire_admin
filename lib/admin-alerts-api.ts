import { adminDashboardFetch } from "@/lib/admin-dashboard-api";

export interface AdminAlert {
    notification_id: string;
    type: string;
    title: string;
    message: string;
    user_id: string;
    user_name: string;
    user_email: string;
    registration_method: "email" | "google" | "password_reset";
    is_read: boolean;
    read_at: string | null;
    created_at: string;
}

export interface AdminAlertListResponse {
    items: AdminAlert[];
    total: number;
    unread_count: number;
    limit: number;
    offset: number;
    has_more: boolean;
}

export interface UnreadCountResponse {
    unread_count: number;
}

export interface MarkAlertReadResponse {
    notification_id: string;
    is_read: boolean;
    read_at: string;
}

export interface MarkAllAlertsReadResponse {
    message: string;
    marked_count: number;
    unread_count: number;
}

export const adminAlertsApi = {
    list(
        limit = 20,
        offset = 0,
        unreadOnly = false,
    ) {
        return adminDashboardFetch<AdminAlertListResponse>(
            `/admin/alerts?limit=${limit}&offset=${offset}&unread_only=${unreadOnly}`,
        );
    },

    unreadCount() {
        return adminDashboardFetch<UnreadCountResponse>(
            "/admin/alerts/unread-count",
        );
    },

    markAsRead(notificationId: string) {
        return adminDashboardFetch<MarkAlertReadResponse>(
            `/admin/alerts/${encodeURIComponent(notificationId)}/read`,
            {
                method: "PATCH",
            },
        );
    },

    markAllAsRead() {
        return adminDashboardFetch<MarkAllAlertsReadResponse>(
            "/admin/alerts/read-all",
            {
                method: "PATCH",
            },
        );
    },
};