import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  applyFlags,
  injectStylesheet,
  measureHidden,
  stylesheet,
} from "@/entrypoints/content/stylesheet";
import { defaults } from "@/options/defaults";
import { flagOf } from "@/options/features";
import { type DeepPartial, deepMerge } from "@/options/merge";
import { presets } from "@/options/presets";
import { KEEP, type Page } from "@/options/schema";
import type { Options } from "@/options/storage";
import { fixture, hidden, load, targeted } from "../../page";

const options = (patch: DeepPartial<Options> = {}) =>
  deepMerge(defaults, patch);

const flags = () =>
  document.documentElement
    .getAttributeNames()
    .filter((name) => name.startsWith("data-sy-") && name !== "data-sy-path");

describe("stylesheet", () => {
  it("keys every rule on a switch of its own", () => {
    for (const rule of stylesheet().split("\n\n").slice(0, -3))
      expect(rule).toMatch(/^html\[data-sy-[a-z-]+\]/);
  });

  it("hides the videos a script marks", () => {
    load("videos");
    const video = document.querySelector("ytd-rich-item-renderer");
    video?.classList.add("sy-hide-video");

    expect(hidden()).toEqual([video]);
  });

  it("keeps every hidden part clear of the kept parts", () => {
    for (const rule of stylesheet().split("\n\n"))
      if (rule.includes("display: none"))
        for (const selector of rule.split(" {")[0]?.split(",\n") ?? [])
          expect(selector.endsWith(`:not(${KEEP}, :has(${KEEP}))`)).toBe(true);
  });

  it("lands in the page once injected", () => {
    injectStylesheet();

    expect(document.querySelector("style")?.textContent).toBe(stylesheet());
  });
});

describe("applyFlags", () => {
  it("marks the switches that are on", () => {
    applyFlags(options());

    expect(flags()).toContain(flagOf("homeFeed.removePosts"));
    expect(flags()).not.toContain(flagOf("watchPage.removeComments"));
  });

  it("drops a switch once it is turned off", () => {
    applyFlags(options());

    applyFlags(options({ homeFeed: { removePosts: false } }));

    expect(flags()).not.toContain(flagOf("homeFeed.removePosts"));
  });

  it("drops a group's switches with the group", () => {
    applyFlags(options({ homeFeed: { enabled: false } }));

    expect(flags()).not.toContain(flagOf("homeFeed.removeShelves"));
  });

  it("drops every switch while the extension is off", () => {
    applyFlags(options());

    applyFlags(options({ enabled: false }));

    expect(flags()).toEqual([]);
  });

  it("marks the switches that bring in a page", () => {
    applyFlags(
      options({
        shorts: { removeFromFeeds: { includeSearchResults: true } },
        videos: { includeSubscriptions: true },
      }),
    );

    expect(flags()).toContain(flagOf("videos.includeSubscriptions"));
    expect(flags()).toContain(
      flagOf("shorts.removeFromFeeds.includeSearchResults"),
    );
  });
});

describe("home feed", () => {
  const SHORTS_SHELF = 'ytd-rich-section-renderer "Shorts Seeing if my viol"';
  const PLAYABLES = 'ytd-rich-section-renderer "YouTube Playables Instan"';

  it("removes the topic chips on the home feed only", () => {
    load("home-feed", { on: ["homeFeed.removeTopicChips"], path: "home" });
    expect(targeted()).toEqual(['div#header "All Tesla Gaming"']);

    load("home-feed", { on: ["homeFeed.removeTopicChips"], path: "watch" });
    expect(targeted()).toEqual([]);
  });

  it("removes every shelf from the home feed", () => {
    load("home-feed", { on: ["homeFeed.removeShelves"], path: "home" });

    expect(targeted()).toEqual([SHORTS_SHELF, PLAYABLES]);
  });

  it("keeps the shelves of the subscriptions feed", () => {
    load("home-feed", {
      on: ["homeFeed.removeShelves"],
      path: "subscriptions",
    });

    expect(targeted()).toEqual([]);
  });

  it("hides the home feed while it opens subscriptions instead", () => {
    document.body.innerHTML = `<ytd-browse page-subtype="home">${fixture("home-feed")}</ytd-browse>`;
    document.documentElement.setAttribute(
      flagOf("homeFeed.openSubscriptions"),
      "",
    );
    document.documentElement.setAttribute("data-sy-path", "home");

    expect(hidden().map((element) => element.tagName)).toEqual(["YTD-BROWSE"]);
  });

  it("finds the same parts on a phone", () => {
    load("phone-home", {
      on: [
        "homeFeed.removePosts",
        "homeFeed.removeTopicChips",
        "shorts.removeFromFeeds",
      ],
      path: "home",
    });

    expect(targeted()).toEqual([
      "ytm-feed-filter-chip-bar-renderer#filter-chip-bar",
      "ytm-rich-section-renderer",
      'ytm-rich-section-renderer "ShortsVideo title 21NewV"',
    ]);
  });
});

