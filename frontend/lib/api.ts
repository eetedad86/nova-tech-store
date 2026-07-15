const configuredApiBaseUrl =
  process.env
    .NEXT_PUBLIC_API_BASE_URL
    ?.trim();

if (!configuredApiBaseUrl) {
  throw new Error(
    "NEXT_PUBLIC_API_BASE_URL is not configured."
  );
}

export const API_BASE_URL =
  configuredApiBaseUrl.replace(
    /\/+$/,
    ""
  );

export function apiUrl(
  path: string
): string {
  const normalizedPath = path
    .trim()
    .replace(/^\/+/, "");

  return `${API_BASE_URL}/${normalizedPath}`;
}