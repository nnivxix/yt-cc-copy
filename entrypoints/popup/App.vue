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
    <h2 class="title">
      <img class="title-logo" src="/icon/32.png" alt="" />
      Nukilang <b v-if="isLocal">(Local Mode)</b>
    </h2>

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
    <p v-else class="state-msg">Open a YouTube video to use Nukilang.</p>

    <div class="footer-message">
      <p v-if="errorText" class="error-text">
        {{ errorText }}
      </p>
      <p>
        Report issues or request features on
        <a
          href="https://github.com/nnivxix/yt-cc-copy/issues"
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
