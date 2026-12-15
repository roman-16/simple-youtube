import { describe, expect, it } from "vitest";
import {
  filtersVideos,
  hideVideos,
  measureVideos,
} from "@/entrypoints/content/videos";
import { defaults } from "@/options/defaults";
import { type DeepPartial, deepMerge } from "@/options/merge";
import type { Page } from "@/options/schema";
import type { Options } from "@/options/storage";
import { load, targeted } from "../../page";

const options = (patch: DeepPartial<Options> = {}) =>
  deepMerge(defaults, patch);

const only = (patch: DeepPartial<Options>) =>
  options(
    deepMerge(
      {
        videos: {
          removeShortVideos: { enabled: false },
          removeWatched: { enabled: false },
        },
      } as DeepPartial<Options>,
      patch,
    ),
  );

const maxLength = (minutes: number, seconds = 0) =>
  options({
    videos: { removeShortVideos: { maxLength: { minutes, seconds } } },
  });

const BADGE =
  "yt-thumbnail-bottom-overlay-view-model .ytBadgeShapeText, ytd-thumbnail-overlay-time-status-renderer #text, ytm-thumbnail-overlay-time-status-renderer .ytBadgeShapeText";

const lengths = () =>
  [...document.querySelectorAll(".sy-hide-video")]
    .map((element) => element.querySelector(BADGE)?.textContent?.trim())
    .filter(Boolean);

const titles = () =>
  [...document.querySelectorAll(".sy-hide-video")].map((element) =>
    element
      .querySelector(
        ".ytLockupMetadataViewModelTitle, #video-title, .media-item-headline",
      )
      ?.textContent?.trim(),
  );

const run = (name: string, page: Page, given: Options) => {
  load(name, { path: page });
  hideVideos(given, page);

  return measureVideos(given, page);
};

describe("videos up to a length", () => {
  it("hides the videos on the home feed up to the maximum length", () => {
    expect(run("home-feed", "home", options())).toEqual({
      "videos.removeShortVideos": { hidden: 1, of: 4 },
    });
    expect(lengths()).toEqual(["0:28"]);
  });

  it("follows a longer maximum length", () => {
    run("home-feed", "home", maxLength(20));

    expect(lengths()).toEqual(["18:36", "0:28", "1:03"]);
  });

  it("follows a shorter maximum length", () => {
    run("home-feed", "home", maxLength(0, 10));

    expect(lengths()).toEqual([]);
  });

  it("hides the grid cell so the row closes up", () => {
    run("home-feed", "home", options());

    expect(
      document.querySelector(".sy-hide-video")?.tagName.toLowerCase(),
    ).toBe("ytd-rich-item-renderer");
    expect(targeted()).toEqual([
      'ytd-rich-item-renderer "0:28 Stealth Grey | Tesl"',
    ]);
  });

  it("hides a recommendation without a grid cell around it", () => {
    run("watch-sidebar", "watch", maxLength(10));

    expect(
      document.querySelector(".sy-hide-video")?.tagName.toLowerCase(),
    ).toBe("yt-lockup-view-model");
  });

  it("reads the lengths on a phone", () => {
    run("phone-watch", "watch", maxLength(30));

    expect(lengths()).toEqual(["16:17", "28:50", "7:16", "7:05", "27:19"]);
  });

  it("reveals the videos once it is turned off", () => {
    run("home-feed", "home", options());

    expect(
      run(
        "home-feed",
        "home",
        options({ videos: { removeShortVideos: { enabled: false } } }),
      ),
    ).toEqual({});
    expect(lengths()).toEqual([]);
  });

  it("counts a video that holds the player apart", () => {
    load("home-feed", { path: "home" });
    hideVideos(options(), "home");
    document.querySelector(".sy-hide-video")?.append(
      Object.assign(document.createElement("div"), {
        id: "player-container-id",
      }),
    );

    expect(measureVideos(options(), "home")).toEqual({
      "videos.removeShortVideos": {
        held: expect.objectContaining({
          count: 1,
          kept: ["player"],
          page: "home",
        }),
        hidden: 0,
        of: 4,
      },
    });
  });

  it("settles on the same result when it runs again", () => {
    load("home-feed", { path: "home" });

    hideVideos(options(), "home");
    hideVideos(options(), "home");

    expect(lengths()).toEqual(["0:28"]);
  });

  describe("durations", () => {
    const badge = (text: string) => {
      document.body.innerHTML = `
        <ytd-rich-item-renderer>
          <yt-thumbnail-bottom-overlay-view-model>
            <div class="ytBadgeShapeText">${text}</div>
          </yt-thumbnail-bottom-overlay-view-model>
        </ytd-rich-item-renderer>`;

      return measureVideos(options(), "home")["videos.removeShortVideos"];
    };

    it.each([
      ["0:59", 1],
      ["1:00", 1],
    ])("hides %s", (text, hidden) => {
      expect(badge(text)).toEqual({ hidden, of: 1 });
    });

    it.each(["1:01", "1:02:03", "100:00:00", "LIVE", "Mix", "New", "", "12"])(
      "keeps %s",
      (text) => {
        expect(badge(text)).toBeUndefined();
      },
    );
  });
});

