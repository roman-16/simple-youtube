import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { Groups } from "@/entrypoints/popup/Groups";
import { defaults } from "@/options/defaults";
import type { Device } from "@/options/features";
import { type DeepPartial, deepMerge } from "@/options/merge";
import type { Options } from "@/options/storage";
import type { Held, Status } from "@/status";

const mount = (
  patch: DeepPartial<Options> = {},
  {
    device = "desktop",
    disabled,
    status = {},
  }: { device?: Device; disabled?: boolean; status?: Status } = {},
) => {
  const options = deepMerge(defaults, patch);
  const update = vi.fn(() => Promise.resolve());
  render(
    <Groups
      device={device}
      disabled={disabled ?? !options.enabled}
      options={options}
      status={status}
      update={update}
    />,
  );

  return update;
};

const name = (label: string) =>
  screen.getByRole("button", { name: new RegExp(`^${label} `) });

const open = (label: string) => fireEvent.click(name(label));

const toggle = (label: string) => fireEvent.click(screen.getByLabelText(label));

const box = (label: string) => screen.getByLabelText<HTMLInputElement>(label);

const GROUPS = [
  "Home feed",
  "Watch page",
  "Search results",
  "Videos",
  "Blocked",
  "Shorts",
  "Sidebar and header",
];

