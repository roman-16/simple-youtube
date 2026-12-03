import type { DeepPartial } from "../../src/options/merge";
import type { Options } from "../../src/options/storage";
import type { Status } from "../../src/status";

export const OUTPUT = ".output/store";

export type Shot = {
  caption: string;
  menu?: boolean;
  open?: string;
  options: DeepPartial<Options>;
  status: Status;
};

export const SHOTS: Shot[] = [
  {
    caption: "Every part of YouTube, a switch of its own",
    options: {},
    status: {},
  },
  {
    caption: "Hide videos by length, by how much you watched, and more",
    open: "Videos",
    options: { videos: { removeWatched: { enabled: true } } },
    status: {
      "videos.removeShortVideos": { hidden: 7, of: 21 },
      "videos.removeWatched": { hidden: 3 },
    },
  },
  {
    caption: "Block channels and words",
    open: "Blocked",
    options: {
      blocked: {
        channels: ["Clickbait Central", "Daily Drama"],
        words: ["prank", "reaction"],
      },
    },
    status: {
      "blocked.channels": { hidden: 4 },
      "blocked.words": { hidden: 2 },
    },
  },
  {
    caption: "Pause it for 10 minutes or an hour",
    menu: true,
    options: {},
    status: {},
  },
];

export const screenshotFile = (index: number) => `screenshot-${index + 1}.png`;

const TITLE = /^#\s.*$/m;

export const excerpt = (readme: string): string => {
  const start = readme.search(TITLE);
  const end = readme.indexOf("\n## Installation");
  if (start < 0 || end < 0)
    throw new Error("The README lacks its title or its Installation section");

  return readme.slice(start, end).replace(TITLE, "").trim();
};

const HEADING = /^#{2,6}\s+(.*)$/;

const LIST = /^(\s*)-\s+(.*)$/;

export const toAmo = (markdown: string): string =>
  markdown
    .split("\n")
    .map((line) => {
      const heading = HEADING.exec(line);
      if (heading) return `**${heading[1]}**`;

      const item = LIST.exec(line);
      if (item)
        return `${(item[1] ?? "").replace(/ {2}/g, "    ")}- ${item[2]}`;

      return line;
    })
    .join("\n");

const inline = (text: string) =>
  text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)");

export const toPlainText = (markdown: string): string =>
  markdown
    .split("\n")
    .map((line) => {
      const heading = HEADING.exec(line);
      if (heading) return inline(heading[1] ?? "");

      const item = LIST.exec(line);
      if (item) {
        const depth = (item[1] ?? "").length / 2;
        return `${"    ".repeat(depth)}${depth === 0 ? "•" : "◦"} ${inline(item[2] ?? "")}`;
      }

      return inline(line);
    })
    .join("\n");
