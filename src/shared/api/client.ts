import { networkError, parseApiError } from "./errors";

function apiUrl(path: string): string {
  const isServer = typeof window === "undefined";
  const base = isServer
    ? process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL
    : process.env.NEXT_PUBLIC_API_URL;
  if (!base) {
    throw new Error(
      "The API URL is not set. Configure NEXT_PUBLIC_API_URL and, for server-side requests, optionally INTERNAL_API_URL.",
    );
  }
  return `${base.replace(/\/+$/, "")}${path}`;
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const url = apiUrl(path);
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw networkError();
  }

  const body = await readBody(response);
  if (!response.ok) {
    throw parseApiError(response.status, body);
  }
  return body as T;
}
