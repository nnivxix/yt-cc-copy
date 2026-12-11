/**
 * Release history. Add new releases to the top of this list.
 * Each group (added / changed / fixed) is optional.
 */
const RELEASES = [
  {
    version: "0.5.0",
    date: "2026-12-11",
    added: [
      "Import Notes button on the Manage Notes page that restores notes exported from YT CC Copy or Nukilang. Existing notes are never overwritten; new text is appended.",
    ],
  },
  {
    version: "0.4.0",
    date: "2026-12-11",
    added: [
      "A website link (nukilang.hanasalabs.id) in the browser's extension details.",
    ],
    changed: [
      "YT CC Copy is now Nukilang, with a new name, logo, and teal color theme.",
      "The landing page moved to nukilang.hanasalabs.id.",
      "Nukilang is published as a new listing on Chrome and Firefox, so notes saved in YT CC Copy do not carry over automatically.",
    ],
  },
  {
    version: "0.3.2",
    date: "2026-12-11",
    added: [
      "Export Notes button on the Manage Notes page that saves all your notes as a JSON file you can import in Nukilang.",
      "A notice in the popup that YT CC Copy is now Nukilang, with a link to the new store listing.",
    ],
    changed: [
      "This is the final release of YT CC Copy. Future updates ship as Nukilang.",
    ],
  },
  {
    version: "0.3.1",
    date: "2026-12-11",
    fixed: [
      "The popup now works on YouTube Shorts pages.",
      "The translate language list no longer breaks when the browser reports an invalid locale.",
    ],
  },
  {
    version: "0.3.0",
    date: "2026-11-28",
    added: [
      "Translate button that opens the visible captions in Google Translate.",
      "Target language picker in the popup, remembered for next time (Indonesian by default).",
      "Reuses an existing Google Translate tab instead of opening a new one each time.",
    ],
    changed: ["Popup actions are arranged in a grid."],
  },
  {
    version: "0.2.0",
    date: "2026-08-18",
    added: [
      "Support for youtube-nocookie.com embeds.",
      "Re-sync button to refresh a note's video title and thumbnail.",
      "Edit Notes button in the popup.",
    ],
    changed: ["Notes are sorted by last updated."],
    fixed: ["Back navigation from the note editor."],
  },
  {
    version: "0.1.2",
    date: "2026-07-01",
    added: ["Notes show the video title and thumbnail."],
    changed: ["More reliable note loading and error handling."],
  },
  {
    version: "0.1.0",
    date: "2026-06-26",
    added: [
      "Manage Notes dashboard to view, edit, and delete all saved notes.",
    ],
    changed: ["The popup is disabled outside YouTube pages."],
  },
  {
    version: "0.0.3",
    date: "2026-06-08",
    added: ["Link to report issues from the popup."],
    changed: ["Clearer copy feedback and error messages."],
  },
  {
    version: "0.0.2",
    date: "2026-06-03",
    added: [
      "First release: Copy CC, Save to Note, Copy Note, and Clear note.",
    ],
  },
];

const GROUPS = [
  ["added", "Added"],
  ["changed", "Changed"],
  ["fixed", "Fixed"],
];

function formatDate(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function renderRelease(release) {
  const groups = GROUPS.filter(([key]) => release[key]?.length)
    .map(
      ([key, label]) => `
        <div class="release-group">
          <h4 class="release-tag release-tag-${key}">${label}</h4>
          <ul>
            ${release[key].map((item) => `<li>${item}</li>`).join("")}
          </ul>
        </div>`,
    )
    .join("");

  return `
    <article class="card release" id="v${release.version}">
      <header class="release-header">
        <h3><a href="#v${release.version}">v${release.version}</a></h3>
        <time datetime="${release.date}">${formatDate(release.date)}</time>
      </header>
      ${groups}
    </article>`;
}

class SiteChangelog extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <section class="section" id="releases">
        <div class="container release-list">
          ${RELEASES.map(renderRelease).join("")}
        </div>
      </section>
    `;

    // Content is rendered after load, so jump to the requested release manually.
    // IDs contain dots (v0.3.1), so use getElementById rather than querySelector.
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView();
  }
}

customElements.define("site-changelog", SiteChangelog);
