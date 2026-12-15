import { describe, expect, it } from "vitest";
import { browserOf, issueLink, type Report } from "@/entrypoints/popup/report";

const report = (structure = "ytd-guide-section-renderer"): Report => ({
  browser: "Chrome 143",
  device: "desktop",
  held: { count: 1, kept: ["home", "searchBox"], page: "home", structure },
  label: "Remove More from YouTube",
  version: "3.6.0",
});

const fields = (link: string) => Object.fromEntries(new URL(link).searchParams);

describe("browserOf", () => {
  it.each([
    [
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
      "Chrome 143",
    ],
    [
      "Mozilla/5.0 (Android 14; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0",
      "Firefox 146",
    ],
    [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0",
      "Edge 143",
    ],
  ])("names %s", (agent, name) => {
    expect(browserOf(agent)).toBe(name);
  });
});

describe("issueLink", () => {
  it("fills in the template", () => {
    const link = issueLink(report());

    expect(
      link.startsWith("https://github.com/roman-16/simple-youtube/issues/new?"),
    ).toBe(true);
    expect(fields(link)).toEqual({
      browser: "Chrome 143",
      page: "Home page, desktop",
      part: "the Home entry and the search box",
      structure: "ytd-guide-section-renderer",
      switch: "Remove More from YouTube",
      template: "youtube-changed.yml",
      title: "Remove More from YouTube stays visible on the home page",
      version: "3.6.0",
    });
  });

  it("cuts a long structure to fit the link", () => {
    const lines = Array.from(
      { length: 400 },
      (_, index) => `  ytd-guide-entry-renderer#entry-${"x".repeat(index % 7)}`,
    );
    const link = issueLink(report(lines.join("\n")));
    const structure = fields(link).structure?.split("\n") ?? [];

    expect(link.length).toBeLessThanOrEqual(6000);
    expect(structure.at(-1)).toBe(
      `… ${400 - (structure.length - 1)} more lines`,
    );
    expect(structure.slice(0, -1)).toEqual(
      lines.slice(0, structure.length - 1),
    );
  });
});
