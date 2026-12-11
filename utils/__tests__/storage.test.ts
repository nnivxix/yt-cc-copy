import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";
import {
  deleteNote,
  getAllNotes,
  getNote,
  saveNote,
  updateNoteMeta,
  type NoteData,
} from "../storage";

const INDEX_KEY = "_yt_cc_notes_index";
const T1 = new Date("2026-01-01T00:00:00.000Z");
const T2 = new Date("2026-01-02T00:00:00.000Z");
const T3 = new Date("2026-01-03T00:00:00.000Z");

async function readIndex(): Promise<string[] | undefined> {
  return (await browser.storage.local.get(INDEX_KEY))[INDEX_KEY] as
    | string[]
    | undefined;
}

async function readRaw(key: string): Promise<unknown> {
  return (await browser.storage.local.get(key))[key];
}

describe("storage", () => {
  beforeEach(() => {
    fakeBrowser.reset();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(T1);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("saveNote", () => {
    it("creates a new note and adds it to the index", async () => {
      await saveNote("vid1", "hello");

      expect(await getNote("vid1")).toEqual({
        text: "hello",
        createdAt: T1.toISOString(),
        updatedAt: T1.toISOString(),
      });
      expect(await readIndex()).toEqual(["vid1"]);
    });

    it("updates an existing note, keeping createdAt and metadata", async () => {
      await saveNote("vid1", "first");
      vi.setSystemTime(T2);
      await updateNoteMeta("vid1", { title: "Title", thumbnailUrl: "thumb.jpg" });
      vi.setSystemTime(T3);
      await saveNote("vid1", "second");

      expect(await getNote("vid1")).toEqual({
        text: "second",
        title: "Title",
        thumbnailUrl: "thumb.jpg",
        syncedAt: T2.toISOString(),
        createdAt: T1.toISOString(),
        updatedAt: T3.toISOString(),
      });
    });

    it("does not duplicate index entries", async () => {
      await saveNote("vid1", "a");
      await saveNote("vid1", "b");
      await saveNote("vid2", "c");
      expect(await readIndex()).toEqual(["vid1", "vid2"]);
    });
  });

  describe("getNote", () => {
    it("returns null for a missing note", async () => {
      expect(await getNote("missing")).toBeNull();
    });

    it("migrates old string-format notes and writes them back", async () => {
      await browser.storage.local.set({ vid1: "legacy text" });

      const expected: NoteData = {
        text: "legacy text",
        createdAt: T1.toISOString(),
        updatedAt: T1.toISOString(),
      };
      expect(await getNote("vid1")).toEqual(expected);
      await vi.waitFor(async () => {
        expect(await readRaw("vid1")).toEqual(expected);
      });
    });
  });

  describe("getAllNotes", () => {
    it("returns an empty list when there are no notes", async () => {
      expect(await getAllNotes()).toEqual([]);
    });

    it("returns notes in index order", async () => {
      await saveNote("vid1", "one");
      await saveNote("vid2", "two");

      const notes = await getAllNotes();
      expect(notes.map(([id]) => id)).toEqual(["vid1", "vid2"]);
      expect(notes.map(([, n]) => n.text)).toEqual(["one", "two"]);
    });

    it("ignores keys not in the index, such as settings", async () => {
      await saveNote("vid1", "one");
      await browser.storage.local.set({
        _yt_cc_settings: { translateTarget: "id" },
        orphan: { text: "x", createdAt: "", updatedAt: "" },
      });

      const notes = await getAllNotes();
      expect(notes.map(([id]) => id)).toEqual(["vid1"]);
    });

    it("skips index entries whose note is missing", async () => {
      await saveNote("vid1", "one");
      await browser.storage.local.set({ [INDEX_KEY]: ["ghost", "vid1"] });

      const notes = await getAllNotes();
      expect(notes.map(([id]) => id)).toEqual(["vid1"]);
    });

    it("migrates old string-format notes", async () => {
      await browser.storage.local.set({
        [INDEX_KEY]: ["vid1"],
        vid1: "legacy",
      });

      expect(await getAllNotes()).toEqual([
        [
          "vid1",
          {
            text: "legacy",
            createdAt: T1.toISOString(),
            updatedAt: T1.toISOString(),
          },
        ],
      ]);
    });
  });

  describe("deleteNote", () => {
    it("removes the note and its index entry", async () => {
      await saveNote("vid1", "one");
      await saveNote("vid2", "two");

      await deleteNote("vid1");

      expect(await getNote("vid1")).toBeNull();
      expect(await readIndex()).toEqual(["vid2"]);
    });

    it("is a no-op for unknown ids", async () => {
      await saveNote("vid1", "one");
      const setSpy = vi.spyOn(browser.storage.local, "set");

      await deleteNote("unknown");

      expect(await readIndex()).toEqual(["vid1"]);
      expect(setSpy).not.toHaveBeenCalled();
      setSpy.mockRestore();
    });
  });

  describe("updateNoteMeta", () => {
    it("does nothing when the note does not exist", async () => {
      await updateNoteMeta("missing", { title: "T" });
      expect(await readRaw("missing")).toBeUndefined();
    });

    it("updates provided fields and sets syncedAt", async () => {
      await saveNote("vid1", "text");
      vi.setSystemTime(T2);

      await updateNoteMeta("vid1", { title: "Title", thumbnailUrl: "thumb.jpg" });

      expect(await getNote("vid1")).toEqual({
        text: "text",
        title: "Title",
        thumbnailUrl: "thumb.jpg",
        syncedAt: T2.toISOString(),
        createdAt: T1.toISOString(),
        updatedAt: T1.toISOString(),
      });
    });

    it("leaves fields untouched when they are undefined", async () => {
      await saveNote("vid1", "text");
      await updateNoteMeta("vid1", { title: "Old", thumbnailUrl: "old.jpg" });
      vi.setSystemTime(T2);

      await updateNoteMeta("vid1", { title: "New" });

      const note = await getNote("vid1");
      expect(note?.title).toBe("New");
      expect(note?.thumbnailUrl).toBe("old.jpg");
      expect(note?.syncedAt).toBe(T2.toISOString());
    });
  });
});
