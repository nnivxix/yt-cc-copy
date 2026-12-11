import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { browser, type Browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { findGoogleTranslateTab, isGoogleTranslateUrl } from "../tabs";

describe("isGoogleTranslateUrl", () => {
  it.each([
    "https://translate.google.com/",
    "https://translate.google.com/?sl=auto&tl=id",
    "http://translate.google.com/",
    "https://translate.google.co.id/",
    "https://translate.google.de/",
    "https://TRANSLATE.GOOGLE.COM/",
  ])("returns true for %s", (url) => {
    expect(isGoogleTranslateUrl(url)).toBe(true);
  });

  it.each([
    undefined,
    "",
    "not a url",
    "ftp://translate.google.com/",
    "https://google.com/",
    "https://translate.google.evil-site.com/",
    "https://faketranslate.google.com/",
  ])("returns false for %s", (url) => {
    expect(isGoogleTranslateUrl(url)).toBe(false);
  });
});

function tab(partial: Partial<Browser.tabs.Tab>): Browser.tabs.Tab {
  return {
    index: 0,
    highlighted: false,
    active: false,
    pinned: false,
    incognito: false,
    windowId: 1,
    ...partial,
  } as Browser.tabs.Tab;
}

describe("findGoogleTranslateTab", () => {
  const TRANSLATE = "https://translate.google.com/";

  function mockTabs(tabs: Browser.tabs.Tab[]) {
    vi.spyOn(browser.tabs, "query").mockResolvedValue(tabs as never);
  }

  beforeEach(() => {
    fakeBrowser.reset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns null when no Google Translate tab exists", async () => {
    mockTabs([tab({ id: 1, url: "https://www.youtube.com/" })]);
    expect(await findGoogleTranslateTab(1)).toBeNull();
  });

  it("ignores tabs without an id", async () => {
    mockTabs([tab({ id: undefined, url: TRANSLATE })]);
    expect(await findGoogleTranslateTab(1)).toBeNull();
  });

  it("prefers a tab in the current window over a more recent one elsewhere", async () => {
    mockTabs([
      tab({ id: 1, windowId: 2, url: TRANSLATE, lastAccessed: 999 }),
      tab({ id: 2, windowId: 1, url: TRANSLATE, lastAccessed: 100 }),
    ]);
    expect((await findGoogleTranslateTab(1))?.id).toBe(2);
  });

  it("picks the most recently accessed tab within the current window", async () => {
    mockTabs([
      tab({ id: 1, windowId: 1, url: TRANSLATE, lastAccessed: 100 }),
      tab({ id: 2, windowId: 1, url: TRANSLATE, lastAccessed: 300 }),
      tab({ id: 3, windowId: 1, url: TRANSLATE, lastAccessed: 200 }),
    ]);
    expect((await findGoogleTranslateTab(1))?.id).toBe(2);
  });

  it("falls back to the most recently accessed tab in any window", async () => {
    mockTabs([
      tab({ id: 1, windowId: 2, url: TRANSLATE, lastAccessed: 100 }),
      tab({ id: 2, windowId: 3, url: "https://translate.google.co.id/", lastAccessed: 500 }),
    ]);
    expect((await findGoogleTranslateTab(1))?.id).toBe(2);
  });

  it("falls back to any window when no current window id is given", async () => {
    mockTabs([tab({ id: 7, windowId: 4, url: TRANSLATE })]);
    expect((await findGoogleTranslateTab())?.id).toBe(7);
  });

  it("treats a missing lastAccessed as 0", async () => {
    mockTabs([
      tab({ id: 1, url: TRANSLATE }),
      tab({ id: 2, url: TRANSLATE, lastAccessed: 1 }),
    ]);
    expect((await findGoogleTranslateTab(1))?.id).toBe(2);
  });
});
