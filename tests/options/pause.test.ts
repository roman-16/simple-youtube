import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { effective, pauseStorage } from "@/options/pause";

const NOW = new Date("2026-12-03T12:30:00+01:00").getTime();
const MINUTE = 60 * 1000;

describe("pauseStorage", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("is not paused at first", async () => {
    expect(await pauseStorage.get()).toBeUndefined();
  });

  it("pauses from now on this browser only", async () => {
    await pauseStorage.pause(10 * MINUTE);

    expect(await pauseStorage.get()).toBe(NOW + 10 * MINUTE);
    expect(await fakeBrowser.storage.sync.get("pausedUntil")).toEqual({});
  });

  it("restarts the time when paused again", async () => {
    await pauseStorage.pause(60 * MINUTE);
    vi.setSystemTime(NOW + 5 * MINUTE);

    await pauseStorage.pause(10 * MINUTE);

    expect(await pauseStorage.get()).toBe(NOW + 15 * MINUTE);
  });

  it("forgets a pause that is over", async () => {
    await pauseStorage.pause(10 * MINUTE);
    vi.setSystemTime(NOW + 10 * MINUTE);

    expect(await pauseStorage.get()).toBeUndefined();
  });

  it("resumes", async () => {
    await pauseStorage.pause(10 * MINUTE);

    await pauseStorage.clear();

    expect(await pauseStorage.get()).toBeUndefined();
  });

  it("reports each change", async () => {
    const listener = vi.fn();
    const dispose = pauseStorage.watch(listener);

    await pauseStorage.pause(10 * MINUTE);
    await pauseStorage.clear();
    dispose();
    await pauseStorage.pause(10 * MINUTE);

    expect(listener.mock.calls).toEqual([[NOW + 10 * MINUTE], [undefined]]);
  });
});

describe("effective", () => {
  it("turns the options off while paused", () => {
    expect(effective({ enabled: true }, Date.now() + MINUTE)).toEqual({
      enabled: false,
    });
  });

  it("leaves them be otherwise", () => {
    const options = { enabled: true };

    expect(effective(options, undefined)).toBe(options);
    expect(effective(options, Date.now() - MINUTE)).toBe(options);
  });
});
