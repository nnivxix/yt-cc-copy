import { browser } from "wxt/browser";
import { INDEX_KEY, type NoteData } from "./storage";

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

/* ------------------------------------------------------------------ */
/* Import                                                              */
/* ------------------------------------------------------------------ */

export class ImportError extends Error {}

export interface ParsedImport {
  notes: ExportedNote[];
  /** Entries in the file that were not valid notes. */
  invalid: number;
}

export interface ImportResult {
  /** New notes created. */
  added: number;
  /** Existing notes that got the imported text appended. */
  merged: number;
  /** Notes already present with the same text. */
  unchanged: number;
  /** Entries in the file that were not valid notes. */
  invalid: number;
}

function isValidVideoId(id: unknown): id is string {
  return typeof id === "string" && id.length > 0 && !isInternalKey(id);
}

/** Validates a backup file's text and returns the notes it contains. */
export function parseImport(text: string, now: Date = new Date()): ParsedImport {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ImportError("This file is not valid JSON.");
  }
  if (
    !data ||
    typeof data !== "object" ||
    (data as NotesExport).format !== EXPORT_FORMAT ||
    !Array.isArray((data as NotesExport).notes)
  ) {
    throw new ImportError(
      "This file is not a notes export from YT CC Copy or Nukilang.",
    );
  }
  const file = data as NotesExport;
  if (typeof file.version !== "number" || file.version > EXPORT_VERSION) {
    throw new ImportError(
      "This file was made by a newer version. Update Nukilang and try again.",
    );
  }

  const iso = now.toISOString();
  const notes: ExportedNote[] = [];
  let invalid = 0;
  for (const entry of file.notes as unknown[]) {
    const videoId = (entry as ExportedNote | null)?.videoId;
    const note = toNoteData(entry, iso);
    if (!isValidVideoId(videoId) || !note) {
      invalid++;
      continue;
    }
    notes.push({ videoId, ...note });
  }
  return { notes, invalid };
}

/**
 * Writes imported notes into local storage without losing anything:
 * - new video → note is added as-is (timestamps and metadata kept)
 * - existing video, imported text already contained → left unchanged
 * - existing video, different text → imported text is appended
 */
export async function importNotes(
  parsed: ParsedImport,
  now: Date = new Date(),
): Promise<ImportResult> {
  const iso = now.toISOString();
  const ids = parsed.notes.map((n) => n.videoId);
  const stored = await browser.storage.local.get([...ids, INDEX_KEY]);
  const index = new Set<string>((stored[INDEX_KEY] as string[]) ?? []);
  const writes: Record<string, NoteData> = {};
  const result: ImportResult = {
    added: 0,
    merged: 0,
    unchanged: 0,
    invalid: parsed.invalid,
  };

  for (const { videoId, ...incoming } of parsed.notes) {
    // A file can repeat a video; build on what this import already wrote.
    const existing =
      writes[videoId] ?? toNoteData(stored[videoId], iso) ?? undefined;

    if (!existing) {
      writes[videoId] = incoming;
      result.added++;
    } else if (existing.text.includes(incoming.text)) {
      result.unchanged++;
    } else {
      writes[videoId] = {
        ...existing,
        text: existing.text ? `${existing.text}\n\n${incoming.text}` : incoming.text,
        title: existing.title ?? incoming.title,
        thumbnailUrl: existing.thumbnailUrl ?? incoming.thumbnailUrl,
        syncedAt: existing.syncedAt ?? incoming.syncedAt,
        createdAt:
          incoming.createdAt < existing.createdAt
            ? incoming.createdAt
            : existing.createdAt,
        updatedAt: iso,
      };
      result.merged++;
    }
    index.add(videoId);
  }

  await browser.storage.local.set({ ...writes, [INDEX_KEY]: [...index] });
  return result;
}

/** One-line summary of an import for the UI. */
export function describeImport(result: ImportResult): string {
  const plural = (n: number) => (n === 1 ? "note" : "notes");
  const parts: string[] = [];
  if (result.added) parts.push(`${result.added} new ${plural(result.added)} added`);
  if (result.merged)
    parts.push(`${result.merged} existing ${plural(result.merged)} updated`);
  if (result.unchanged) parts.push(`${result.unchanged} already up to date`);
  if (result.invalid) parts.push(`${result.invalid} skipped (invalid)`);
  return parts.length ? `Import complete: ${parts.join(", ")}.` : "The file has no notes to import.";
}
