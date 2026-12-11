import { beforeEach, describe, expect, it } from "vitest";
import { browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { getSettings, saveSettings } from "../settings";

const SETTINGS_KEY = "_yt_cc_settings";

describe("settings", () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it("returns defaults when nothing is stored", async () => {
    expect(await getSettings()).toEqual({ translateTarget: "id" });
  });

  it("merges stored values over defaults", async () => {
    await browser.storage.local.set({ [SETTINGS_KEY]: { translateTarget: "ja" } });
    expect(await getSettings()).toEqual({ translateTarget: "ja" });
  });

  it("keeps defaults for keys missing from storage", async () => {
    await browser.storage.local.set({ [SETTINGS_KEY]: {} });
    expect(await getSettings()).toEqual({ translateTarget: "id" });
  });

  it("persists a partial update under the settings key", async () => {
    await saveSettings({ translateTarget: "fr" });
    const raw = await browser.storage.local.get(SETTINGS_KEY);
    expect(raw[SETTINGS_KEY]).toEqual({ translateTarget: "fr" });
    expect(await getSettings()).toEqual({ translateTarget: "fr" });
  });

  it("preserves existing stored keys when saving a patch", async () => {
    await browser.storage.local.set({
      [SETTINGS_KEY]: { translateTarget: "ja", futureOption: true },
    });
    await saveSettings({ translateTarget: "ko" });
    const raw = await browser.storage.local.get(SETTINGS_KEY);
    expect(raw[SETTINGS_KEY]).toEqual({ translateTarget: "ko", futureOption: true });
  });
});
