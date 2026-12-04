import { describe, expect, it } from "vitest";
import { defaults } from "@/options/defaults";
import { featureAt, features, flagOf, isOn, reaches } from "@/options/features";
import { deepMerge } from "@/options/merge";

describe("features", () => {
  it("names a flag after its path", () => {
    expect(flagOf("homeFeed.removePosts")).toBe(
      "data-sy-home-feed-remove-posts",
    );
  });

  it("gives every feature a flag of its own", () => {
    const flags = features.map(({ flag }) => flag);

    expect(flags).toEqual([...new Set(flags)]);
  });

  it("lets an include switch bring its page to its whole group", () => {
    expect(featureAt("videos.removeMixes").extenders).toEqual([
      { key: "videos.includeSubscriptions", page: "subscriptions" },
    ]);
    expect(featureAt("shorts.removeFromFeeds").extenders).toEqual([
      { key: "shorts.removeFromFeeds.includeSearchResults", page: "search" },
      {
        key: "shorts.removeFromFeeds.includeSubscriptions",
        page: "subscriptions",
      },
    ]);
    expect(featureAt("homeFeed.removePosts").extenders).toEqual([]);
  });

  it("fails loudly on an unknown key", () => {
    expect(() => featureAt("nothing")).toThrow("No feature nothing");
  });
});

describe("isOn", () => {
  it("follows a switch and every group above it", () => {
    expect(isOn(defaults, ["homeFeed", "removePosts"])).toBe(true);
    expect(
      isOn(deepMerge(defaults, { homeFeed: { enabled: false } }), [
        "homeFeed",
        "removePosts",
      ]),
    ).toBe(false);
    expect(
      isOn(deepMerge(defaults, { enabled: false }), [
        "homeFeed",
        "removePosts",
      ]),
    ).toBe(false);
  });

  it("is off for a switch turned off", () => {
    expect(isOn(defaults, ["watchPage", "removeComments"])).toBe(false);
  });

  it("is off for a path the schema lacks", () => {
    expect(isOn(defaults, ["homeFeed", "nothing"])).toBe(false);
  });
});

describe("reaches", () => {
  it("shows a part only where the device has it", () => {
    expect(reaches(featureAt("sidebarAndHeader").node, "phone")).toBe(false);
    expect(reaches(featureAt("sidebarAndHeader").node, "desktop")).toBe(true);
    expect(reaches(featureAt("watchPage.removeEndScreens").node, "phone")).toBe(
      false,
    );
    expect(reaches(featureAt("watchPage.removeComments").node, "phone")).toBe(
      true,
    );
  });

  it("shows what a script does on every device", () => {
    expect(reaches(featureAt("blocked").node, "phone")).toBe(true);
    expect(reaches(featureAt("videos.removeWatched").node, "phone")).toBe(true);
  });
});
