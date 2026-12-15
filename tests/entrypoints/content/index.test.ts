import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { ContentScriptContext } from "wxt/utils/content-script-context";
import content from "@/entrypoints/content";
import { flagOf } from "@/options/features";
import type { DeepPartial } from "@/options/merge";
import { pauseStorage } from "@/options/pause";
import { type Options, optionsStorage } from "@/options/storage";
import type { Status } from "@/status";
import { load } from "../../page";

const start = (options: DeepPartial<Options> = {}) => {
  load("home-feed");

  return optionsStorage
    .set(options)
    .then(() => content.main(new ContentScriptContext("test")));
};

const flagged = (key: string) =>
  document.documentElement.hasAttribute(flagOf(key));

const flags = () =>
  document.documentElement
    .getAttributeNames()
    .filter((name) => name.startsWith("data-sy-"));

const hidden = () => document.querySelectorAll(".sy-hide-video");

const status = async (): Promise<Status> => {
  const respond = vi.fn();
  fakeBrowser.runtime.onMessage.trigger(
    { options: await optionsStorage.getAll(), type: "sy-status" },
    {} as Browser.runtime.MessageSender,
    respond,
  );

  return respond.mock.calls[0]?.[0];
};

describe("content script", () => {
  beforeEach(() => {
    vi.stubGlobal("location", { pathname: "/", replace: vi.fn() });
  });

  afterEach(() => {
    vi.useRealTimers();
    for (const style of document.querySelectorAll("style")) style.remove();
  });

  it("runs on youtube from the start of the document", () => {
    expect(content.matches).toEqual(["*://*.youtube.com/*"]);
    expect(content.runAt).toBe("document_start");
    expect(content.allFrames).toBe(false);
  });

  it("puts its stylesheet in the page", async () => {
    await start();

    expect(document.querySelector("style")?.textContent).toContain(
      flagOf("homeFeed.removePosts"),
    );
  });

  it("marks the page and its switches", async () => {
    await start();

    await vi.waitFor(() =>
      expect(document.documentElement.getAttribute("data-sy-path")).toBe(
        "home",
      ),
    );
    await vi.waitFor(() => expect(flagged("homeFeed.removePosts")).toBe(true));
  });

  it("hides the short videos of the feed", async () => {
    await start();

    await vi.waitFor(() => expect(hidden()).toHaveLength(1));
    expect(hidden()[0]?.textContent).toContain("0:28");
  });

  it("hides a video that appears later", async () => {
    await start();
    await vi.waitFor(() => expect(hidden()).toHaveLength(1));

    const item = document.createElement("ytd-rich-item-renderer");
    item.innerHTML = `<yt-thumbnail-bottom-overlay-view-model><div class="ytBadgeShapeText">0:09</div></yt-thumbnail-bottom-overlay-view-model>`;
    document.body.append(item);

    await vi.waitFor(() => expect(hidden()).toHaveLength(2));
  });

  it("reveals the videos once the feature is turned off", async () => {
    await start();
    await vi.waitFor(() => expect(hidden()).toHaveLength(1));

    await optionsStorage.set({
      videos: { removeShortVideos: { enabled: false } },
    });

    await vi.waitFor(() => expect(hidden()).toHaveLength(0));
  });

  it("drops every switch once the extension is turned off", async () => {
    await start();
    await vi.waitFor(() => expect(flagged("homeFeed.removePosts")).toBe(true));

    await optionsStorage.set({ enabled: false });

    await vi.waitFor(() => expect(flags()).toEqual(["data-sy-path"]));
  });

  it("does nothing while paused, and picks up once the pause ends", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    await pauseStorage.pause(10 * 60 * 1000);
    await start();
    await vi.waitFor(() => expect(flags()).toEqual(["data-sy-path"]));
    expect(hidden()).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(10 * 60 * 1000);

    expect(flagged("homeFeed.removePosts")).toBe(true);
    expect(hidden()).toHaveLength(1);
  });

  it("picks up at once on resume", async () => {
    await pauseStorage.pause(10 * 60 * 1000);
    await start();
    await vi.waitFor(() => expect(flags()).toEqual(["data-sy-path"]));

    await pauseStorage.clear();

    await vi.waitFor(() => expect(flagged("homeFeed.removePosts")).toBe(true));
  });

  it("reports what it hid", async () => {
    await start();
    await vi.waitFor(() => expect(hidden()).toHaveLength(1));

    expect(await status()).toEqual({
      "homeFeed.removeShelves": { hidden: 2 },
      "homeFeed.removeTopicChips": { hidden: 1 },
      "shorts.removeFromFeeds": { hidden: 1 },
      "videos.removeShortVideos": { hidden: 1, of: 4 },
    });
  });

  it("tells the background how many switches are held back", async () => {
    const sendMessage = vi
      .spyOn(fakeBrowser.runtime, "sendMessage")
      .mockResolvedValue(undefined);
    await start();
    await vi.waitFor(() =>
      expect(sendMessage).toHaveBeenCalledWith({ held: 0, type: "sy-held" }),
    );

    const shelf = document.createElement("ytd-rich-section-renderer");
    shelf.append(
      Object.assign(document.createElement("input"), { name: "search_query" }),
    );
    document.body.append(shelf);
    document.dispatchEvent(
      Object.assign(new Event("animationstart"), { animationName: "sy-held" }),
    );

    await vi.waitFor(() =>
      expect(sendMessage).toHaveBeenLastCalledWith({
        held: 1,
        type: "sy-held",
      }),
    );
  });

  it("redirects a shorts page to the watch page", async () => {
    const replace = vi.fn();
    vi.stubGlobal("location", { pathname: "/shorts/abc123", replace });

    content.main(new ContentScriptContext("test"));

    await vi.waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/watch?v=abc123"),
    );
  });

  it("opens subscriptions in place of the home feed on request", async () => {
    const replace = vi.fn();
    vi.stubGlobal("location", { pathname: "/", replace });

    await start({ homeFeed: { openSubscriptions: true } });

    await vi.waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/feed/subscriptions"),
    );
  });
});
