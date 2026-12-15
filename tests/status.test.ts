import { describe, expect, it, vi } from "vitest";
import type { Browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { defaults } from "@/options/defaults";
import {
  type Held,
  heldSwitches,
  onHeld,
  provideStatus,
  reportHeld,
  requestStatus,
  type Status,
} from "@/status";

const status: Status = {
  "homeFeed.removeShelves": { hidden: 2 },
  "videos.removeShortVideos": { hidden: 3, of: 12 },
};

const REQUEST = { options: defaults, type: "sy-status" };

const sender = {} as Browser.runtime.MessageSender;

const ask = (message: unknown) => {
  const respond = vi.fn();
  fakeBrowser.runtime.onMessage.trigger(message, sender, respond);

  return respond;
};

describe("provideStatus", () => {
  it("answers with a measurement of the options it was asked about", () => {
    const measure = vi.fn(() => status);
    provideStatus(measure);

    expect(ask(REQUEST)).toHaveBeenCalledWith(status);
    expect(measure).toHaveBeenCalledWith(defaults);
  });

  it("measures on every request", () => {
    const measure = vi.fn(() => status);
    provideStatus(measure);

    ask(REQUEST);
    ask(REQUEST);

    expect(measure).toHaveBeenCalledTimes(2);
  });

  it("ignores other messages", () => {
    const measure = vi.fn(() => status);
    provideStatus(measure);

    expect(ask("something-else")).not.toHaveBeenCalled();
    expect(measure).not.toHaveBeenCalled();
  });
});

const activeTab = async (url: string) => {
  const window = await fakeBrowser.windows.create({ focused: true });

  return fakeBrowser.tabs.create({ active: true, url, windowId: window?.id });
};

describe("requestStatus", () => {
  it("asks the active tab", async () => {
    const tab = await activeTab("https://www.youtube.com/");
    const sendMessage = vi
      .spyOn(fakeBrowser.tabs, "sendMessage")
      .mockImplementation(async () => status);

    expect(await requestStatus(defaults)).toEqual(status);
    expect(sendMessage).toHaveBeenCalledWith(tab.id, REQUEST);
  });

  it("reports nothing when the page cannot answer", async () => {
    await activeTab("https://example.com/");
    vi.spyOn(fakeBrowser.tabs, "sendMessage").mockRejectedValue(
      new Error("no receiver"),
    );

    expect(await requestStatus(defaults)).toBeUndefined();
  });

  it("reports nothing without a tab to ask", async () => {
    await fakeBrowser.windows.create({ focused: true });

    expect(await requestStatus(defaults)).toBeUndefined();
  });
});

describe("heldSwitches", () => {
  it("counts the switches YouTube's changes hold back", () => {
    const held: Held = { count: 1, kept: [], page: "home", structure: "" };

    expect(
      heldSwitches({
        "homeFeed.removePosts": { held: { ...held, count: 2 }, hidden: 1 },
        "homeFeed.removeShelves": { hidden: 2 },
        "sidebarAndHeader.removeMusic": { held, hidden: 0 },
      }),
    ).toBe(2);
  });
});

describe("reportHeld", () => {
  it("tells the background how many switches are held back on its tab", async () => {
    const listener = vi.fn();
    onHeld(listener);
    const sendMessage = vi
      .spyOn(fakeBrowser.runtime, "sendMessage")
      .mockImplementation(async (message) => {
        fakeBrowser.runtime.onMessage.trigger(
          message,
          { tab: { id: 7 } } as Browser.runtime.MessageSender,
          vi.fn(),
        );
      });

    await reportHeld(2);

    expect(sendMessage).toHaveBeenCalledWith({ held: 2, type: "sy-held" });
    expect(listener).toHaveBeenCalledWith(2, 7);
  });

  it("stays quiet when nothing listens", async () => {
    vi.spyOn(fakeBrowser.runtime, "sendMessage").mockRejectedValue(
      new Error("no receiver"),
    );

    await expect(reportHeld(1)).resolves.toBeUndefined();
  });

  it("ignores reports from outside a tab, and other messages", () => {
    const listener = vi.fn();
    onHeld(listener);

    ask({ held: 1, type: "sy-held" });
    fakeBrowser.runtime.onMessage.trigger(
      REQUEST,
      { tab: { id: 7 } } as Browser.runtime.MessageSender,
      vi.fn(),
    );

    expect(listener).not.toHaveBeenCalled();
  });
});
