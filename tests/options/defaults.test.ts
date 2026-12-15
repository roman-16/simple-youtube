import { describe, expect, it } from "vitest";
import { defaults } from "@/options/defaults";
import { schema } from "@/options/schema";

describe("defaults", () => {
  it("mirrors the schema defaults", () => {
    expect(defaults).toEqual({
      enabled: true,
      homeFeed: {
        enabled: true,
        openSubscriptions: false,
        removePosts: true,
        removeShelves: true,
        removeSuggestionPrompts: true,
        removeTopicChips: true,
      },
      watchPage: {
        enabled: true,
        removeComments: false,
        removeEndScreens: false,
        removeLiveChat: false,
        removeMerch: true,
        removeRecommendations: false,
      },
      searchResults: { enabled: true, removeShelves: true },
      videos: {
        enabled: true,
        includeSubscriptions: false,
        removeLive: false,
        removeMembersOnly: false,
        removeMixes: false,
        removeShortVideos: {
          enabled: true,
          maxLength: { hours: 0, minutes: 1, seconds: 0 },
        },
        removeUpcoming: false,
        removeViewCounts: false,
        removeWatched: { enabled: false, threshold: 90 },
      },
      blocked: { channels: [], enabled: true, words: [] },
      shorts: {
        enabled: true,
        redirectToVideo: true,
        removeFromChannelTabs: false,
        removeFromFeeds: {
          enabled: true,
          includeSearchResults: false,
          includeSubscriptions: false,
        },
        removeFromSidebar: true,
      },
      sidebarAndHeader: {
        enabled: true,
        removeCreate: false,
        removeMoreFromYouTube: true,
        removeMovies: true,
        removeMusic: true,
        removeNotifications: false,
        removeVoiceSearch: false,
      },
    });
  });

  it("clones values so the schema stays pristine", () => {
    const { children } = schema.children.videos;

    expect(defaults.videos.removeShortVideos.maxLength).not.toBe(
      children.removeShortVideos.children.maxLength.default,
    );
    expect(defaults.blocked.channels).not.toBe(
      schema.children.blocked.children.channels.default,
    );
  });
});
