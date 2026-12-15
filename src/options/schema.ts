type Page = "channel" | "home" | "other" | "search" | "subscriptions" | "watch";

type Rule = {
  counted?: boolean;
  desktop?: readonly string[];
  pages?: readonly Page[];
  phone?: readonly string[];
  style?: string;
  with?: string;
};

type Label = string | { desktop: string; phone: string };

type Hiding = { hides?: readonly Rule[]; single?: boolean };

type BoolNode = Hiding & {
  kind: "bool";
  label: Label;
  default: boolean;
  includes?: Page;
};

type TimeValue = { hours: number; minutes: number; seconds: number };

type TimeNode = { kind: "time"; label: string; default: TimeValue };

type PercentNode = { kind: "percent"; label: string; default: number };

type ListNode = {
  kind: "list";
  label: string;
  default: readonly string[];
  noun: readonly [string, string];
  placeholder: string;
};

type SectionExtra = Hiding & { empty?: string };

interface SectionNode<
  C extends Record<string, AnyNode> = Record<string, AnyNode>,
> extends SectionExtra {
  kind: "section";
  label: Label;
  default: boolean;
  children: C;
}

type AnyNode = BoolNode | ListNode | PercentNode | SectionNode | TimeNode;

const bool = (
  label: Label,
  def: boolean,
  extra: Omit<BoolNode, "default" | "kind" | "label"> = {},
): BoolNode => ({ kind: "bool", label, default: def, ...extra });

const time = (label: string, def: TimeValue): TimeNode => ({
  kind: "time",
  label,
  default: def,
});

const percent = (label: string, def: number): PercentNode => ({
  kind: "percent",
  label,
  default: def,
});

const list = (
  label: string,
  placeholder: string,
  noun: readonly [string, string],
): ListNode => ({ kind: "list", label, default: [], noun, placeholder });

const section = <C extends Record<string, AnyNode>>(
  label: Label,
  def: boolean,
  children: C,
  extra: SectionExtra = {},
): SectionNode<C> => ({
  kind: "section",
  label,
  default: def,
  children,
  ...extra,
});

export const FILTERED: readonly Page[] = ["home", "watch"];

const videos = (...inner: string[]): Rule => {
  const has = inner.map((part) => `:has(${part})`).join("");

  return {
    desktop: [
      `ytd-rich-item-renderer${has}`,
      `ytd-video-renderer${has}`,
      `#related yt-lockup-view-model${has}`,
    ],
    pages: FILTERED,
    phone: [
      `ytm-rich-item-renderer${has}`,
      `ytm-video-with-context-renderer${has}`,
    ],
  };
};

const PANEL_OPEN = [
  'ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]',
  "ytd-playlist-panel-renderer:not([hidden])",
].join(", ");

const endpoint = (link: string) => `a#endpoint[href${link}]`;

const endpoints = (links: string[]) => links.map(endpoint).join(", ");

const HOME = endpoint('="/"');

export const KEPT = {
  bottomBar: { name: "the bottom bar", selector: "ytm-pivot-bar-renderer" },
  channelTabs: { name: "the channel's tabs", selector: "yt-tab-group-shape" },
  header: { name: "the header", selector: "ytm-mobile-topbar-renderer" },
  home: { name: "the Home entry", selector: HOME },
  logo: {
    name: "the logo",
    selector: "ytd-topbar-logo-renderer, ytm-home-logo",
  },
  pageArea: { name: "the page area", selector: "ytd-page-manager" },
  player: {
    name: "the player",
    selector: "ytd-player#ytd-player, #player-container-id",
  },
  searchBox: { name: "the search box", selector: 'input[name="search_query"]' },
} as const;

export type Kept = keyof typeof KEPT;

export const KEEP = Object.values(KEPT)
  .map(({ selector }) => selector)
  .join(", ");

const HOME_SECTION = `ytd-guide-section-renderer:has(${HOME})`;

const guideSection = (links: string[]) =>
  `ytd-guide-section-renderer:not(:has(${HOME})):has(${endpoints(links)})`;

const guideGroup = (links: string[]) =>
  `ytd-guide-collapsible-section-entry-renderer:has(${endpoints(links)})`;

const guideEntry = (anchor: string, within = "ytd-guide-section-renderer") =>
  `${within} > #items > ytd-guide-entry-renderer:has(> ${anchor})`;

const miniGuideEntry = (anchor: string) =>
  `ytd-mini-guide-entry-renderer:has(> ${anchor})`;

const MOVIES = '^="/feed/storefront"';

const MUSIC = '="/channel/UC-9-kyTW8ZkZNDHQJ6FgpwQ"';

const EXPLORE = ['="/gaming"', MOVIES, MUSIC];

const MORE_FROM_YOUTUBE = [
  '^="https://music.youtube.com"',
  '^="https://www.youtubekids.com"',
  '="/premium"',
];

