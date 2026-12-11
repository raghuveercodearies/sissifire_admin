// const API_URL = process.env.NEXT_PUBLIC_API_URL;

// if (!API_URL) {
//   throw new Error("NEXT_PUBLIC_API_URL is not configured");
// }

// export async function apiRequest<T>(
//   endpoint: string,
//   options: RequestInit = {},
// ): Promise<T> {
//   const response = await fetch(`${API_URL}${endpoint}`, {
//     ...options,
//     headers: {
//       "Content-Type": "application/json",
//       ...options.headers,
//     },
//   });

//   const data = await response.json().catch(() => null);

//   if (!response.ok) {
//     const message =
//       data?.detail ||
//       data?.message ||
//       `Request failed with status ${response.status}`;

//     throw new Error(
//       typeof message === "string" ? message : "Something went wrong",
//     );
//   }

//   return data as T;
// }



const API_URL = process.env.NEXT_PUBLIC_API_URL;

if (!API_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not configured");
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  if (isFormData) {
    headers.delete("Content-Type");
  } else if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(
    `${API_URL!.replace(/\/+$/, "")}${endpoint}`,
    {
      ...options,
      headers,
    },
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail =
      data?.detail ||
      data?.error?.message ||
      data?.message;

    const message =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
          ? detail
            .map(
              (item) =>
                `${item.loc?.join(".") ?? "Field"}: ${item.msg}`,
            )
            .join(", ")
          : `Request failed with status ${response.status}`;

    throw new Error(message);
  }

  return data as T;
}