import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { App } from "@/entrypoints/popup/App";
import { pauseStorage } from "@/options/pause";
import { optionsStorage } from "@/options/storage";

const loaded = () => screen.findByRole("heading", { name: "Simple YouTube" });

const box = (label: string) => screen.getByLabelText<HTMLInputElement>(label);

const menu = () =>
  fireEvent.click(screen.getByRole("button", { name: "More" }));

describe("App", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders nothing until the options are loaded", () => {
    const { container } = render(<App />);

    expect(container.firstChild).toBeNull();
  });

  it("shows its name, its switch, its menu and the groups", async () => {
    render(<App />);
    await loaded();

    expect(box("Enabled").checked).toBe(true);
    expect(screen.getByRole("button", { name: "More" })).toBeDefined();
    for (const label of [
      "Home feed",
      "Watch page",
      "Videos",
      "Blocked",
      "Shorts",
    ])
      expect(box(label).checked).toBe(true);
  });

  it("reflects the stored options", async () => {
    await optionsStorage.set({ shorts: { enabled: false } });

    render(<App />);
    await loaded();

    expect(box("Shorts").checked).toBe(false);
    expect(box("Home feed").checked).toBe(true);
  });

  it("persists a toggled row", async () => {
    render(<App />);
    await loaded();
    fireEvent.click(screen.getByRole("button", { name: /^Home feed / }));

    fireEvent.click(box("Remove shelves"));

    await waitFor(async () =>
      expect((await optionsStorage.getAll()).homeFeed.removeShelves).toBe(
        false,
      ),
    );
    await waitFor(() => expect(box("Remove shelves").checked).toBe(false));
  });

  it("persists the extension's switch and locks the groups", async () => {
    render(<App />);
    await loaded();

    fireEvent.click(box("Enabled"));

    await waitFor(async () =>
      expect((await optionsStorage.getAll()).enabled).toBe(false),
    );
    await waitFor(() => expect(box("Shorts").disabled).toBe(true));
  });

  it("persists a preset and takes it back on undo", async () => {
    render(<App />);
    await loaded();
    menu();

    fireEvent.click(
      screen.getByRole("menuitem", { name: "Turn everything off" }),
    );

    await waitFor(() => expect(box("Enabled").checked).toBe(false));
    expect((await optionsStorage.getAll()).shorts.enabled).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Undo" }));

    await waitFor(() => expect(box("Enabled").checked).toBe(true));
    expect((await optionsStorage.getAll()).shorts.enabled).toBe(true);
  });

  it("pauses, says until when, and locks the groups", async () => {
    vi.useFakeTimers({
      now: new Date(2026, 11, 3, 12, 30),
      shouldAdvanceTime: true,
      toFake: ["Date"],
    });
    render(<App />);
    await loaded();
    menu();

    fireEvent.click(
      screen.getByRole("menuitem", { name: "Pause for 10 minutes" }),
    );

    const clock = new Intl.DateTimeFormat(undefined, { timeStyle: "short" });
    await screen.findByText(
      `Paused until ${clock.format(new Date(2026, 11, 3, 12, 40))}`,
    );
    expect(box("Shorts").disabled).toBe(true);
    expect(box("Enabled").checked).toBe(true);
  });

  it("resumes from the banner", async () => {
    await pauseStorage.pause(10 * 60 * 1000);
    render(<App />);
    await screen.findByText(/^Paused until/);

    fireEvent.click(screen.getByRole("button", { name: "Resume" }));

    await waitFor(() => expect(screen.queryByText(/^Paused until/)).toBeNull());
    expect(await pauseStorage.get()).toBeUndefined();
    expect(box("Shorts").disabled).toBe(false);
  });

  it("drops the banner once the pause is over", async () => {
    vi.useFakeTimers({
      shouldAdvanceTime: true,
      toFake: ["Date", "setTimeout", "clearTimeout"],
    });
    await pauseStorage.pause(60 * 1000);
    render(<App />);
    await screen.findByText(/^Paused until/);

    await act(() => vi.advanceTimersByTimeAsync(60 * 1000));

    expect(screen.queryByText(/^Paused until/)).toBeNull();
  });

  it("shows no pause while the extension is off", async () => {
    await optionsStorage.set({ enabled: false });
    await pauseStorage.pause(10 * 60 * 1000);

    render(<App />);
    await loaded();

    expect(screen.queryByText(/^Paused until/)).toBeNull();
  });

  it("shows on a phone only what acts there", async () => {
    vi.spyOn(fakeBrowser.runtime, "getPlatformInfo").mockResolvedValue({
      arch: "arm",
      nacl_arch: "arm",
      os: "android",
    } as never);

    render(<App />);
    await loaded();

    expect(screen.queryByLabelText("Sidebar and header")).toBeNull();
    expect(box("Watch page")).toBeDefined();
  });
});
