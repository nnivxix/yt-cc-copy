import { beforeEach, describe, expect, it } from "vitest";
import { browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";
import {
  EXPORT_FORMAT,
  EXPORT_VERSION,
  buildExport,
  exportFilename,
  exportNotes,
  toNoteData,
} from "../notes-transfer";

const NOW = new Date("2026-12-11T08:00:00.000Z");
const ISO = NOW.toISOString();

describe("notes-transfer", () => {
  describe("toNoteData", () => {
    it("converts a legacy plain-string note", () => {
      expect(toNoteData("hello", ISO)).toEqual({
        text: "hello",
        createdAt: ISO,
        updatedAt: ISO,
      });
    });

    it("keeps all fields of a structured note", () => {
      const note = {
        text: "hi",
        title: "Video",
        thumbnailUrl: "https://i.ytimg.com/x.jpg",
        syncedAt: "2026-01-02T00:00:00.000Z",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-03T00:00:00.000Z",
      };
      expect(toNoteData(note, ISO)).toEqual(note);
    });

    it("fills missing timestamps", () => {
      expect(toNoteData({ text: "x" }, ISO)).toMatchObject({
        createdAt: ISO,
        updatedAt: ISO,
      });
    });

    it("rejects values that are not notes", () => {
      expect(toNoteData(null, ISO)).toBeNull();
      expect(toNoteData(42, ISO)).toBeNull();
      expect(toNoteData({ translateTarget: "id" }, ISO)).toBeNull();
    });
  });

  describe("buildExport", () => {
    it("wraps notes with format metadata", () => {
      const result = buildExport({}, "yt-cc-copy", NOW);
      expect(result).toEqual({
        format: EXPORT_FORMAT,
        version: EXPORT_VERSION,
        source: "yt-cc-copy",
        exportedAt: ISO,
        notes: [],
      });
    });

    it("skips internal keys like the index and settings", () => {
      const result = buildExport(
        {
          _yt_cc_notes_index: ["abc"],
          _yt_cc_settings: { translateTarget: "id" },
          abc: "note",
        },
        "yt-cc-copy",
        NOW,
      );
      expect(result.notes.map((n) => n.videoId)).toEqual(["abc"]);
    });

    it("includes notes missing from the index", () => {
      const result = buildExport(
        { _yt_cc_notes_index: ["a"], a: "first", orphan: "second" },
        "yt-cc-copy",
        NOW,
      );
      expect(result.notes.map((n) => n.videoId).sort()).toEqual([
        "a",
        "orphan",
      ]);
    });

    it("sorts notes by last updated, newest first", () => {
      const result = buildExport(
        {
          old: { text: "o", createdAt: ISO, updatedAt: "2026-01-01T00:00:00.000Z" },
          new: { text: "n", createdAt: ISO, updatedAt: "2026-06-01T00:00:00.000Z" },
        },
        "yt-cc-copy",
        NOW,
      );
      expect(result.notes.map((n) => n.videoId)).toEqual(["new", "old"]);
    });
  });

  describe("exportFilename", () => {
    it("uses the source and date", () => {
      expect(exportFilename("yt-cc-copy", NOW)).toBe(
        "yt-cc-copy-notes-2026-12-11.json",
      );
    });
  });

  describe("exportNotes", () => {
    beforeEach(() => fakeBrowser.reset());

    it("reads every note from local storage", async () => {
      await browser.storage.local.set({
        _yt_cc_notes_index: ["v1"],
        v1: { text: "one", createdAt: ISO, updatedAt: ISO },
        v2: "two",
      });
      const result = await exportNotes("yt-cc-copy");
      expect(result.notes).toHaveLength(2);
      expect(result.notes.find((n) => n.videoId === "v2")?.text).toBe("two");
    });

    it("does not modify storage", async () => {
      await browser.storage.local.set({ v1: "legacy" });
      await exportNotes("yt-cc-copy");
      expect((await browser.storage.local.get("v1")).v1).toBe("legacy");
    });
  });
});
