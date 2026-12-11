<script lang="ts" setup>
import { ref, computed, onMounted } from "vue";
import { browser } from "wxt/browser";
import { isYouTubeVideoPage, videoKey } from "../../utils/youtube-url";
import { getNote } from "../../utils/storage";
import { useCc } from "./composables/useCc";
import { useNote } from "./composables/useNote";
import { useTranslate } from "./composables/useTranslate";
import { Mode } from "./schema";

const url = browser.runtime.getURL("/index.html");
const storeUrl = import.meta.env.FIREFOX
  ? "https://addons.mozilla.org/en-US/firefox/addon/nukilang/"
  : "https://chromewebstore.google.com/detail/nukilang/cidlldojliaggcdecnlipfdbopomeadi";
const isOnVideoPage = ref(false);
const hasNote = ref(false);
const noteUrl = ref("");

const MODE: Mode = import.meta.env.WXT_MODE;

const isLocal = computed(() => MODE == "LOCAL");

const {
  status,
  errorMessage: ccErrorMessage,
  ccCopied,
  copyCC,
  getCC,
} = useCc();
const {
  errorMessage: noteErrorMessage,
  noteText,
  noteStatus,
  noteCopied,
  saveToNote,
  copyNote,
  clearNote,
  loadNote,
} = useNote();
const {
  target: translateTarget,
  languages: translateLanguages,
  translating,
  errorMessage: translateErrorMessage,
  setTarget: setTranslateTarget,
  translate,
} = useTranslate(getCC);

const errorText = computed(
  () =>
    ccErrorMessage.value ||
    noteErrorMessage.value ||
    translateErrorMessage.value,
);

function onTranslateTargetChange(event: Event) {
  const select = event.target as HTMLSelectElement;
  setTranslateTarget(select.value);
}

onMounted(async () => {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  isOnVideoPage.value = !!(tab?.url && isYouTubeVideoPage(tab.url));
  if (isOnVideoPage.value && tab?.url) {
    const key = videoKey(tab.url);
    noteUrl.value = browser.runtime.getURL(
      `/note.html?id=${encodeURIComponent(key)}`,
    );
    const existing = await getNote(key);
    hasNote.value = !!existing;
    loadNote();
  }
});
</script>

<template>
  <div class="container">
    <h2 class="title">YT CC Copy <b v-if="isLocal">(Local Mode)</b></h2>

    <div class="rebrand-notice">
      <p>
        <strong>YT CC Copy is now Nukilang.</strong>
        This version will not get new updates.
      </p>
      <a :href="storeUrl" target="_blank" rel="noopener noreferrer">
        Get Nukilang →
      </a>
      <p class="rebrand-hint">
        Notes do not move over automatically.
        <a :href="url" target="_blank" rel="noopener noreferrer">Export your notes</a>
        from Manage Notes, then import them in Nukilang.
      </p>
    </div>

    <template v-if="isOnVideoPage">
      <div class="action-grid">
        <button class="btn btn-primary" :disabled="status === 'loading'" @click="copyCC">
          {{ status === "loading" ? "…" : ccCopied ? "Copied" : "Copy CC" }}
        </button>
        <button class="btn btn-secondary" :disabled="status === 'loading'" @click="saveToNote">
          {{ noteStatus === "success" ? "Added" : "Add to Note" }}
        </button>
        <button
          class="btn btn-secondary"
          :disabled="status === 'loading' || translating"
          @click="translate"
        >
          {{ translating ? "Opening..." : "Translate" }}
        </button>
        <select
          class="select-lang"
          :value="translateTarget"
          :disabled="translating"
          aria-label="Translate to"
          @change="onTranslateTargetChange"
        >
          <option
            v-for="lang in translateLanguages"
            :key="lang.code"
            :value="lang.code"
          >
            {{ lang.label }}
          </option>
        </select>
      </div>

      <div class="note-section">
        <div class="note-header">
          <span class="note-label">Note</span>
          <button v-if="noteText" class="btn-ghost" @click="clearNote">Clear</button>
        </div>

        <textarea
          class="note-area"
          v-model="noteText"
          readonly
          placeholder="Nothing saved yet for this video."
        />

        <div class="note-footer">
          <button class="btn btn-primary" :disabled="!noteText" @click="copyNote">
            {{ noteCopied ? "Copied" : "Copy Note" }}
          </button>
        </div>
      </div>
    </template>
    <p v-else class="state-msg">Open a YouTube video to use YT CC Copy.</p>

    <div class="footer-message">
      <p v-if="errorText" class="error-text">
        {{ errorText }}
      </p>
      <p>
        Report issues or request features on
        <a
          href="https://github.com/nnivxix/nukilang/issues"
          target="_blank"
          rel="noopener noreferrer"
          >GitHub.</a
        >
      </p>
      <p>
        <a :href="url" target="_blank" rel="noopener noreferrer">Manage Notes</a>
      </p>
      <p v-if="hasNote">
        <a :href="noteUrl" target="_blank" rel="noopener noreferrer">
          Edit Notes
        </a>
      </p>
    </div>
  </div>
</template>

<style scoped>
.rebrand-notice {
  margin: 10px 0 12px;
  padding: 10px 12px;
  border: 1px solid #1b998b;
  border-radius: 8px;
  font-size: 0.85em;
  line-height: 1.45;
  text-align: center;
}

.rebrand-notice p {
  margin: 0 0 6px;
}

.rebrand-notice a {
  display: inline-block;
  margin-bottom: 6px;
  font-weight: 600;
  color: #1b998b;
}

.rebrand-hint {
  margin: 0;
  opacity: 0.8;
  font-size: 0.9em;
}

.rebrand-hint a {
  display: inline;
  margin: 0;
}
</style>