describe("Groups", () => {
  describe("opening", () => {
    it("starts with every group closed", () => {
      mount();

      for (const label of GROUPS)
        expect(name(label).getAttribute("aria-expanded")).toBe("false");
      expect(screen.queryByLabelText("Remove posts")).toBeNull();
    });

    it("shows a group's rows after a click on its name", () => {
      mount();

      open("Watch page");

      for (const label of [
        "Remove comments",
        "Remove recommendations",
        "Remove end screens",
        "Remove merch shelves",
        "Remove live chat",
      ])
        expect(screen.getByLabelText(label)).toBeDefined();
    });

    it("keeps one group open at a time", () => {
      mount();
      open("Home feed");

      open("Shorts");

      expect(name("Home feed").getAttribute("aria-expanded")).toBe("false");
      expect(screen.queryByLabelText("Remove posts")).toBeNull();
      expect(screen.getByLabelText("Remove from the sidebar")).toBeDefined();
    });

    it("closes the open group on a click on its name", () => {
      mount();
      open("Home feed");

      open("Home feed");

      expect(screen.queryByLabelText("Remove posts")).toBeNull();
    });
  });

  describe("summaries", () => {
    it("counts the switches that are on", () => {
      mount();

      expect(name("Home feed").textContent).toBe("Home feed 4 of 5 on");
      expect(name("Watch page").textContent).toBe("Watch page 1 of 5 on");
      expect(name("Search results").textContent).toBe(
        "Search results 1 of 1 on",
      );
      expect(name("Videos").textContent).toBe("Videos 1 of 8 on");
      expect(name("Shorts").textContent).toBe("Shorts 3 of 4 on");
      expect(name("Sidebar and header").textContent).toBe(
        "Sidebar and header 3 of 6 on",
      );
    });

    it("follows the switches", () => {
      mount({ homeFeed: { removePosts: false, removeShelves: false } });

      expect(name("Home feed").textContent).toBe("Home feed 2 of 5 on");
    });

    it("counts a row with rows of its own once", () => {
      mount({ shorts: { removeFromFeeds: { includeSubscriptions: true } } });

      expect(name("Shorts").textContent).toBe("Shorts 3 of 4 on");
    });

    it.each<[DeepPartial<Options>, string]>([
      [{}, "Blocked Nothing blocked"],
      [{ blocked: { channels: ["A"] } }, "Blocked 1 channel"],
      [
        { blocked: { channels: ["A", "B"], words: ["c"] } },
        "Blocked 2 channels, 1 word",
      ],
      [{ blocked: { words: ["c", "d", "e"] } }, "Blocked 3 words"],
    ])("sums up the block lists", (patch, summary) => {
      mount(patch);

      expect(name("Blocked").textContent).toBe(summary);
    });
  });

  describe("what is hidden on this page", () => {
    const status: Status = {
      "homeFeed.removePosts": { hidden: 2 },
      "homeFeed.removeTopicChips": { hidden: 1 },
      "blocked.channels": { hidden: 3 },
      "videos.removeShortVideos": { hidden: 7, of: 21 },
    };

    it("says it under each switch", () => {
      mount({}, { status });
      open("Home feed");

      expect(screen.getByText("2 hidden on this page")).toBeDefined();
      expect(screen.getByText("Hidden on this page")).toBeDefined();
      expect(
        screen.getByLabelText("Remove posts").getAttribute("aria-describedby"),
      ).toBeTruthy();
    });

    it("counts the short videos against all videos", () => {
      mount({}, { status });
      open("Videos");

      expect(
        screen.getByText("7 of 21 videos hidden on this page"),
      ).toBeDefined();
    });

    it("says it under a block list", () => {
      mount({ blocked: { channels: ["A"] } }, { status });
      open("Blocked");

      expect(screen.getByText("3 hidden on this page")).toBeDefined();
    });

    it("says when YouTube changed a switch's part, with a way to report it", () => {
      vi.spyOn(fakeBrowser.runtime, "getManifest").mockReturnValue({
        manifest_version: 3,
        name: "Simple YouTube",
        version: "3.6.0",
      });
      const held: Held = {
        count: 1,
        kept: ["home"],
        page: "home",
        structure: "ytd-guide-section-renderer",
      };
      mount(
        {},
        {
          status: {
            "homeFeed.removePosts": { held, hidden: 2 },
            "homeFeed.removeTopicChips": { held, hidden: 0 },
          },
        },
      );
      open("Home feed");

      const reports = screen.getAllByRole("link", { name: "Report on GitHub" });
      expect(reports).toHaveLength(2);
      for (const report of reports)
        expect(report.closest("small")?.className).toBe("tone-warning");
      expect(screen.queryByText("2 hidden on this page")).toBeNull();

      const [report] = reports;
      const link = new URL(report?.getAttribute("href") ?? "");
      expect(link.searchParams.get("title")).toBe(
        "Remove posts stays visible on the home page",
      );
      expect(link.searchParams.get("version")).toBe("3.6.0");
      expect(report?.getAttribute("target")).toBe("_blank");
    });

    it("says nothing for a switch that is off", () => {
      mount({ homeFeed: { removePosts: false } }, { status });
      open("Home feed");

      expect(screen.queryByText("2 hidden on this page")).toBeNull();
    });

    it("says nothing while the groups are locked", () => {
      mount({}, { disabled: true, status });
      open("Home feed");

      expect(screen.queryByText("2 hidden on this page")).toBeNull();
    });
  });

  describe("changes", () => {
    it("reports a toggled group", () => {
      const update = mount();

      toggle("Shorts");

      expect(update).toHaveBeenCalledWith({ shorts: { enabled: false } });
    });

    it("reports a toggled row", () => {
      const update = mount();
      open("Home feed");

      toggle("Open Subscriptions instead");

      expect(update).toHaveBeenCalledWith({
        homeFeed: { openSubscriptions: true },
      });
    });

    it("reports a row with rows of its own", () => {
      const update = mount();
      open("Videos");

      toggle("Remove watched videos");

      expect(update).toHaveBeenCalledWith({
        videos: { removeWatched: { enabled: true } },
      });
    });

    it("keeps the two subscription rows apart", () => {
      const update = mount();
      open("Videos");

      toggle("Include subscriptions");

      expect(update).toHaveBeenCalledWith({
        videos: { includeSubscriptions: true },
      });
    });

    it("brings search results into the shorts removal", () => {
      const update = mount();
      open("Shorts");

      toggle("Include search results");

      expect(update).toHaveBeenCalledWith({
        shorts: { removeFromFeeds: { includeSearchResults: true } },
      });
    });

    it("reports a new maximum length", () => {
      const update = mount();
      open("Videos");

      fireEvent.change(box("Maximum length"), { target: { value: "5:00" } });

      expect(update).toHaveBeenCalledWith({
        videos: {
          removeShortVideos: {
            maxLength: { hours: 0, minutes: 5, seconds: 0 },
          },
        },
      });
    });

    it("reports a new threshold", () => {
      const update = mount({ videos: { removeWatched: { enabled: true } } });
      open("Videos");

      fireEvent.change(box("At least"), { target: { value: "75" } });

      expect(update).toHaveBeenCalledWith({
        videos: { removeWatched: { threshold: 75 } },
      });
    });

    it("shows the configured numbers", () => {
      mount({
        videos: {
          removeShortVideos: {
            maxLength: { hours: 1, minutes: 2, seconds: 3 },
          },
          removeWatched: { threshold: 80 },
        },
      });
      open("Videos");

      expect(box("Maximum length").value).toBe("1:02:03");
      expect(box("At least").value).toBe("80\u00a0%");
    });

    it("reports a blocked channel", () => {
      const update = mount({ blocked: { channels: ["MrBeast"] } });
      open("Blocked");

      fireEvent.change(box("Channels"), {
        target: { value: "Linus Tech Tips" },
      });
      fireEvent.click(
        within(box("Channels").closest("form") as HTMLElement).getByRole(
          "button",
          { name: "Add" },
        ),
      );

      expect(update).toHaveBeenCalledWith({
        blocked: { channels: ["MrBeast", "Linus Tech Tips"] },
      });
    });
  });

  describe("switched off", () => {
    it("keeps the rows of a group that is off, locked", () => {
      mount({ shorts: { enabled: false } });
      open("Shorts");

      expect(box("Shorts").disabled).toBe(false);
      for (const label of [
        "Redirect to the video page",
        "Remove from feeds",
        "Include search results",
        "Include subscriptions",
        "Remove from the channel tabs",
        "Remove from the sidebar",
      ])
        expect(box(label).disabled).toBe(true);
    });

    it("locks the numbers with their switches", () => {
      mount({ videos: { removeShortVideos: { enabled: false } } });
      open("Videos");

      expect(box("Maximum length").disabled).toBe(true);
      expect(box("At least").disabled).toBe(true);
    });

    it("locks the block lists with their group", () => {
      mount({ blocked: { enabled: false } });
      open("Blocked");

      expect(box("Channels").disabled).toBe(true);
    });

    it("locks every switch while the extension is off", () => {
      mount({ enabled: false });
      open("Home feed");

      for (const label of GROUPS) expect(box(label).disabled).toBe(true);
      expect(box("Remove posts").disabled).toBe(true);
    });
  });

  describe("on a phone", () => {
    it("leaves out the groups and switches the phone has nothing for", () => {
      mount({}, { device: "phone" });

      expect(
        screen.queryByRole("button", { name: /^Sidebar and header / }),
      ).toBeNull();
      expect(name("Watch page").textContent).toBe("Watch page 0 of 2 on");
      expect(
        screen.queryByRole("button", { name: /^Search results / }),
      ).toBeNull();
    });

    it("lists only the switches that act there", () => {
      mount({}, { device: "phone" });
      open("Watch page");

      expect(screen.getByLabelText("Remove comments")).toBeDefined();
      expect(screen.queryByLabelText("Remove end screens")).toBeNull();
    });

    it("names the shorts entry after the bottom bar", () => {
      mount({}, { device: "phone" });
      open("Shorts");

      expect(screen.getByLabelText("Remove from the bottom bar")).toBeDefined();
      expect(screen.queryByLabelText("Remove from the sidebar")).toBeNull();
    });
  });
});
