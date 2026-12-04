import { describe, expect, it } from "vitest";
import { features, labelOf } from "@/options/features";
import { schema } from "@/options/schema";

describe("schema", () => {
  it("is a section enabled by default", () => {
    expect(schema.kind).toBe("section");
    expect(schema.label).toBe("Enabled");
    expect(schema.default).toBe(true);
  });

  it("lists the groups in the order the popup shows them", () => {
    expect(Object.keys(schema.children)).toEqual([
      "homeFeed",
      "watchPage",
      "searchResults",
      "videos",
      "blocked",
      "shorts",
      "sidebarAndHeader",
    ]);
  });

  it("labels every node on both devices", () => {
    for (const { node } of features) {
      expect(labelOf(node.label, "desktop")).not.toBe("");
      expect(labelOf(node.label, "phone")).not.toBe("");
    }
  });

  it("names the shorts entry after what each device shows", () => {
    const { label } = schema.children.shorts.children.removeFromSidebar;

    expect(labelOf(label, "desktop")).toBe("Remove from the sidebar");
    expect(labelOf(label, "phone")).toBe("Remove from the bottom bar");
  });

  it("caps short videos at one minute and watched videos at 90 % by default", () => {
    const { removeShortVideos, removeWatched } =
      schema.children.videos.children;

    expect(removeShortVideos.children.maxLength.default).toEqual({
      hours: 0,
      minutes: 1,
      seconds: 0,
    });
    expect(removeWatched.children.threshold.default).toBe(90);
  });

  it("keeps subscriptions and search out of both feeds' removals by default", () => {
    const { includeSearchResults, includeSubscriptions } =
      schema.children.shorts.children.removeFromFeeds.children;

    expect(schema.children.videos.children.includeSubscriptions.default).toBe(
      false,
    );
    expect(includeSearchResults.default).toBe(false);
    expect(includeSubscriptions.default).toBe(false);
  });

  it("names the switch a rule waits for", () => {
    const keys = new Set(features.map(({ key }) => key));

    for (const { node } of features)
      if (node.kind === "bool" || node.kind === "section")
        for (const rule of node.hides ?? [])
          if (rule.with) expect(keys).toContain(rule.with);
  });
});
