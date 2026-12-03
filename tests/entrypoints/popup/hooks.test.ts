import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { useDevice } from "@/entrypoints/popup/useDevice";
import { useStatus } from "@/entrypoints/popup/useStatus";
import { defaults } from "@/options/defaults";
import * as status from "@/status";

describe("useDevice", () => {
  it("is a phone on Android", async () => {
    vi.spyOn(fakeBrowser.runtime, "getPlatformInfo").mockResolvedValue({
      os: "android",
    } as never);

    const { result } = renderHook(() => useDevice());

    await waitFor(() => expect(result.current).toBe("phone"));
  });

  it("is a desktop anywhere else", async () => {
    vi.spyOn(fakeBrowser.runtime, "getPlatformInfo").mockResolvedValue({
      os: "linux",
    } as never);

    const { result } = renderHook(() => useDevice());

    await waitFor(() => expect(result.current).toBe("desktop"));
  });

  it("is a desktop when the browser cannot say", async () => {
    const { result } = renderHook(() => useDevice());

    await waitFor(() => expect(result.current).toBe("desktop"));
  });
});

describe("useStatus", () => {
  it("asks the open tab about the options shown", async () => {
    const request = vi
      .spyOn(status, "requestStatus")
      .mockResolvedValue({ "homeFeed.removeShelves": { hidden: 2 } });

    const { result } = renderHook(() => useStatus(defaults));

    await waitFor(() =>
      expect(result.current).toEqual({
        "homeFeed.removeShelves": { hidden: 2 },
      }),
    );
    expect(request).toHaveBeenCalledWith(defaults);
  });

  it("knows nothing when the tab cannot answer", async () => {
    vi.spyOn(status, "requestStatus").mockResolvedValue(undefined);

    const { result } = renderHook(() => useStatus(defaults));

    await waitFor(() => expect(result.current).toEqual({}));
  });
});