describe("watch page", () => {
  it("removes the comments", () => {
    load("watch-page", { on: ["watchPage.removeComments"], path: "watch" });

    expect(targeted()).toEqual([
      "ytd-comments#comments",
      "ytd-engagement-panel-section-list-renderer",
    ]);
  });

  it("removes the recommendations column", () => {
    load("watch-page", {
      on: ["watchPage.removeRecommendations"],
      path: "watch",
    });

    expect(hidden().map((element) => element.id)).toEqual(["secondary"]);
  });

  it("keeps the column for an open panel", () => {
    load("watch-page", {
      on: ["watchPage.removeRecommendations"],
      path: "watch",
    });
    document
      .querySelector("#panels ytd-engagement-panel-section-list-renderer")
      ?.setAttribute("visibility", "ENGAGEMENT_PANEL_VISIBILITY_EXPANDED");

    expect(hidden().map((element) => element.id)).toEqual(["related"]);
  });

  it("keeps the column for a live chat, and drops it with the chat", () => {
    load("watch-page", {
      on: ["watchPage.removeRecommendations"],
      path: "watch",
    });
    document
      .querySelector("#chat-container")
      ?.insertAdjacentHTML("beforeend", fixture("live-chat"));
    expect(hidden().map((element) => element.id)).toEqual(["related"]);

    document.documentElement.setAttribute(
      flagOf("watchPage.removeLiveChat"),
      "",
    );
    expect(hidden().map((element) => element.id)).toEqual(["secondary"]);
  });

  it("removes the live chat", () => {
    load("live-chat", { on: ["watchPage.removeLiveChat"], path: "watch" });

    expect(targeted()).toEqual(["ytd-live-chat-frame#chat"]);
  });

  it("removes the end screens", () => {
    load("end-screens", { on: ["watchPage.removeEndScreens"], path: "watch" });

    expect(hidden()).toHaveLength(2);
  });

  it("removes the merch shelf", () => {
    load("merch-shelf", { on: ["watchPage.removeMerch"], path: "watch" });

    expect(targeted()).toEqual(["ytd-merch-shelf-renderer"]);
  });

  it("finds the comments and recommendations on a phone", () => {
    load("phone-watch", {
      on: ["watchPage.removeComments", "watchPage.removeRecommendations"],
      path: "watch",
    });

    expect(hidden().map((element) => element.tagName.toLowerCase())).toEqual([
      "yt-video-metadata-carousel-view-model",
      "ytm-engagement-panel",
      "ytm-item-section-renderer",
    ]);
  });
});

describe("search results", () => {
  it("removes the shelves mixed into the results", () => {
    load("search-shelves", {
      on: ["searchResults.removeShelves"],
      path: "search",
    });

    expect(targeted()).toEqual([
      'ytd-shelf-renderer "Latest from Channel 2 28"',
    ]);
  });

  it("keeps the results themselves", () => {
    load("search-shelves", {
      on: ["searchResults.removeShelves"],
      path: "search",
    });

    expect(
      document.querySelectorAll(
        "#contents > ytd-video-renderer:not(ytd-shelf-renderer *)",
      ),
    ).toHaveLength(2);
    expect(
      hidden().some((element) => element.matches("ytd-video-renderer")),
    ).toBe(false);
  });

  it("keeps the shorts shelf while shorts are removed from feeds", () => {
    load("search-shelves", { on: ["shorts.removeFromFeeds"], path: "search" });
    expect(targeted()).toEqual([]);

    load("phone-search", { on: ["shorts.removeFromFeeds"], path: "search" });
    expect(targeted()).toEqual([]);
  });

  it("removes the shorts shelf once search results are included", () => {
    load("search-shelves", {
      on: [
        "shorts.removeFromFeeds",
        "shorts.removeFromFeeds.includeSearchResults",
      ],
      path: "search",
    });

    expect(targeted()).toEqual([
      'grid-shelf-view-model "Latest Shorts from Chann"',
    ]);
  });

  it("removes the shorts shelf on a phone once search results are included", () => {
    load("phone-search", {
      on: [
        "shorts.removeFromFeeds",
        "shorts.removeFromFeeds.includeSearchResults",
      ],
      path: "search",
    });

    expect(hidden().map((element) => element.tagName.toLowerCase())).toEqual([
      "grid-shelf-view-model",
    ]);
  });
});

