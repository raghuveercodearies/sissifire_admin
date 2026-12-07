
const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000/api/v1";

function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;

  const tokenKeys = [
    "admin_access_token",
    "admin_token",
    "adminToken",
    "access_token",
    "token",
  ];

  for (const key of tokenKeys) {
    const token = localStorage.getItem(key);

    if (token) {
      return token;
    }
  }

  const adminKeys = ["admin", "admin_user", "adminUser"];

  for (const key of adminKeys) {
    const raw = localStorage.getItem(key);

    if (!raw) continue;

    try {
      const parsed = JSON.parse(raw);

      const token =
        parsed?.access_token ||
        parsed?.token ||
        parsed?.accessToken;

      if (token) return token;
    } catch {
      // Ignore invalid JSON.
    }
  }

  return null;
}

/* -------------------------------------------------------------------------- */
/* Reusable Admin API Client                                                  */
/* -------------------------------------------------------------------------- */

export async function adminDashboardFetch<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getAdminToken();

  if (!token) {
    throw new Error("Admin authentication token not found.");
  }

  // Preserve custom request headers.
  const headers = new Headers(options.headers);

  headers.set("Authorization", `Bearer ${token}`);
  headers.set("Accept", "application/json");

  // Set JSON content type when sending a JSON body.
  // Do not override multipart headers for file uploads.
  if (
    typeof options.body === "string" &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    method: options.method ?? "GET",
    headers,
    cache: "no-store",
  });

  if (response.status === 401) {
    throw new Error(
      "Your admin session is invalid or expired."
    );
  }

  if (response.status === 403) {
    throw new Error(
      "You do not have permission to perform this action."
    );
  }

  if (!response.ok) {
    const rawMessage = await response.text();

    let message =
      rawMessage || `API request failed: ${response.status}`;

    try {
      const parsed = JSON.parse(rawMessage);

      if (typeof parsed.detail === "string") {
        message = parsed.detail;
      } else if (Array.isArray(parsed.detail)) {
        message = parsed.detail
          .map(
            (item: { msg?: string }) =>
              item.msg || "Validation error"
          )
          .join(", ");
      } else if (typeof parsed.message === "string") {
        message = parsed.message;
      }
    } catch {
      // Use the original response text.
    }

    throw new Error(message);
  }

  // Handle successful requests that return no content.
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
