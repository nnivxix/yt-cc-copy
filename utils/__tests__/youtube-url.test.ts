import { describe, expect, it } from "vitest";
import {
  extractVideoId,
  isYouTubeHostFromUrl,
  isYouTubeVideoPage,
  videoKey,
} from "../youtube-url";

describe("isYouTubeHostFromUrl", () => {
  it.each([
    "https://youtube.com/",
    "https://www.youtube.com/watch?v=abc",
    "https://m.youtube.com/",
    "https://music.youtube.com/",
    "https://www.youtube-nocookie.com/embed/abc",
    "https://WWW.YouTube.com/",
  ])("returns true for %s", (url) => {
    expect(isYouTubeHostFromUrl(url)).toBe(true);
  });

  it.each([
    "https://notyoutube.com/",
    "https://youtube.com.evil.com/",
    "https://google.com/",
    "not a url",
    "",
  ])("returns false for %s", (url) => {
    expect(isYouTubeHostFromUrl(url)).toBe(false);
  });
});

describe("isYouTubeVideoPage", () => {
  it.each([
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://m.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://www.youtube.com/embed/dQw4w9WgXcQ",
    "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    "https://www.youtube.com/shorts/dQw4w9WgXcQ",
  ])("returns true for %s", (url) => {
    expect(isYouTubeVideoPage(url)).toBe(true);
  });

  it.each([
    "https://www.youtube.com/",
    "https://www.youtube.com/channel/UC123",
    "https://www.youtube.com/results?search_query=test",
    "https://www.youtube.com/watchlater",
    "https://example.com/watch?v=dQw4w9WgXcQ",
    "not a url",
  ])("returns false for %s", (url) => {
    expect(isYouTubeVideoPage(url)).toBe(false);
  });
});

describe("extractVideoId", () => {
  it("extracts the id from a watch URL", () => {
    expect(extractVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
  });

  it("extracts the id from a watch URL with extra params", () => {
    expect(
      extractVideoId(
        "https://www.youtube.com/watch?list=PL1&v=dQw4w9WgXcQ&t=30s",
      ),
    ).toBe("dQw4w9WgXcQ");
  });

  it("extracts the id from an embed URL", () => {
    expect(
      extractVideoId("https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1"),
    ).toBe("dQw4w9WgXcQ");
  });

  it("extracts the id from a shorts URL", () => {
    expect(extractVideoId("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
  });

  it("returns null when there is no id", () => {
    expect(extractVideoId("https://www.youtube.com/")).toBeNull();
    expect(extractVideoId("https://www.youtube.com/watch")).toBeNull();
    expect(extractVideoId("https://www.youtube.com/embed/")).toBeNull();
  });

  it("returns null for invalid input", () => {
    expect(extractVideoId("not a url")).toBeNull();
    expect(extractVideoId("")).toBeNull();
  });
});

describe("videoKey", () => {
  it("returns the video id when present", () => {
    expect(videoKey("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
  });

  it("falls back to the full URL", () => {
    expect(videoKey("https://www.youtube.com/feed/history")).toBe(
      "https://www.youtube.com/feed/history",
    );
  });
});