describe("videos", () => {
  const tags = () => hidden().map((element) => element.tagName.toLowerCase());

  it("removes Mixes from the recommendations, not playlists", () => {
    load("videos", { on: ["videos.removeMixes"], path: "watch" });

    expect(targeted()).toEqual([
      'yt-lockup-view-model "MixVideo title 14Channel"',
    ]);
  });

  it("removes live streams", () => {
    load("videos", { on: ["videos.removeLive"], path: "watch" });

    expect(tags()).toEqual(["ytd-video-renderer", "yt-lockup-view-model"]);
  });

  it("removes upcoming streams", () => {
    load("videos", { on: ["videos.removeUpcoming"], path: "home" });

    expect(targeted()).toEqual([
      'ytd-video-renderer "UpcomingUpcomingNow play"',
    ]);
  });

  it("removes members-only videos", () => {
    load("videos", { on: ["videos.removeMembersOnly"], path: "home" });

    expect(targeted()).toEqual([
      'ytd-rich-item-renderer "3:08Video title 127mo ag"',
    ]);
  });

  it("leaves search and channel pages alone", () => {
    for (const path of ["search", "channel"] as const) {
      load("videos", {
        on: [
          "videos.removeLive",
          "videos.removeMembersOnly",
          "videos.removeMixes",
          "videos.removeUpcoming",
        ],
        path,
      });

      expect(targeted()).toEqual([]);
    }
  });

  it("reaches subscriptions on request", () => {
    load("videos", { on: ["videos.removeLive"], path: "subscriptions" });
    expect(targeted()).toEqual([]);

    load("videos", {
      on: ["videos.removeLive", "videos.includeSubscriptions"],
      path: "subscriptions",
    });
    expect(tags()).toEqual(["ytd-video-renderer", "yt-lockup-view-model"]);
  });

  it("removes the view counts and keeps the channel and the age", () => {
    load("videos", { on: ["videos.removeViewCounts"], path: "home" });

    const counts = hidden().map((element) => element.textContent?.trim());
    expect(counts).toContain("469K");
    expect(counts).not.toContain("9d ago");
    expect(counts).not.toContain("and Channel 8");
  });

  it("removes the view counts on a phone", () => {
    load("phone-search", { on: ["videos.removeViewCounts"], path: "search" });

    expect(
      hidden()
        .map((element) => element.textContent?.trim())
        .filter((text) => text !== "•"),
    ).toEqual(["12M views", "28M views"]);
  });
});

describe("shorts", () => {
  const SHORTS_SHELF = 'ytd-rich-section-renderer "Shorts Seeing if my viol"';

  it("removes the shelf with its items from the home feed", () => {
    load("home-feed", { on: ["shorts.removeFromFeeds"], path: "home" });

    expect(targeted()).toEqual([SHORTS_SHELF]);
  });

  it("removes the row in a watch page's recommendations, not the videos", () => {
    load("watch-shorts", { on: ["shorts.removeFromFeeds"], path: "watch" });

    expect(hidden().map((element) => element.tagName.toLowerCase())).toEqual([
      "ytd-reel-shelf-renderer",
    ]);
  });

  it("leaves channel pages and subscriptions alone", () => {
    load("home-feed", { on: ["shorts.removeFromFeeds"], path: "channel" });
    expect(targeted()).toEqual([]);

    load("home-feed", {
      on: ["shorts.removeFromFeeds"],
      path: "subscriptions",
    });
    expect(targeted()).toEqual([]);
  });

  it("reaches subscriptions on request", () => {
    load("home-feed", {
      on: [
        "shorts.removeFromFeeds",
        "shorts.removeFromFeeds.includeSubscriptions",
      ],
      path: "subscriptions",
    });

    expect(targeted()).toEqual([SHORTS_SHELF]);
  });

  it.each(["guide-groups", "guide-sections"])(
    "removes the entry from the %s sidebar, not a channel called Shorts",
    (name) => {
      load(name, { on: ["shorts.removeFromSidebar"], path: "home" });

      expect(hidden()).toEqual([
        document.querySelector(
          'ytd-guide-entry-renderer:has(> a#endpoint[title="Shorts"]:not([href]))',
        ),
      ]);
    },
  );

  it.each(["mini-guide-labels", "mini-guide-rail"])(
    "removes the entry from the %s collapsed sidebar",
    (name) => {
      load(name, { on: ["shorts.removeFromSidebar"], path: "home" });

      expect(targeted()).toEqual(['ytd-mini-guide-entry-renderer "Shorts"']);
    },
  );

  it("removes the entry from the bottom bar", () => {
    load("phone-home", { on: ["shorts.removeFromSidebar"], path: "home" });

    expect(targeted()).toEqual(['ytm-pivot-bar-item-renderer "Shorts"']);
  });

  it("removes the channel tab", () => {
    load("channel-tabs", {
      on: ["shorts.removeFromChannelTabs"],
      path: "channel",
    });
    expect(targeted()).toEqual(['yt-tab-shape "Shorts"']);

    load("phone-channel-tabs", {
      on: ["shorts.removeFromChannelTabs"],
      path: "channel",
    });
    expect(targeted()).toEqual(['yt-tab-shape "Shorts"']);
  });
});

