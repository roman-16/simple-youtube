import { browser } from "#imports";
import type { Device } from "@/options/features";
import { KEPT, type Page } from "@/options/schema";
import type { Held } from "@/status";

const NEW_ISSUE = "https://github.com/roman-16/simple-youtube/issues/new";

const LIMIT = 6000;

const PAGES: Record<Page, string> = {
  channel: "Channel page",
  home: "Home page",
  other: "Another page",
  search: "Search results",
  subscriptions: "Subscriptions feed",
  watch: "Watch page",
};

const PLACES: Record<Page, string> = {
  channel: "on a channel page",
  home: "on the home page",
  other: "on YouTube",
  search: "in search results",
  subscriptions: "in the Subscriptions feed",
  watch: "on a watch page",
};

const BROWSERS: [string, RegExp][] = [
  ["Firefox", /Firefox\/(\d+)/],
  ["Edge", /Edg\/(\d+)/],
  ["Chrome", /Chrome\/(\d+)/],
];

export type Report = {
  browser: string;
  device: Device;
  held: Held;
  label: string;
  version: string;
};

export const browserOf = (agent: string) => {
  for (const [name, pattern] of BROWSERS) {
    const [, version] = pattern.exec(agent) ?? [];
    if (version) return `${name} ${version}`;
  }

  return agent;
};

export const reportOf = (
  held: Held,
  label: string,
  device: Device,
): Report => ({
  browser: browserOf(navigator.userAgent),
  device,
  held,
  label,
  version: browser.runtime.getManifest().version,
});

const together = (names: string[]) =>
  names.length > 1
    ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`
    : (names[0] ?? "");

const linkTo = (report: Report, structure: string) =>
  `${NEW_ISSUE}?${new URLSearchParams({
    template: "youtube-changed.yml",
    title: `${report.label} stays visible ${PLACES[report.held.page]}`,
    switch: report.label,
    page: `${PAGES[report.held.page]}, ${report.device}`,
    part: together(report.held.kept.map((kept) => KEPT[kept].name)),
    version: report.version,
    browser: report.browser,
    structure,
  })}`;

const shortened = (lines: string[], kept: number) => {
  const cut = lines.length - kept;

  return [
    ...lines.slice(0, kept),
    ...(cut > 0 ? [`… ${cut} more ${cut === 1 ? "line" : "lines"}`] : []),
  ].join("\n");
};

export const issueLink = (report: Report) => {
  const lines = report.held.structure.split("\n");
  const fits = (kept: number) =>
    linkTo(report, shortened(lines, kept)).length <= LIMIT;

  let low = 0;
  let high = lines.length;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (fits(middle)) low = middle;
    else high = middle - 1;
  }

  return linkTo(report, shortened(lines, low));
};
