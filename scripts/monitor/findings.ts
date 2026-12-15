import { featureAt, labelOf } from "../../src/options/features";
import { KEPT } from "../../src/options/schema";
import type { Observation } from "./probe";
import type { Reading, Visit } from "./visits";

export type Finding = { found: string; what: string };

export type Result = { findings: Finding[]; visit: Visit };

const together = (names: string[]) =>
  names.length > 1
    ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`
    : (names[0] ?? "a kept part");

const READINGS: Record<Reading, string> = {
  channels: "Channel names",
  lengths: "Video lengths",
  titles: "Video titles",
};

const readingsOf = (wanted: Reading[], videos: Observation["videos"]) => {
  if (wanted.length === 0) return [];
  if (videos.total === 0) return [{ found: "found none", what: "Videos" }];

  return wanted
    .filter((reading) => videos[reading] === 0)
    .map((reading) => ({
      found: `read for 0 of ${videos.total} videos`,
      what: READINGS[reading],
    }));
};

export const findingsOf = (visit: Visit, seen: Observation): Finding[] => {
  const label = (key: string) =>
    labelOf(featureAt(key).node.label, visit.device);

  return [
    ...seen.missing.map((name) => ({
      found: "missing",
      what: `Kept part: ${KEPT[name].name}`,
    })),
    ...seen.held.map(({ key, kept }) => ({
      found: `held back: it would hide ${together(kept.map((name) => KEPT[name].name))}`,
      what: label(key),
    })),
    ...visit.switches.flatMap((key) => {
      const { found, showing } = seen.switches[key] ?? {
        found: 0,
        showing: 0,
      };
      if (found === 0)
        return [{ found: "found nothing to hide", what: label(key) }];
      if (showing > 0)
        return [
          {
            found: `found ${found}, ${showing} still showing`,
            what: label(key),
          },
        ];

      return [];
    }),
    ...readingsOf(visit.readings, seen.videos),
  ];
};

export const unloaded = (error: unknown): Finding => ({
  found: `couldn't load: ${error instanceof Error ? error.message : String(error)}`,
  what: "Page",
});

const count = (results: Result[]) =>
  results.reduce((sum, { findings }) => sum + findings.length, 0);

const verdict = (results: Result[]) => {
  const total = count(results);
  if (total === 0) return "Everything passes.";

  return `${total} ${total === 1 ? "finding" : "findings"}.`;
};

export const report = (results: Result[]) => {
  const column = Math.max(...results.map(({ visit }) => visit.name.length)) + 2;

  return [
    ...results.flatMap(({ findings, visit }) => {
      const where = `${visit.name.padEnd(column)}${visit.device.padEnd(9)}`;

      return findings.length === 0
        ? [`${where}passes`]
        : findings.map(({ found, what }) => `${where}${what}: ${found}`);
    }),
    "",
    verdict(results),
  ].join("\n");
};

const capitalized = (text: string) =>
  `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

export const summary = (results: Result[]) =>
  count(results) === 0
    ? "Everything passes.\n"
    : [
        "## YouTube changed what Simple YouTube relies on",
        "",
        "| Page | Device | What | Found |",
        "| --- | --- | --- | --- |",
        ...results.flatMap(({ findings, visit }) =>
          findings.map(
            ({ found, what }) =>
              `| ${visit.name} | ${visit.device} | ${what} | ${capitalized(found)} |`,
          ),
        ),
        "",
      ].join("\n");
