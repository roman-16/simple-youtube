import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Actions } from "@/entrypoints/popup/Actions";
import { defaults } from "@/options/defaults";
import { type DeepPartial, deepMerge } from "@/options/merge";
import { pauseStorage } from "@/options/pause";
import { presets } from "@/options/presets";
import type { Options } from "@/options/storage";

const custom = deepMerge(defaults, {
  homeFeed: { removePosts: false },
  videos: {
    removeShortVideos: { maxLength: { hours: 0, minutes: 5, seconds: 0 } },
  },
});

let stored: Options;

const Popup = ({ initial }: { initial: Options }) => {
  const [options, setOptions] = useState(initial);
  stored = options;
  const update = async (patch: DeepPartial<Options>) =>
    setOptions((current) => deepMerge(current, patch));

  return (
    <>
      <Actions options={options} update={update} />
      <button
        type="button"
        onClick={() => update({ shorts: { removeFromSidebar: false } })}
      >
        Change something else
      </button>
      <button
        type="button"
        onClick={() => setOptions((current) => structuredClone(current))}
      >
        Echo from storage
      </button>
    </>
  );
};

const mount = (initial = custom) => render(<Popup initial={initial} />);

const choose = (label: string) => {
  fireEvent.click(screen.getByRole("button", { name: "More" }));
  fireEvent.click(screen.getByRole("menuitem", { name: label }));
};

const undo = () => screen.queryByRole("button", { name: "Undo" });

describe("Actions", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("offers the pauses, then every preset", () => {
    mount();

    fireEvent.click(screen.getByRole("button", { name: "More" }));

    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual([
      "Pause for 10 minutes",
      "Pause for 1 hour",
      "Reset to recommended",
      "Turn everything on",
      "Turn everything off",
    ]);
    expect(screen.getAllByRole("separator")).toHaveLength(1);
  });

  it("offers no pause while the extension is off", () => {
    mount(deepMerge(custom, { enabled: false }));

    fireEvent.click(screen.getByRole("button", { name: "More" }));

    expect(screen.queryByRole("menuitem", { name: /^Pause/ })).toBeNull();
    expect(screen.queryByRole("separator")).toBeNull();
  });

  it.each([
    ["Pause for 10 minutes", 10],
    ["Pause for 1 hour", 60],
  ])("%s", async (label, minutes) => {
    const pause = vi.spyOn(pauseStorage, "pause");
    mount();

    choose(label);

    expect(pause).toHaveBeenCalledWith(minutes * 60 * 1000);
  });

  it.each(presets)("applies $label", ({ label, options }) => {
    mount();

    choose(label);

    expect(stored).toEqual(deepMerge(custom, options));
  });

  it.each(presets)("says $receipt and offers to undo", ({ label, receipt }) => {
    mount();

    choose(label);

    expect(screen.getByRole("status").textContent).toBe(`${receipt}Undo`);
  });

  it("puts every setting back on undo", () => {
    mount();
    choose("Reset to recommended");
    expect(stored).toEqual(defaults);

    fireEvent.click(undo() as HTMLElement);

    expect(stored).toEqual(custom);
    expect(undo()).toBeNull();
  });

  it("says nothing when the preset changes nothing", () => {
    mount(defaults);

    choose("Reset to recommended");

    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("withdraws the offer after eight seconds", () => {
    vi.useFakeTimers();
    mount();
    choose("Turn everything off");

    act(() => {
      vi.advanceTimersByTime(7999);
    });
    expect(undo()).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(undo()).toBeNull();
  });

  it("keeps the offer when the options come back from storage as copies", () => {
    mount();
    choose("Turn everything off");

    act(() => {
      fireEvent.click(
        screen.getByRole("button", { name: "Echo from storage" }),
      );
    });

    expect(undo()).not.toBeNull();
  });

  it("withdraws the offer once something else changes", () => {
    mount();
    choose("Turn everything on");

    fireEvent.click(
      screen.getByRole("button", { name: "Change something else" }),
    );

    expect(undo()).toBeNull();
    expect(stored.shorts.removeFromSidebar).toBe(false);
  });

  it("undoes only the latest of two presets", () => {
    mount();
    choose("Turn everything on");
    const afterFirst = stored;

    choose("Turn everything off");
    fireEvent.click(undo() as HTMLElement);

    expect(stored).toEqual(afterFirst);
  });
});
