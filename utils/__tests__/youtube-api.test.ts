import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchVideoMeta, type YtOEmbedResponse } from "../youtube-api";

const sample: YtOEmbedResponse = {
  title: "Test Video",
  author_name: "Author",
  author_url: "https://www.youtube.com/@author",
  type: "video",
  height: 113,
  width: 200,
  version: "1.0",
  provider_name: "YouTube",
  provider_url: "https://www.youtube.com/",
  thumbnail_url: "https://i.ytimg.com/vi/abc/hqdefault.jpg",
  thumbnail_width: 480,
  thumbnail_height: 360,
  html: "<iframe></iframe>",
};

describe("fetchVideoMeta", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("requests the oEmbed endpoint for the video", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(sample));
    vi.stubGlobal("fetch", fetchMock);

    await fetchVideoMeta("abc123");

    expect(fetchMock).toHaveBeenCalledWith(
      "https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=abc123&format=json",
    );
  });

  it("returns parsed JSON on success", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(sample)));
    expect(await fetchVideoMeta("abc123")).toEqual(sample);
  });

  it("returns null on a non-OK response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("Not Found", { status: 404 })),
    );
    expect(await fetchVideoMeta("abc123")).toBeNull();
  });

  it("returns null when fetch rejects", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
    expect(await fetchVideoMeta("abc123")).toBeNull();
  });

  it("returns null when the body is not valid JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("<html>", { status: 200 })),
    );
    expect(await fetchVideoMeta("abc123")).toBeNull();
  });
});