describe("sidebar and header", () => {
  it.each([
    [
      "guide-groups",
      ["sidebarAndHeader.removeMovies"],
      ['ytd-guide-entry-renderer "Movies"'],
    ],
    [
      "guide-groups",
      ["sidebarAndHeader.removeMusic"],
      ['ytd-guide-entry-renderer "Music"'],
    ],
    [
      "guide-groups",
      ["sidebarAndHeader.removeMoreFromYouTube"],
      [
        'ytd-guide-collapsible-section-entry-renderer "More YouTube Music YouTu"',
      ],
    ],
    [
      "guide-sections",
      ["sidebarAndHeader.removeMovies"],
      ['ytd-guide-entry-renderer "Movies"'],
    ],
    [
      "guide-sections",
      ["sidebarAndHeader.removeMusic"],
      ['ytd-guide-entry-renderer "Music"'],
    ],
    [
      "guide-sections",
      ["sidebarAndHeader.removeMovies", "sidebarAndHeader.removeMusic"],
      ['ytd-guide-section-renderer "Explore Music Movies Gam"'],
    ],
    [
      "guide-sections",
      ["sidebarAndHeader.removeMoreFromYouTube"],
      ['ytd-guide-section-renderer "More from YouTube YouTub"'],
    ],
    [
      "mini-guide-rail",
      ["sidebarAndHeader.removeMovies"],
      ['ytd-mini-guide-entry-renderer "Movies"'],
    ],
    [
      "mini-guide-rail",
      ["sidebarAndHeader.removeMusic"],
      ['ytd-mini-guide-entry-renderer "Music"'],
    ],
    [
      "mini-guide-rail",
      ["sidebarAndHeader.removeMoreFromYouTube"],
      ['ytd-mini-guide-entry-renderer "More"'],
    ],
  ])("in the %s sidebar, %j removes its part", (name, on, parts) => {
    load(name, { on, path: "home" });

    expect(targeted()).toEqual(parts);
  });

  it.each([
    [
      "guide-groups",
      [
        "Home",
        "You",
        "History",
        "Playlists",
        "Watch later",
        "Downloads",
        "Subscriptions",
        "Channel One",
        "Channel Two",
        "Shorts",
        "Show more",
        "Show less",
      ],
    ],
    ["guide-sections", ["Home", "Subscriptions", "Channel One", "Shorts"]],
    ["mini-guide-rail", ["Home", "You", "Subscriptions"]],
  ])("leaves the viewer's own entries in the %s sidebar", (name, kept) => {
    load(name, {
      on: [
        "shorts.removeFromSidebar",
        "sidebarAndHeader.removeMoreFromYouTube",
        "sidebarAndHeader.removeMovies",
        "sidebarAndHeader.removeMusic",
      ],
      path: "home",
    });
    const removed = hidden();

    expect(
      [...document.querySelectorAll("a#endpoint")]
        .filter((endpoint) => !removed.some((part) => part.contains(endpoint)))
        .map(
          (endpoint) =>
            endpoint.getAttribute("title") ??
            endpoint.getAttribute("aria-label"),
        ),
    ).toEqual(kept);
  });

  it.each([
    ["sidebarAndHeader.removeCreate", 'ytd-button-renderer "Create"'],
    ["sidebarAndHeader.removeVoiceSearch", "div#voice-search-button"],
    [
      "sidebarAndHeader.removeNotifications",
      "ytd-notification-topbar-button-renderer",
    ],
  ])("%s removes its button", (key, button) => {
    load("masthead", { on: [key], path: "home" });

    expect(targeted()).toEqual([button]);
  });
});

