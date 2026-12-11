import { apiRequest } from "@/lib/api-client";

const BASE_PATH = "/admin/training-library";

export type ResourceStatus =
    | "draft"
    | "published"
    | "unpublished"
    | "deleted";

export type ResourceType = "pdf" | "image" | "video";

export interface TrainingResource {
    resource_id: string;
    title: string;
    description: string | null;
    file_type: ResourceType;
    filename: string;
    size_bytes: number;
    price: number | string;
    currency: string;
    status: ResourceStatus;
    preview_status?: string;
    thumbnail_url?: string | null;
    purchase_count?: number;
    created_at: string;
    updated_at?: string;
    assigned_users_count?: number;
}

export interface AssignmentUser {
    user_id: string;
    name: string | null;
    email: string;
    is_active: boolean;
}

export interface AssignmentUsersResponse {
    users: AssignmentUser[];
    total: number;
}

export interface ResourceAssignment {
    user_id: string;
    name: string | null;
    email: string;
    assigned_by: string;
    assigned_at: string;
}

export interface ResourceAssignmentsResponse {
    resource_id: string;
    assignments: ResourceAssignment[];
    total: number;
}

export interface UpdateAssignmentsPayload {
    user_ids: string[];
}

export interface ResourceListResponse {
    resources: TrainingResource[];
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
}

// export interface TrainingLibraryEarnings {
//     total_resources: number;
//     published_resources: number;
//     total_purchases: number;
//     total_revenue: number | string;
//     currency: string;
// }

export interface TrainingLibraryEarnings {
    total_resources: number;
    published_resources: number;
    total_purchases: number;
    gross_revenue: number | string;
    refunded_amount: number | string;
    revenue_after_refunds: number | string;
    currency: string;
    resources: {
        resource_id: string;
        title: string;
        total_purchases: number;
        gross_revenue: number | string;
        refunded_amount: number | string;
        revenue_after_refunds: number | string;
        currency: string;
    }[];
}

export interface ResourcePurchase {
    purchase_id: string;
    user_id: string;
    resource_id: string;
    amount_paid: number | string;
    currency: string;
    status: string;
    purchased_at: string;
    name?: string;
    email?: string;
}

export interface ResourcePurchasesResponse {
    purchases: ResourcePurchase[];
    total: number;
}

export interface CreateResourcePayload {
    title: string;
    description?: string;
    price: string;
    file: File;
}

export interface UpdateResourcePayload {
    title?: string;
    description?: string;
    price?: string;
    status?: ResourceStatus;
}

function getAdminHeaders(): HeadersInit {
    if (typeof window === "undefined") {
        return {};
    }

    const token = localStorage.getItem(
        "admin_access_token",
    );

    if (!token) {
        throw new Error(
            "Admin session expired. Please log in again.",
        );
    }

    return {
        Authorization: `Bearer ${token}`,
    };
}

export async function getTrainingResources(params: {
    page?: number;
    page_size?: number;
    search?: string;
    status?: string;
    file_type?: string;
} = {}) {
    const query = new URLSearchParams();

    query.set("page", String(params.page ?? 1));
    query.set(
        "page_size",
        String(params.page_size ?? 10),
    );

    if (params.search) {
        query.set("search", params.search);
    }

    if (params.status) {
        query.set("status", params.status);
    }

    if (params.file_type) {
        query.set("file_type", params.file_type);
    }

    return apiRequest<ResourceListResponse>(
        `${BASE_PATH}/resources?${query.toString()}`,
        {
            headers: getAdminHeaders(),
        },
    );
}

export async function getTrainingResource(
    resourceId: string,
) {
    return apiRequest<TrainingResource>(
        `${BASE_PATH}/resources/${encodeURIComponent(resourceId)}`,
        {
            headers: getAdminHeaders(),
        },
    );
}

export async function createTrainingResource(
    payload: CreateResourcePayload,
) {
    const formData = new FormData();

    formData.append("title", payload.title);
    formData.append("price", payload.price);
    formData.append("file", payload.file);

    if (payload.description) {
        formData.append(
            "description",
            payload.description,
        );
    }

    return apiRequest<TrainingResource>(
        `${BASE_PATH}/resources`,
        {
            method: "POST",
            headers: getAdminHeaders(),
            body: formData,
        },
    );
}

export async function updateTrainingResource(
    resourceId: string,
    payload: UpdateResourcePayload,
) {
    return apiRequest<TrainingResource>(
        `${BASE_PATH}/resources/${encodeURIComponent(resourceId)}`,
        {
            method: "PATCH",
            headers: getAdminHeaders(),
            body: JSON.stringify(payload),
        },
    );
}

export async function deleteTrainingResource(
    resourceId: string,
) {
    return apiRequest<unknown>(
        `${BASE_PATH}/resources/${encodeURIComponent(resourceId)}`,
        {
            method: "DELETE",
            headers: getAdminHeaders(),
        },
    );
}

export async function getTrainingLibraryEarnings() {
    return apiRequest<TrainingLibraryEarnings>(
        `${BASE_PATH}/earnings`,
        {
            headers: getAdminHeaders(),
        },
    );
}

export async function getResourcePurchases(
    resourceId: string,
) {
    return apiRequest<ResourcePurchasesResponse>(
        `${BASE_PATH}/resources/${encodeURIComponent(resourceId)}/purchases`,
        {
            headers: getAdminHeaders(),
        },
    );
}

// Search users eligible for training resource assignments.
export async function getAssignmentUsers(
    search = "",
    signal?: AbortSignal,
) {
    const query = new URLSearchParams();

    if (search.trim()) {
        query.set("search", search.trim());
    }

    return apiRequest<AssignmentUsersResponse>(
        `${BASE_PATH}/assignment-users?${query.toString()}`,
        {
            headers: getAdminHeaders(),
            signal,
        },
    );
}


// Get all existing assignments for a resource.
export async function getResourceAssignments(
    resourceId: string,
) {
    return apiRequest<ResourceAssignmentsResponse>(
        `${BASE_PATH}/resources/${encodeURIComponent(resourceId)}/assignments`,
        {
            headers: getAdminHeaders(),
        },
    );
}


// Replace the resource's assignment list with the selected users.
export async function updateResourceAssignments(
    resourceId: string,
    payload: UpdateAssignmentsPayload,
) {
    return apiRequest<ResourceAssignmentsResponse>(
        `${BASE_PATH}/resources/${encodeURIComponent(resourceId)}/assignments`,
        {
            method: "PUT",
            headers: getAdminHeaders(),
            body: JSON.stringify(payload),
        },
    );
}