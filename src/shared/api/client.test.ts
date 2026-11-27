import { afterEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "./client";

const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));

describe("apiFetch", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    fetchMock.mockClear();
  });

  it("uses the internal URL for server-side requests when configured", async () => {
    vi.stubEnv("INTERNAL_API_URL", "http://app-backend:5000");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:5000");
    vi.stubGlobal("fetch", fetchMock);

    await apiFetch("/memes");

    expect(fetchMock).toHaveBeenCalledWith(
      "http://app-backend:5000/memes",
      undefined,
    );
  });

  it("falls back to the public URL for server-side requests", async () => {
    vi.stubEnv("INTERNAL_API_URL", "");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:5000");
    vi.stubGlobal("fetch", fetchMock);

    await apiFetch("/memes");

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:5000/memes",
      undefined,
    );
  });

  it("uses the public URL for browser requests", async () => {
    vi.stubEnv("INTERNAL_API_URL", "http://app-backend:5000");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:5000");
    vi.stubGlobal("window", {});
    vi.stubGlobal("fetch", fetchMock);

    await apiFetch("/memes");

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:5000/memes",
      undefined,
    );
  });
});
