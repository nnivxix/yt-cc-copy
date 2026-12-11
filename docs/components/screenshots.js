const BASE = "./assets/screenshots";

// Each shot has WebP variants at 1200w and 2000w; the 2000w one
// is shown in the lightbox (and opened directly if JS is unavailable).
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

const renderShot = (s, i) => {
  const sizes = s.wide
    ? "(max-width: 1175px) 92vw, 1080px"
    : "(max-width: 900px) 92vw, 540px";

  return `
    <figure class="card shot${s.wide ? " shot-wide" : ""}">
      <a
        href="${BASE}/${s.name}-2000.webp"
        target="_blank"
        rel="noopener"
        data-shot="${i}"
        aria-label="View larger: ${s.caption}"
      >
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
        <dialog class="lightbox" aria-label="Screenshot preview">
          <button type="button" class="lightbox-close" aria-label="Close preview">&times;</button>
          <figure class="lightbox-figure">
            <img class="lightbox-img" alt="" width="2000" height="1500" />
            <figcaption class="lightbox-caption"></figcaption>
          </figure>
        </dialog>
      </section>
    `;

    const dialog = this.querySelector(".lightbox");
    if (typeof dialog.showModal !== "function") return; // fall back to plain links

    const img = dialog.querySelector(".lightbox-img");
    const caption = dialog.querySelector(".lightbox-caption");
    let trigger = null;

    this.querySelectorAll("[data-shot]").forEach((link) => {
      link.addEventListener("click", (event) => {
        // Let modified clicks (new tab/window) behave like normal links.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();

        const shot = shots[Number(link.dataset.shot)];
        img.src = `${BASE}/${shot.name}-2000.webp`;
        img.alt = shot.alt;
        caption.textContent = shot.caption;
        trigger = link;

        document.documentElement.classList.add("lightbox-open");
        dialog.showModal();
      });
    });

    dialog
      .querySelector(".lightbox-close")
      .addEventListener("click", () => dialog.close());

    // Clicking the backdrop (outside the figure) closes the dialog.
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });

    dialog.addEventListener("close", () => {
      document.documentElement.classList.remove("lightbox-open");
      trigger?.focus();
    });
  }
}

customElements.define("site-screenshots", SiteScreenshots);
