import { browser } from "wxt/browser";
import type { NoteData } from "./storage";

/**
 * Notes backup file shared between YT CC Copy and Nukilang.
 * Bump EXPORT_VERSION only for breaking changes to the shape below.
 */
export const EXPORT_FORMAT = "nukilang-notes";
export const EXPORT_VERSION = 1;

export interface ExportedNote extends NoteData {
  videoId: string;
}

export interface NotesExport {
  format: typeof EXPORT_FORMAT;
  version: number;
  /** Which extension wrote the file, e.g. "yt-cc-copy" or "nukilang". */
  source: string;
  exportedAt: string;
  notes: ExportedNote[];
}

/** Keys starting with "_" are internal (index, settings), never notes. */
function isInternalKey(key: string): boolean {
  return key.startsWith("_");
}

/** Turns a raw storage value into a note, or null if it isn't one. */
export function toNoteData(raw: unknown, now: string): NoteData | null {
  if (typeof raw === "string") {
    return { text: raw, createdAt: now, updatedAt: now };
  }
  if (raw && typeof raw === "object" && typeof (raw as NoteData).text === "string") {
    const note = raw as NoteData;
    return {
      text: note.text,
      title: note.title,
      thumbnailUrl: note.thumbnailUrl,
      syncedAt: note.syncedAt,
      createdAt: note.createdAt ?? now,
      updatedAt: note.updatedAt ?? note.createdAt ?? now,
    };
  }
  return null;
}

/**
 * Builds the export from a full storage snapshot. Scans every key rather than
 * only the notes index, so notes missing from the index are not left behind.
 */
export function buildExport(
  storage: Record<string, unknown>,
  source: string,
  now: Date = new Date(),
): NotesExport {
  const iso = now.toISOString();
  const notes: ExportedNote[] = [];
  for (const [key, raw] of Object.entries(storage)) {
    if (isInternalKey(key)) continue;
    const note = toNoteData(raw, iso);
    if (note) notes.push({ videoId: key, ...note });
  }
  notes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    source,
    exportedAt: iso,
    notes,
  };
}

export function exportFilename(source: string, now: Date = new Date()): string {
  return `${source}-notes-${now.toISOString().slice(0, 10)}.json`;
}

export async function exportNotes(source: string): Promise<NotesExport> {
  const storage = await browser.storage.local.get(null);
  return buildExport(storage, source);
}

/** Saves the export as a JSON file via a temporary download link. */
export function downloadExport(data: NotesExport, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
