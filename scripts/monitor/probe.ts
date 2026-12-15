import { keptIn } from "../../src/entrypoints/content/outline";
import { currentPage } from "../../src/entrypoints/content/page";
import { findParts } from "../../src/entrypoints/content/stylesheet";
import { readVideos } from "../../src/entrypoints/content/videos";
import { KEPT, type Kept } from "../../src/options/schema";
import type { Options } from "../../src/options/types";

export type Look = { kept: Kept[]; options: Options; switches: string[] };

export type Observation = {
  held: { key: string; kept: Kept[] }[];
  missing: Kept[];
  switches: Record<string, { found: number; showing: number }>;
  videos: { channels: number; lengths: number; titles: number; total: number };
};

const showing = (element: Element) => element.getClientRects().length > 0;

const probe = ({ kept, options, switches }: Look): Observation => {
  const parts = findParts(options, currentPage());
  const videos = readVideos();

  return {
    held: [...parts]
      .filter(([, { held }]) => held.length > 0)
      .map(([key, { held }]) => ({ key, kept: keptIn(held) })),
    missing: kept.filter(
      (name) => !document.querySelector(KEPT[name].selector),
    ),
    switches: Object.fromEntries(
      switches.map((key) => {
        const hidden = parts.get(key)?.hidden ?? [];

        return [
          key,
          { found: hidden.length, showing: hidden.filter(showing).length },
        ];
      }),
    ),
    videos: {
      channels: videos.filter((video) => video.channels.length > 0).length,
      lengths: videos.filter((video) => video.length !== null).length,
      titles: videos.filter((video) => video.title).length,
      total: videos.length,
    },
  };
};

Object.assign(globalThis, { syProbe: probe });
