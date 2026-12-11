import { beforeEach, describe, expect, it } from "vitest";
import { browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";
import {
  EXPORT_FORMAT,
  EXPORT_VERSION,
  ImportError,
  buildExport,
  describeImport,
  importNotes,
  parseImport,
} from "../notes-transfer";
import { getAllNotes, getNote, INDEX_KEY } from "../storage";

const NOW = new Date("2026-12-12T00:00:00.000Z");
const OLD = "2026-01-01T00:00:00.000Z";
const MID = "2026-06-01T00:00:00.000Z";

function file(notes: unknown[], extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    source: "yt-cc-copy",
    exportedAt: OLD,
    notes,
    ...extra,
  });
}

describe("parseImport", () => {
  it("rejects text that is not JSON", () => {
    expect(() => parseImport("not json")).toThrow(ImportError);
  });

  it("rejects JSON that is not a notes export", () => {
    expect(() => parseImport(JSON.stringify({ hello: 1 }))).toThrow(
      /not a notes export/,
    );
    expect(() => parseImport(file([], { format: "other" }))).toThrow(ImportError);
  });

  it("rejects files from a newer format version", () => {
    expect(() =>
      parseImport(file([], { version: EXPORT_VERSION + 1 })),
    ).toThrow(/newer version/);
  });

  it("returns valid notes and counts invalid entries", () => {
    const parsed = parseImport(
      file([
        { videoId: "abc", text: "hello", createdAt: OLD, updatedAt: MID },
        { videoId: "", text: "no id" },
        { videoId: "_yt_cc_settings", text: "internal key" },
        { videoId: "def" },
        null,
      ]),
      NOW,
    );
    expect(parsed.notes).toEqual([
      { videoId: "abc", text: "hello", createdAt: OLD, updatedAt: MID },
    ]);
    expect(parsed.invalid).toBe(4);
  });

  it("round-trips a file produced by buildExport", () => {
    const exported = buildExport(
      { v1: { text: "one", title: "T", createdAt: OLD, updatedAt: MID } },
      "yt-cc-copy",
      NOW,
    );
    const parsed = parseImport(JSON.stringify(exported), NOW);
    expect(parsed.notes).toEqual(exported.notes);
  });
});

describe("importNotes", () => {
  beforeEach(() => fakeBrowser.reset());

  it("adds new notes with their original timestamps and metadata", async () => {
    const parsed = parseImport(
      file([
        {
          videoId: "v1",
          text: "one",
          title: "Video 1",
          thumbnailUrl: "https://i.ytimg.com/v1.jpg",
          syncedAt: MID,
          createdAt: OLD,
          updatedAt: MID,
        },
      ]),
      NOW,
    );
    const result = await importNotes(parsed, NOW);
    expect(result).toEqual({ added: 1, merged: 0, unchanged: 0, invalid: 0 });
    expect(await getNote("v1")).toEqual({
      text: "one",
      title: "Video 1",
      thumbnailUrl: "https://i.ytimg.com/v1.jpg",
      syncedAt: MID,
      createdAt: OLD,
      updatedAt: MID,
    });
  });

  it("adds imported notes to the index so they show in Manage Notes", async () => {
    await browser.storage.local.set({
      [INDEX_KEY]: ["existing"],
      existing: { text: "x", createdAt: OLD, updatedAt: OLD },
    });
    await importNotes(
      parseImport(file([{ videoId: "v1", text: "one" }]), NOW),
      NOW,
    );
    const ids = (await getAllNotes()).map(([id]) => id);
    expect(ids).toEqual(["existing", "v1"]);
  });

  it("leaves a note unchanged when its text is already present", async () => {
    await browser.storage.local.set({
      [INDEX_KEY]: ["v1"],
      v1: { text: "line a\n\nline b", createdAt: OLD, updatedAt: OLD },
    });
    const result = await importNotes(
      parseImport(file([{ videoId: "v1", text: "line b" }]), NOW),
      NOW,
    );
    expect(result.unchanged).toBe(1);
    expect((await getNote("v1"))?.updatedAt).toBe(OLD);
  });

  it("appends different text to an existing note instead of overwriting", async () => {
    await browser.storage.local.set({
      [INDEX_KEY]: ["v1"],
      v1: { text: "mine", title: "Kept", createdAt: MID, updatedAt: MID },
    });
    const result = await importNotes(
      parseImport(
        file([
          {
            videoId: "v1",
            text: "imported",
            title: "Other",
            thumbnailUrl: "https://i.ytimg.com/v1.jpg",
            createdAt: OLD,
            updatedAt: OLD,
          },
        ]),
        NOW,
      ),
      NOW,
    );
    expect(result.merged).toBe(1);
    expect(await getNote("v1")).toEqual({
      text: "mine\n\nimported",
      title: "Kept",
      thumbnailUrl: "https://i.ytimg.com/v1.jpg",
      syncedAt: undefined,
      createdAt: OLD,
      updatedAt: NOW.toISOString(),
    });
  });

  it("upgrades a legacy plain-string note while merging", async () => {
    await browser.storage.local.set({ [INDEX_KEY]: ["v1"], v1: "legacy" });
    await importNotes(
      parseImport(file([{ videoId: "v1", text: "new" }]), NOW),
      NOW,
    );
    expect((await getNote("v1"))?.text).toBe("legacy\n\nnew");
  });

  it("handles the same video appearing twice in one file", async () => {
    const result = await importNotes(
      parseImport(
        file([
          { videoId: "v1", text: "first" },
          { videoId: "v1", text: "second" },
          { videoId: "v1", text: "first" },
        ]),
        NOW,
      ),
      NOW,
    );
    expect(result).toEqual({ added: 1, merged: 1, unchanged: 1, invalid: 0 });
    expect((await getNote("v1"))?.text).toBe("first\n\nsecond");
  });

  it("is safe to run twice with the same file", async () => {
    const text = file([{ videoId: "v1", text: "one" }]);
    await importNotes(parseImport(text, NOW), NOW);
    const second = await importNotes(parseImport(text, NOW), NOW);
    expect(second).toEqual({ added: 0, merged: 0, unchanged: 1, invalid: 0 });
    expect((await getNote("v1"))?.text).toBe("one");
  });

  it("does not touch settings or unrelated notes", async () => {
    await browser.storage.local.set({
      _yt_cc_settings: { translateTarget: "ja" },
      other: { text: "keep", createdAt: OLD, updatedAt: OLD },
    });
    await importNotes(
      parseImport(file([{ videoId: "v1", text: "one" }]), NOW),
      NOW,
    );
    const all = await browser.storage.local.get(null);
    expect(all._yt_cc_settings).toEqual({ translateTarget: "ja" });
    expect(all.other).toEqual({ text: "keep", createdAt: OLD, updatedAt: OLD });
  });
});

describe("describeImport", () => {
  it("summarises each kind of result", () => {
    expect(
      describeImport({ added: 2, merged: 1, unchanged: 3, invalid: 1 }),
    ).toBe(
      "Import complete: 2 new notes added, 1 existing note updated, 3 already up to date, 1 skipped (invalid).",
    );
  });

  it("says when there was nothing to import", () => {
    expect(
      describeImport({ added: 0, merged: 0, unchanged: 0, invalid: 0 }),
    ).toBe("The file has no notes to import.");
  });
});
