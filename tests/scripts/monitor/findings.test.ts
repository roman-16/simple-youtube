import { describe, expect, it } from "vitest";
import {
  findingsOf,
  type Result,
  report,
  summary,
  unloaded,
} from "../../../scripts/monitor/findings";
import type { Observation } from "../../../scripts/monitor/probe";
import { VISITS, type Visit } from "../../../scripts/monitor/visits";
import { featureAt, reaches } from "../../../src/options/features";

const visit = (patch: Partial<Visit> = {}): Visit => ({
  device: "desktop",
  kept: ["player"],
  name: "Watch page",
  readings: ["channels", "lengths", "titles"],
  switches: ["watchPage.removeComments"],
  url: "https://www.youtube.com/watch?v=abc",
  ...patch,
});

const seen = (patch: Partial<Observation> = {}): Observation => ({
  held: [],
  missing: [],
  switches: { "watchPage.removeComments": { found: 1, showing: 0 } },
  videos: { channels: 20, lengths: 18, titles: 20, total: 20 },
  ...patch,
});

describe("findingsOf", () => {
  it("finds nothing on a page that looks as expected", () => {
    expect(findingsOf(visit(), seen())).toEqual([]);
  });

  it("names a kept part that is missing", () => {
    expect(findingsOf(visit(), seen({ missing: ["player"] }))).toEqual([
      { found: "missing", what: "Kept part: the player" },
    ]);
  });

  it("names what a held-back switch would have hidden", () => {
    expect(
      findingsOf(
        visit(),
        seen({
          held: [
            {
              key: "sidebarAndHeader.removeMoreFromYouTube",
              kept: ["home"],
            },
            {
              key: "sidebarAndHeader.removeVoiceSearch",
              kept: ["logo", "pageArea", "searchBox"],
            },
          ],
        }),
      ),
    ).toEqual([
      {
        found: "held back: it would hide the Home entry",
        what: "Remove More from YouTube",
      },
      {
        found:
          "held back: it would hide the logo, the page area and the search box",
        what: "Remove voice search",
      },
    ]);
  });

  it("names a switch that finds nothing, or leaves it showing", () => {
    expect(
      findingsOf(
        visit({
          switches: ["watchPage.removeComments", "videos.removeViewCounts"],
        }),
        seen({
          switches: {
            "videos.removeViewCounts": { found: 3, showing: 1 },
            "watchPage.removeComments": { found: 0, showing: 0 },
          },
        }),
      ),
    ).toEqual([
      { found: "found nothing to hide", what: "Remove comments" },
      { found: "found 3, 1 still showing", what: "Remove view counts" },
    ]);
  });

  it("calls a switch what the phone's popup calls it", () => {
    expect(
      findingsOf(
        visit({ device: "phone", switches: ["shorts.removeFromSidebar"] }),
        seen({ switches: {} }),
      ),
    ).toEqual([
      { found: "found nothing to hide", what: "Remove from the bottom bar" },
    ]);
  });

  it("names what it could not read from the videos", () => {
    expect(
      findingsOf(
        visit(),
        seen({ videos: { channels: 20, lengths: 0, titles: 0, total: 20 } }),
      ),
    ).toEqual([
      { found: "read for 0 of 20 videos", what: "Video lengths" },
      { found: "read for 0 of 20 videos", what: "Video titles" },
    ]);
  });

  it("says so when it finds no videos at all", () => {
    expect(
      findingsOf(
        visit(),
        seen({ videos: { channels: 0, lengths: 0, titles: 0, total: 0 } }),
      ),
    ).toEqual([{ found: "found none", what: "Videos" }]);
  });

  it("expects no videos where it reads none", () => {
    expect(
      findingsOf(
        visit({ readings: [] }),
        seen({ videos: { channels: 0, lengths: 0, titles: 0, total: 0 } }),
      ),
    ).toEqual([]);
  });
});

describe("unloaded", () => {
  it("says why the page could not be checked", () => {
    expect(
      unloaded(new Error("YouTube showed its cookie consent page")),
    ).toEqual({
      found: "couldn't load: YouTube showed its cookie consent page",
      what: "Page",
    });
  });
});

describe("report", () => {
  const results: Result[] = [
    { findings: [], visit: visit({ name: "Home" }) },
    {
      findings: [{ found: "read for 0 of 20 videos", what: "Video lengths" }],
      visit: visit({ name: "Search" }),
    },
  ];

  it("lists every page and what it found", () => {
    expect(report(results)).toBe(
      [
        "Home        desktop  passes",
        "Search      desktop  Video lengths: read for 0 of 20 videos",
        "",
        "1 finding.",
      ].join("\n"),
    );
  });

  it("says when everything passes", () => {
    expect(report(results.slice(0, 1))).toBe(
      ["Home        desktop  passes", "", "Everything passes."].join("\n"),
    );
  });

  it("writes the findings as a table for the run's page", () => {
    expect(summary(results)).toBe(
      [
        "## YouTube changed what Simple YouTube relies on",
        "",
        "| Page | Device | What | Found |",
        "| --- | --- | --- | --- |",
        "| Search | desktop | Video lengths | Read for 0 of 20 videos |",
        "",
      ].join("\n"),
    );
    expect(summary(results.slice(0, 1))).toBe("Everything passes.\n");
  });
});

describe("VISITS", () => {
  it.each(
    VISITS.flatMap(({ device, name, switches }) =>
      switches.map((key) => [`${name} on the ${device}`, key, device] as const),
    ),
  )("%s expects %s, a switch that acts there", (_page, key, device) => {
    expect(reaches(featureAt(key).node, device)).toBe(true);
  });
});
