<p align="center">
  <img src="public/icon/128.png" alt="Nukilang logo" width="96" height="96">
</p>

<p align="center">
  <a href="https://github.com/nnivxix/nukilang/releases/latest"><img src="https://img.shields.io/github/v/release/nnivxix/nukilang?label=version" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/nnivxix/nukilang" alt="License"></a>
  <a href="https://github.com/nnivxix/nukilang/commits"><img src="https://img.shields.io/github/last-commit/nnivxix/nukilang" alt="Last commit"></a>
  <a href="https://github.com/nnivxix/nukilang/stargazers"><img src="https://img.shields.io/github/stars/nnivxix/nukilang" alt="GitHub stars"></a>
  <img src="https://img.shields.io/badge/Vue-3-4FC08D?logo=vuedotjs&logoColor=white" alt="Vue 3">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/WXT-framework-67D55E" alt="WXT">
</p>

# Nukilang

> **Heard it? Keep it.**

**_Formerly YT CC Copy._** The name comes from **nukil** (to quote, to excerpt) + **language**.

A browser extension that lets you copy YouTube closed captions (CC) to your clipboard and save them as notes per video.

## Features

- **Copy CC Instantly** — Grab the currently visible closed captions from any YouTube video with one click. Live caption segments are read directly from the player and copied to your clipboard, with smart errors when CC is disabled or no captions are visible.
- **Translate Captions** — Send the currently visible captions to Google Translate in a new tab with one click. The target language is picked from a dropdown in the popup and remembered for next time (default Indonesian); Google detects the source language automatically.
- **Save to Note** — Append captured captions to a note automatically tied to the active video by its ID. Each video gets its own dedicated note, so your research stays organized without manual labeling.
- **Per-Video Note Management** — Notes are keyed by video ID and persist locally in your browser. They survive restarts and require no account or cloud sync — your data stays on your device.
- **Copy Full Note** — Pull the entire saved note for a video to your clipboard in one action, ready to paste into docs, chat, or research tools.
- **Clear Notes** — Remove the saved note for the current video with a single click from the popup, without leaving YouTube.
- **Manage Notes Dashboard** — A dedicated page lists every saved note with thumbnail, auto-fetched video title, text excerpt, last-updated timestamp, and per-note **Re-sync** and **Delete** actions.
- **Edit Notes Inline** — Each note opens in its own editor page where you can edit text, save, copy, re-sync video metadata, delete, or jump back to the video on YouTube.
- **Automatic Video Metadata Sync** — Video titles and thumbnails are fetched from YouTube's public oEmbed API on first open, then cached locally. A manual **Re-sync** action refreshes metadata on demand, tracked by a `syncedAt` timestamp.
- **Broad YouTube URL Support** — Works across `/watch`, `/embed`, and `/shorts` URLs, including privacy-friendly `youtube-nocookie.com` embeds.
- **Cross-Browser Support** — Officially published on the [Chrome Web Store](https://chromewebstore.google.com/detail/cidlldojliaggcdecnlipfdbopomeadi) (Manifest V3) and [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/nukilang/) (Manifest V2), built on the WXT framework.
- **Local-First & Private** — All notes live in `browser.storage.local`. No servers, no accounts, no telemetry. Video metadata is fetched directly from YouTube's public oEmbed endpoint (no API key required). Caption data stays on your device unless you explicitly click **Translate**, which opens Google Translate with the caption text.
- **Clean, Focused Popup UI** — One-click **Copy CC**, **Add to Note**, and **Translate** actions, a read-only note preview with clear empty state, contextual status feedback ("Copied", "Added", loading), inline error messages with auto-dismiss, and quick links to Manage/Edit Notes and GitHub issues.

## Screenshots

<p align="center">
  <img src="docs/assets/screenshots/1-popup-on-video-page-2000.webp" alt="Nukilang popup open on a YouTube video" width="800">
  <br>
  <em>Copy, translate, or save visible captions straight from the popup.</em>
</p>

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/assets/screenshots/2-manage-notes-2000.webp" alt="Manage Notes dashboard">
      <br>
      <em>Browse every saved note with its video thumbnail and title.</em>
    </td>
    <td align="center" width="50%">
      <img src="docs/assets/screenshots/3-note-editor-2000.webp" alt="Note editor">
      <br>
      <em>Edit, copy, or re-sync a note in its own editor page.</em>
    </td>
  </tr>
</table>

## Technical Highlights

- **Stack** — Vue 3 + TypeScript + WXT.
- **Storage** — Notes indexed via a local index for fast listing and ordered retrieval.
- **Backward Compatible** — Auto-migrates legacy plain-string notes to the structured `NoteData` format (with `createdAt`/`updatedAt` timestamps).
- **Content Script** — Lightweight listener that extracts `.ytp-caption-segment` text only when requested, with zero overhead when idle.

## Download

<table align="center">
  <tr>
    <th>Chrome</th>
    <th>Firefox</th>
  </tr>
  <tr>
    <td align="center">
      <a href="https://chromewebstore.google.com/detail/cidlldojliaggcdecnlipfdbopomeadi" target="_blank">
        <img src="/assets/chrome-web-store.png" alt="Chrome Web Store">
      </a>
    </td>
    <td align="center">
      <a href="https://addons.mozilla.org/en-US/firefox/addon/nukilang/" target="_blank">
        <img src="/assets/firefox-add-ons.png" alt="Firefox Add-ons">
      </a>
    </td>
  </tr>
</table>

## Moving from YT CC Copy

Nukilang is a new store listing, so notes saved in YT CC Copy don't move over on their own. To bring them along:

1. **Update YT CC Copy** to **0.3.2** or later (the popup shows a "YT CC Copy is now Nukilang" notice).
2. In YT CC Copy, open **Manage Notes** and click **Export Notes**. This saves a file like `yt-cc-copy-notes-2026-12-12.json`.
3. **Install Nukilang** from the Chrome Web Store or Firefox Add-ons (links above).
4. In Nukilang, open **Manage Notes**, click **Import Notes**, and pick the exported file. You need Nukilang **0.5.0** or later.
5. Once your notes show up in Nukilang, you can uninstall YT CC Copy.

Importing never overwrites anything: new videos are added, and if a video already has a note in Nukilang, the imported text is appended to it. Importing the same file twice is safe. The export file stays on your computer and contains the full text of your notes, so keep it somewhere private.

## Development

1. Clone the repository and install dependencies:

   ```sh
   pnpm install
   ```

2. Start the development server:

   ```sh
   pnpm dev
   ```

   This will open a browser with the extension loaded automatically.

## Chromium Installation (Manual)

1. Build the extension:

   ```sh
   pnpm build
   ```

   This will create a `.output/chrome-mv3` directory with the necessary files.

2. Open Chromium and navigate to `chrome://extensions`.
3. Enable **Developer mode** in the top right corner.
4. Click **Load unpacked** and select the `.output/chrome-mv3` directory.

## Firefox Installation (Manual)

1. Build the extension for Firefox:

   ```sh
   pnpm build:ff
   ```

   This will create a `.output/firefox-mv2` directory with the necessary files.

2. Open Firefox and navigate to `about:debugging`.
3. Click **This Firefox** then **Load Temporary Add-on**.
4. Select the `manifest.json` file from the `.output/firefox-mv2` directory.

## Usage

1. Open a YouTube video and enable CC (closed captions).
2. Click the extension icon in the toolbar.
3. Click **Copy CC** to copy the current visible captions to your clipboard.
4. Click **Save to Note** to append captions to a per-video note.
5. Click **Translate** to open the current captions in Google Translate; use the dropdown next to it to change the target language (saved for next time).
6. Use **Copy Note** to copy the full saved note, or **Clear** to remove it.

## Contributing

Feel free to submit issues or pull requests to improve the extension.

## License

This project is licensed under the MIT License. See the LICENSE file for details.