describe("without switches", () => {
  it.each([
    "home-feed",
    "watch-page",
    "videos",
    "search-shelves",
    "phone-home",
    "phone-watch",
  ])("leaves %s untouched", (name) => {
    load(name, { path: "home" });

    expect(targeted()).toEqual([]);
  });
});

describe("kept parts", () => {
  const everything = deepMerge(
    defaults,
    presets.find(({ id }) => id === "all")?.options ?? {},
  );

  const PAGES: Page[] = [
    "channel",
    "home",
    "other",
    "search",
    "subscriptions",
    "watch",
  ];

  it("leaves a sidebar group that has come to hold Home", () => {
    load("guide-groups", {
      on: ["sidebarAndHeader.removeMoreFromYouTube"],
      path: "home",
    });
    const home = document.querySelector(
      'ytd-guide-entry-renderer:has(> a#endpoint[href="/"])',
    );
    const more = document.querySelector(
      'ytd-guide-collapsible-section-entry-renderer:has(a[href^="https://music.youtube.com"]) #section-items',
    );
    if (home) more?.append(home);

    expect(targeted()).toEqual([]);
    expect(
      measureHidden(options(), "home")[
        "sidebarAndHeader.removeMoreFromYouTube"
      ],
    ).toEqual({
      held: {
        count: 1,
        kept: ["home"],
        page: "home",
        structure: expect.stringContaining("href=/] ← the Home entry"),
      },
      hidden: 0,
    });
  });

  it("leaves a button that has come to hold the search box", () => {
    load("masthead", {
      on: ["sidebarAndHeader.removeVoiceSearch"],
      path: "home",
    });
    document.querySelector("#voice-search-button")?.append(
      Object.assign(document.createElement("input"), {
        name: "search_query",
      }),
    );

    expect(targeted()).toEqual([]);
  });

  it("leaves a marked video that holds the player", () => {
    load("videos");
    const video = document.querySelector("ytd-rich-item-renderer");
    video?.classList.add("sy-hide-video");
    video?.append(
      Object.assign(document.createElement("div"), {
        id: "player-container-id",
      }),
    );

    expect(hidden()).toEqual([]);
  });

  it("marks what it leaves, so the page can tell", () => {
    expect(stylesheet()).toContain("animation: sy-held 1ms;");
    expect(stylesheet()).toContain(
      "@keyframes sy-held {\n  to {\n    --sy-held: 1;\n  }\n}",
    );
  });

  it.each(
    readdirSync("tests/fixtures").map((file) => file.replace(".html", "")),
  )("holds nothing back in %s with every switch on", (name) => {
    for (const page of PAGES) {
      load(name, { path: page });

      expect(
        Object.values(measureHidden(everything, page)).filter(
          (count) => count.held,
        ),
      ).toEqual([]);
    }
  });
});

describe("measureHidden", () => {
  it("counts what the switches that are on hide on this page", () => {
    load("home-feed", { path: "home" });

    expect(measureHidden(options(), "home")).toEqual({
      "homeFeed.removeShelves": { hidden: 2 },
      "homeFeed.removeTopicChips": { hidden: 1 },
      "shorts.removeFromFeeds": { hidden: 1 },
    });
  });

  it("counts by the options it is given, not the page's flags", () => {
    load("home-feed", { on: ["homeFeed.removeShelves"], path: "home" });

    expect(
      measureHidden(options({ homeFeed: { removeShelves: false } }), "home"),
    ).not.toHaveProperty("homeFeed.removeShelves");
  });

  it("counts the shorts in search results only once they are included", () => {
    load("search-shelves", { path: "search" });

    expect(measureHidden(options(), "search")).not.toHaveProperty(
      "shorts.removeFromFeeds",
    );
    expect(
      measureHidden(
        options({
          shorts: { removeFromFeeds: { includeSearchResults: true } },
        }),
        "search",
      ),
    ).toHaveProperty("shorts.removeFromFeeds", { hidden: 1 });
  });

  it("counts nothing on a page the rules leave alone", () => {
    load("home-feed", { path: "channel" });

    expect(measureHidden(options(), "channel")).toEqual({});
  });

  it("counts nothing while the extension is off", () => {
    load("home-feed", { path: "home" });

    expect(measureHidden(options({ enabled: false }), "home")).toEqual({});
  });

  it("counts a part hidden by two rules once", () => {
    load("watch-page", { path: "watch" });

    expect(
      measureHidden(
        options({ watchPage: { removeRecommendations: true } }),
        "watch",
      ),
    ).toEqual({ "watchPage.removeRecommendations": { hidden: 1 } });
  });
});
