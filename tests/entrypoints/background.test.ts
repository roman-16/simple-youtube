import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";
import background from "@/entrypoints/background";

const report = (held: number, tab = 3) =>
  fakeBrowser.runtime.onMessage.trigger(
    { held, type: "sy-held" },
    { tab: { id: tab } } as Browser.runtime.MessageSender,
    vi.fn(),
  );

const shown = async (tabId = 3) => ({
  text: await fakeBrowser.action.getBadgeText({ tabId }),
  title: await fakeBrowser.action.getTitle({ tabId }),
});

describe("background", () => {
  beforeEach(() => {
    vi.spyOn(fakeBrowser.runtime, "getManifest").mockReturnValue({
      manifest_version: 3,
      name: "Simple YouTube",
      version: "1.0.0",
    });
    background.main();
  });

  it("marks the icon of a tab where a switch is held back", async () => {
    await report(2);

    expect(await shown()).toEqual({
      text: "!",
      title: "Simple YouTube: YouTube changed part of this page",
    });
  });

  it("clears the mark once nothing is held back", async () => {
    await report(1);
    await report(0);

    expect(await shown()).toEqual({ text: "", title: "Simple YouTube" });
  });

  it("marks only the tab that reported", async () => {
    await report(1, 3);

    expect((await shown(4)).text).toBe("");
  });
});
