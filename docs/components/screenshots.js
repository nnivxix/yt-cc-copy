const BASE = "./assets/screenshots";

// Each shot has WebP variants at 1200w and 2000w; the 2000w one
// is also opened full-size on click.
const shots = [
  {
    name: "1-popup-on-video-page",
    alt: "Nukilang popup open on a YouTube video, showing Copy CC, Add to Note, Translate and the saved note preview",
    caption:
      "Copy, translate, or save visible captions straight from the popup.",
    wide: true,
  },
  {
    name: "2-manage-notes",
    alt: "Manage Notes dashboard listing saved notes with thumbnails, titles, excerpts and actions",
    caption: "Browse every saved note with its video thumbnail and title.",
  },
  {
    name: "3-note-editor",
    alt: "Note editor showing the full saved captions for a video with Save, Copy, Re-sync and Delete actions",
    caption: "Edit, copy, or re-sync a note in its own editor page.",
  },
];

const renderShot = (s) => {
  const sizes = s.wide
    ? "(max-width: 1175px) 92vw, 1080px"
    : "(max-width: 900px) 92vw, 540px";

  return `
    <figure class="card shot${s.wide ? " shot-wide" : ""}">
      <a href="${BASE}/${s.name}-2000.webp" target="_blank" rel="noopener">
        <img
          src="${BASE}/${s.name}-1200.webp"
          srcset="${BASE}/${s.name}-1200.webp 1200w, ${BASE}/${s.name}-2000.webp 2000w"
          sizes="${sizes}"
          alt="${s.alt}"
          width="1200"
          height="900"
          loading="lazy"
          decoding="async"
        />
      </a>
      <figcaption>${s.caption}</figcaption>
    </figure>`;
};

class SiteScreenshots extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <section class="section" id="screenshots">
        <div class="container">
          <h2>Screenshots</h2>
          <p class="section-intro">
            A quick look at the popup, the notes dashboard, and the note editor.
          </p>
          <div class="shot-grid">
            ${shots.map(renderShot).join("")}
          </div>
        </div>
      </section>
    `;
  }
}

customElements.define("site-screenshots", SiteScreenshots);