describe("watched videos", () => {
  const watched = (threshold: number) =>
    only({ videos: { removeWatched: { enabled: true, threshold } } });

  it("hides the videos watched at least to the threshold", () => {
    expect(run("videos", "home", watched(90))).toEqual({
      "videos.removeWatched": { hidden: 1 },
    });
  });

  it("follows a lower threshold", () => {
    expect(run("videos", "home", watched(50))).toEqual({
      "videos.removeWatched": { hidden: 2 },
    });
  });

  it("keeps the videos without a progress bar", () => {
    run("videos", "home", watched(1));

    expect(document.querySelectorAll(".sy-hide-video")).toHaveLength(2);
  });

  it("reads the progress bar on a phone", () => {
    expect(run("phone-watch", "watch", watched(90))).toEqual({
      "videos.removeWatched": { hidden: 4 },
    });
  });
});

describe("where the video filters act", () => {
  it.each<[Page, boolean]>([
    ["home", true],
    ["watch", true],
    ["subscriptions", false],
    ["search", false],
    ["channel", false],
    ["other", false],
  ])("on %s: %s", (page, acts) => {
    expect(filtersVideos(options(), page)).toBe(acts);
  });

  it("reaches subscriptions on request", () => {
    expect(
      filtersVideos(
        options({ videos: { includeSubscriptions: true } }),
        "subscriptions",
      ),
    ).toBe(true);
  });

  it("acts nowhere while the extension is off", () => {
    expect(filtersVideos(options({ enabled: false }), "home")).toBe(false);
  });
});

describe("blocked channels", () => {
  const blocking = (...channels: string[]) => only({ blocked: { channels } });

  it("hides the videos of a blocked channel, whatever its case", () => {
    expect(run("videos", "home", blocking("channel 6"))).toEqual({
      "blocked.channels": { hidden: 1 },
    });
    expect(titles()).toEqual(["Video title 8"]);
  });

  it("hides a collaboration by any of its channels", () => {
    run("videos", "home", blocking("Channel 10"));

    expect(titles()).toEqual(["Video title 11"]);
  });

  it("matches the whole name only", () => {
    expect(run("videos", "home", blocking("Channel"))).toEqual({});
  });

  it("finds the channels of search results and on a phone", () => {
    run("search-shelves", "search", blocking("Channel 2"));
    expect(titles().length).toBeGreaterThan(0);

    run("phone-search", "search", blocking("Channel 18"));
    expect(titles()).toEqual(["Video title 16"]);
  });

  it("leaves the channel's own page alone", () => {
    expect(run("videos", "channel", blocking("Channel 6"))).toEqual({});
  });

  it("does nothing with empty lists", () => {
    expect(filtersVideos(only({}), "search")).toBe(false);
  });
});

describe("blocked words", () => {
  const titled = (title: string) => {
    document.body.innerHTML = `<yt-lockup-view-model><a class="ytLockupMetadataViewModelTitle">${title}</a></yt-lockup-view-model>`;
  };

  const blocks = (word: string, title: string) => {
    titled(title);
    return (
      measureVideos(only({ blocked: { words: [word] } }), "search")[
        "blocked.words"
      ]?.hidden === 1
    );
  };

  it.each([
    ["cat", "My CAT learns tricks", true],
    ["cat", "cat videos", true],
    ["cat", "Category theory", false],
    ["cat", "Concatenate strings", false],
    ["cat", "cats compilation", false],
    ["react to", "We REACT  TO the news", true],
    ["react to", "react and then to", false],
    ["c++", "Learn C++ fast", true],
    ["café", "Paris café tour", true],
  ])("%s in %s: %s", (word, title, expected) => {
    expect(blocks(word, title)).toBe(expected);
  });

  it("hides the videos titled with a blocked word", () => {
    expect(
      run("videos", "home", only({ blocked: { words: ["title 13"] } })),
    ).toEqual({
      "blocked.words": { hidden: 1 },
    });
  });

  it("stays out of the way once the group is off", () => {
    expect(
      run(
        "videos",
        "home",
        only({ blocked: { enabled: false, words: ["title 13"] } }),
      ),
    ).toEqual({});
  });
});
