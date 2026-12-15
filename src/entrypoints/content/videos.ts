import { actsOn, featureAt, isOn } from "@/options/features";
import { FILTERED, type Page } from "@/options/schema";
import type { Options } from "@/options/storage";
import type { Count } from "@/status";
import { heldOf, holdsKept } from "./outline";
import { HIDDEN } from "./stylesheet";

export type Video = {
  channels: string[];
  container: Element;
  length: number | null;
  title: string;
  watched: number | null;
};

type Filter = {
  applies: (options: Options, page: Page) => boolean;
  hides: (video: Video, options: Options) => boolean;
  key: string;
  measured?: (video: Video) => boolean;
};

const VIDEO = [
  "ytd-rich-item-renderer",
  "ytm-rich-item-renderer",
  "yt-lockup-view-model",
  "ytd-compact-video-renderer",
  "ytd-grid-video-renderer",
  "ytd-video-renderer",
  "ytm-compact-video-renderer",
  "ytm-video-with-context-renderer",
].join(", ");

const LENGTH = [
  "yt-thumbnail-bottom-overlay-view-model .ytBadgeShapeText",
  "ytd-thumbnail-overlay-time-status-renderer #text",
  'ytm-thumbnail-overlay-time-status-renderer[data-style="DEFAULT"] .ytBadgeShapeText',
].join(", ");

const PROGRESS = [
  ".ytThumbnailOverlayProgressBarHostWatchedProgressBarSegment",
  ".ytwThumbnailOverlayResumePlaybackRendererThumbnailOverlayResumePlaybackProgress",
].join(", ");

const TITLE = [
  ".ytLockupMetadataViewModelTitle",
  "#video-title",
  ".media-item-headline",
].join(", ");

const CHANNEL_ROW = ".ytContentMetadataViewModelMetadataRow";

const CHANNEL_TEXT =
  ".ytContentMetadataViewModelMetadataText:not([aria-label])";

const CHANNEL = [
  "ytd-channel-name #text",
  "ytm-badge-and-byline-renderer > .ytmBadgeAndBylineRendererItemByline:first-child",
].join(", ");

const DURATION = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/;

const text = (element: Element | null | undefined) =>
  (element?.textContent ?? "").replace(/\s+/g, " ").trim();

const toSeconds = (badge: string): number | null => {
  const match = DURATION.exec(badge);
  if (!match) return null;

  const [, hours = "0", minutes = "0", seconds = "0"] = match;

  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
};

const progress = (item: Element): number | null => {
  const bar = item.querySelector<HTMLElement>(PROGRESS);
  if (!bar) return null;

  const width = Number.parseFloat(bar.style.width);

  return Number.isNaN(width) ? null : width;
};

const withoutConnector = (name: string) => name.split(" ").slice(1).join(" ");

const channels = (item: Element): string[] => {
  const [first, ...more] = [
    ...(item.querySelector(CHANNEL_ROW)?.querySelectorAll(CHANNEL_TEXT) ?? []),
  ].map(text);

  return [
    ...(first ? [first] : []),
    ...more.flatMap((name) => [name, withoutConnector(name)]),
    ...[...item.querySelectorAll(CHANNEL)].map(text),
  ].filter(Boolean);
};

export const readVideos = (): Video[] =>
  [...document.querySelectorAll(VIDEO)]
    .filter((item) => !item.parentElement?.closest(VIDEO))
    .map((item) => ({
      channels: channels(item),
      container: item,
      length: toSeconds(text(item.querySelector(LENGTH))),
      title: text(item.querySelector(TITLE)),
      watched: progress(item),
    }));

const normalize = (value: string) =>
  value.replace(/\s+/g, " ").trim().toLocaleLowerCase();

const literal = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const wordPattern = (word: string) =>
  new RegExp(
    `(?<![\\p{L}\\p{N}])${normalize(word).split(" ").map(literal).join("\\s+")}(?![\\p{L}\\p{N}])`,
    "iu",
  );

const recommended = (key: string) => {
  const feature = featureAt(key);

  return (options: Options, page: Page) =>
    isOn(options, feature.path) && actsOn(options, feature, FILTERED, page);
};

const blocked = (key: "channels" | "words") => (options: Options, page: Page) =>
  isOn(options, ["blocked"]) &&
  page !== "channel" &&
  options.blocked[key].length > 0;

const limit = (options: Options) => {
  const { hours, minutes, seconds } =
    options.videos.removeShortVideos.maxLength;

  return hours * 3600 + minutes * 60 + seconds;
};

const filters: Filter[] = [
  {
    applies: recommended("videos.removeShortVideos"),
    hides: (video, options) =>
      video.length !== null && video.length <= limit(options),
    key: "videos.removeShortVideos",
    measured: (video) => video.length !== null,
  },
  {
    applies: recommended("videos.removeWatched"),
    hides: (video, options) =>
      video.watched !== null &&
      video.watched >= options.videos.removeWatched.threshold,
    key: "videos.removeWatched",
  },
  {
    applies: blocked("channels"),
    hides: (video, options) => {
      const names = new Set(video.channels.map(normalize));

      return options.blocked.channels.some((name) =>
        names.has(normalize(name)),
      );
    },
    key: "blocked.channels",
  },
  {
    applies: blocked("words"),
    hides: (video, options) =>
      options.blocked.words.some((word) => wordPattern(word).test(video.title)),
    key: "blocked.words",
  },
];

const judge = (options: Options, page: Page) => {
  const videos = readVideos();
  const active = filters.filter((filter) => filter.applies(options, page));
  const hidden = new Set<Element>();
  const counts: Record<string, Count> = {};

  for (const filter of active) {
    const caught = videos.filter((video) => filter.hides(video, options));
    for (const video of caught) hidden.add(video.container);

    if (caught.length === 0) continue;

    const held = caught.map((video) => video.container).filter(holdsKept);

    counts[filter.key] = {
      hidden: caught.length - held.length,
      ...(held.length > 0 && { held: heldOf(held, page) }),
      ...(filter.measured && { of: videos.filter(filter.measured).length }),
    };
  }

  return { counts, hidden };
};

export const filtersVideos = (options: Options, page: Page) =>
  filters.some((filter) => filter.applies(options, page));

export const measureVideos = (options: Options, page: Page) =>
  judge(options, page).counts;

export const hideVideos = (options: Options, page: Page) => {
  const { hidden } = judge(options, page);

  for (const element of document.querySelectorAll(`.${HIDDEN}`))
    if (!hidden.has(element)) element.classList.remove(HIDDEN);

  for (const element of hidden) element.classList.add(HIDDEN);
};