export const schema = section("Enabled", true, {
  homeFeed: section("Home feed", true, {
    removePosts: bool("Remove posts", true, {
      hides: [
        {
          desktop: [
            "ytd-rich-item-renderer[is-post]",
            "ytd-rich-item-renderer:has(ytd-post-renderer)",
          ],
        },
        {
          desktop: ["ytd-rich-section-renderer:has(ytd-post-renderer)"],
          pages: ["home"],
          phone: [
            "ytm-rich-section-renderer:has(ytm-backstage-post-thread-renderer)",
          ],
        },
      ],
    }),
    removeShelves: bool("Remove shelves", true, {
      hides: [
        {
          desktop: ["ytd-rich-section-renderer"],
          pages: ["home"],
          phone: ["ytm-rich-section-renderer"],
        },
      ],
    }),
    removeSuggestionPrompts: bool("Remove suggestion prompts", true, {
      hides: [
        { desktop: ["ytd-rich-item-renderer:has(ytd-feed-nudge-renderer)"] },
      ],
    }),
    removeTopicChips: bool("Remove topic chips", true, {
      hides: [
        {
          desktop: ["ytd-rich-grid-renderer > #header"],
          pages: ["home"],
          phone: ["ytm-feed-filter-chip-bar-renderer"],
        },
        {
          counted: false,
          desktop: ["#frosted-glass"],
          pages: ["home"],
          style: "height: 56px",
        },
      ],
      single: true,
    }),
    openSubscriptions: bool("Open Subscriptions instead", false, {
      hides: [
        {
          counted: false,
          desktop: ['ytd-browse[page-subtype="home"]'],
          pages: ["home"],
          phone: ["ytm-browse"],
        },
      ],
    }),
  }),
  watchPage: section("Watch page", true, {
    removeComments: bool("Remove comments", false, {
      hides: [
        {
          desktop: [
            "ytd-comments#comments",
            'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-comments-section"]',
          ],
          phone: [
            "yt-video-metadata-carousel-view-model:has(comments-entry-point-teaser-view-model)",
            "ytm-engagement-panel:has(> .engagement-panel-comments-section)",
          ],
        },
      ],
      single: true,
    }),
    removeRecommendations: bool("Remove recommendations", false, {
      hides: [
        {
          desktop: [
            "#related",
            `#secondary:not(:has(${PANEL_OPEN}, ytd-live-chat-frame))`,
          ],
          pages: ["watch"],
          phone: [
            'ytm-item-section-renderer[section-identifier="related-items"]',
          ],
        },
        {
          desktop: [`#secondary:not(:has(${PANEL_OPEN}))`],
          pages: ["watch"],
          with: "watchPage.removeLiveChat",
        },
      ],
      single: true,
    }),
    removeEndScreens: bool("Remove end screens", false, {
      hides: [{ desktop: [".ytp-ce-element", ".videowall-endscreen"] }],
      single: true,
    }),
    removeMerch: bool("Remove merch shelves", true, {
      hides: [
        { desktop: ["ytd-merch-shelf-renderer"] },
        { counted: false, desktop: ["#ticket-shelf", "#offer-module"] },
      ],
    }),
    removeLiveChat: bool("Remove live chat", false, {
      hides: [{ desktop: ["ytd-live-chat-frame#chat"] }],
      single: true,
    }),
  }),
  searchResults: section("Search results", true, {
    removeShelves: bool("Remove shelves", true, {
      hides: [
        {
          desktop: [
            "ytd-item-section-renderer > #contents > ytd-shelf-renderer",
          ],
          pages: ["search"],
        },
      ],
    }),
  }),
  videos: section("Videos", true, {
    removeShortVideos: section("Remove videos up to a length", true, {
      maxLength: time("Maximum length", { hours: 0, minutes: 1, seconds: 0 }),
    }),
    removeWatched: section("Remove watched videos", false, {
      threshold: percent("At least", 90),
    }),
    removeMixes: bool("Remove Mixes", false, {
      hides: [
        videos(
          "yt-collection-thumbnail-view-model",
          '[class*="content-id-RD"]',
        ),
      ],
    }),
    removeLive: bool("Remove live streams", false, {
      hides: [
        videos(
          '.ytBadgeShapeThumbnailLive, ytd-thumbnail[is-live-video], ytm-thumbnail-overlay-time-status-renderer[data-style="LIVE"]',
        ),
      ],
    }),
    removeUpcoming: bool("Remove upcoming streams", false, {
      hides: [
        videos(
          'ytd-thumbnail-overlay-time-status-renderer[overlay-style="UPCOMING"], ytm-thumbnail-overlay-time-status-renderer[data-style="UPCOMING"]',
        ),
      ],
    }),
    removeMembersOnly: bool("Remove members-only videos", false, {
      hides: [videos(".ytBadgeShapeCommerce")],
    }),
    removeViewCounts: bool("Remove view counts", false, {
      hides: [
        {
          desktop: [
            ".ytContentMetadataViewModelLeadingIcon + .ytContentMetadataViewModelMetadataText",
            "ytd-video-renderer #metadata-line > .inline-metadata-item:first-of-type:not(:last-of-type)",
          ],
          phone: [
            "ytm-rich-item-renderer .ytContentMetadataViewModelDelimiter + .ytContentMetadataViewModelMetadataText:not([aria-label])",
            "ytm-badge-and-byline-renderer > .ytmBadgeAndBylineRendererItemByline:nth-child(3):not(:last-child)",
          ],
        },
        {
          counted: false,
          desktop: [
            ".ytContentMetadataViewModelLeadingIcon",
            ".ytContentMetadataViewModelLeadingIcon + .ytContentMetadataViewModelMetadataText + .ytContentMetadataViewModelDelimiter",
          ],
          phone: [
            "ytm-rich-item-renderer .ytContentMetadataViewModelDelimiter:has(+ .ytContentMetadataViewModelMetadataText:not([aria-label]))",
            "ytm-badge-and-byline-renderer > .ytmBadgeAndBylineRendererSeparator:nth-child(2):not(:nth-last-child(2))",
          ],
        },
      ],
    }),
    includeSubscriptions: bool("Include subscriptions", false, {
      includes: "subscriptions",
    }),
  }),
  blocked: section(
    "Blocked",
    true,
    {
      channels: list("Channels", "MrBeast", ["channel", "channels"]),
      words: list("Words in titles", "reaction", ["word", "words"]),
    },
    { empty: "Nothing blocked" },
  ),
  shorts: section("Shorts", true, {
    redirectToVideo: bool("Redirect to the video page", true),
    removeFromFeeds: section(
      "Remove from feeds",
      true,
      {
        includeSearchResults: bool("Include search results", false, {
          includes: "search",
        }),
        includeSubscriptions: bool("Include subscriptions", false, {
          includes: "subscriptions",
        }),
      },
      {
        hides: [
          {
            desktop: [
              "ytd-rich-item-renderer:has(ytm-shorts-lockup-view-model)",
              "ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts])",
              "grid-shelf-view-model:has(ytm-shorts-lockup-view-model)",
              "ytd-reel-shelf-renderer:has(ytm-shorts-lockup-view-model)",
            ],
            pages: ["home", "other", "watch"],
            phone: [
              "ytm-rich-item-renderer:has(ytm-shorts-lockup-view-model)",
              "ytm-rich-section-renderer:has(ytm-shorts-lockup-view-model)",
              "grid-shelf-view-model:has(ytm-shorts-lockup-view-model)",
            ],
          },
        ],
      },
    ),
    removeFromChannelTabs: bool("Remove from the channel tabs", false, {
      hides: [
        {
          desktop: ['#tabsContent yt-tab-shape[tab-title="Shorts"]'],
          phone: ['yt-tab-group-shape yt-tab-shape[tab-title="Shorts"]'],
        },
      ],
      single: true,
    }),
    removeFromSidebar: bool(
      {
        desktop: "Remove from the sidebar",
        phone: "Remove from the bottom bar",
      },
      true,
      {
        hides: [
          {
            desktop: [
              guideEntry('a#endpoint[title="Shorts"]', HOME_SECTION),
              miniGuideEntry(endpoint('^="/shorts"')),
            ],
            phone: ["ytm-pivot-bar-item-renderer:has(.pivot-shorts)"],
          },
        ],
        single: true,
      },
    ),
  }),
  sidebarAndHeader: section("Sidebar and header", true, {
    removeMovies: bool("Remove Movies", true, {
      hides: [
        {
          desktop: [
            guideEntry(endpoint(MOVIES)),
            miniGuideEntry(endpoint(MOVIES)),
          ],
        },
      ],
      single: true,
    }),
    removeMusic: bool("Remove Music", true, {
      hides: [
        {
          desktop: [
            guideEntry(endpoint(MUSIC)),
            miniGuideEntry(endpoint(MUSIC)),
          ],
        },
        {
          desktop: [guideSection(EXPLORE)],
          with: "sidebarAndHeader.removeMovies",
        },
      ],
      single: true,
    }),
    removeMoreFromYouTube: bool("Remove More from YouTube", true, {
      hides: [
        {
          desktop: [
            guideSection(MORE_FROM_YOUTUBE),
            guideGroup(MORE_FROM_YOUTUBE),
            miniGuideEntry(endpoint('$="#"')),
          ],
        },
      ],
      single: true,
    }),
    removeCreate: bool("Remove the Create button", false, {
      hides: [
        {
          desktop: [
            "ytd-masthead #buttons > ytd-button-renderer:has(+ ytd-notification-topbar-button-renderer)",
          ],
        },
      ],
      single: true,
    }),
    removeVoiceSearch: bool("Remove voice search", false, {
      hides: [{ desktop: ["ytd-masthead #voice-search-button"] }],
      single: true,
    }),
    removeNotifications: bool("Remove the notification bell", false, {
      hides: [
        { desktop: ["ytd-masthead ytd-notification-topbar-button-renderer"] },
      ],
      single: true,
    }),
  }),
});

export type {
  AnyNode,
  BoolNode,
  Label,
  ListNode,
  Page,
  PercentNode,
  Rule,
  SectionNode,
  TimeNode,
  TimeValue,
};
