import { describe, expect, it } from "vitest";
import { buildTranslateUrl, getTranslateLanguages } from "../languages";

describe("getTranslateLanguages", () => {
  it("returns unique codes", () => {
    const langs = getTranslateLanguages("en");
    const codes = langs.map((l) => l.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.length).toBeGreaterThan(0);
  });

  it("labels codes using the given locale", () => {
    const langs = getTranslateLanguages("en");
    expect(langs.find((l) => l.code === "id")?.label).toBe("Indonesian");
    expect(langs.find((l) => l.code === "ja")?.label).toBe("Japanese");
  });

  it("sorts by label in the given locale", () => {
    const langs = getTranslateLanguages("en");
    const labels = langs.map((l) => l.label);
    const sorted = [...labels].sort((a, b) => a.localeCompare(b, "en"));
    expect(labels).toEqual(sorted);
  });

  it("adds extra codes without duplicating existing ones", () => {
    const base = getTranslateLanguages("en");
    const langs = getTranslateLanguages("en", ["haw", "id", "haw"]);
    const codes = langs.map((l) => l.code);
    expect(codes).toContain("haw");
    expect(codes.filter((c) => c === "id")).toHaveLength(1);
    expect(codes.filter((c) => c === "haw")).toHaveLength(1);
    expect(langs).toHaveLength(base.length + 1);
  });

  it("falls back to raw codes when the locale is invalid", () => {
    expect(() => getTranslateLanguages("!!invalid!!")).not.toThrow();
    const langs = getTranslateLanguages("!!invalid!!");
    expect(langs.find((l) => l.code === "id")?.label).toBe("id");
  });
});

describe("buildTranslateUrl", () => {
  it("builds a Google Translate URL with the expected params", () => {
    const url = new URL(buildTranslateUrl("hello world", "id"));
    expect(url.origin).toBe("https://translate.google.com");
    expect(url.pathname).toBe("/");
    expect(url.searchParams.get("sl")).toBe("auto");
    expect(url.searchParams.get("tl")).toBe("id");
    expect(url.searchParams.get("op")).toBe("translate");
    expect(url.searchParams.get("text")).toBe("hello world");
  });

  it("encodes special characters in the text", () => {
    const text = "a&b=c?d #e/f";
    const raw = buildTranslateUrl(text, "en");
    expect(raw).not.toContain("a&b=c");
    expect(new URL(raw).searchParams.get("text")).toBe(text);
  });

  it("truncates text to 5000 characters", () => {
    const url = new URL(buildTranslateUrl("x".repeat(6000), "en"));
    expect(url.searchParams.get("text")).toHaveLength(5000);
  });
});
