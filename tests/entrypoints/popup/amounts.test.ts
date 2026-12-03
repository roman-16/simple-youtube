import { describe, expect, it } from "vitest";
import {
  formatDuration,
  formatPercent,
  parseDuration,
  parsePercent,
} from "@/entrypoints/popup/amounts";

describe("durations", () => {
  it.each([
    [{ hours: 0, minutes: 1, seconds: 0 }, "1:00"],
    [{ hours: 0, minutes: 0, seconds: 5 }, "0:05"],
    [{ hours: 1, minutes: 2, seconds: 3 }, "1:02:03"],
  ])("writes %o as %s", (value, text) => {
    expect(formatDuration(value)).toBe(text);
  });

  it.each([
    ["1:30", { hours: 0, minutes: 1, seconds: 30 }],
    [" 2:00 ", { hours: 0, minutes: 2, seconds: 0 }],
    ["1:02:03", { hours: 1, minutes: 2, seconds: 3 }],
    ["90:00", { hours: 1, minutes: 30, seconds: 0 }],
  ])("reads %s", (text, value) => {
    expect(parseDuration(text)).toEqual(value);
  });

  it.each(["", "1", "1:5", "1:60", "a:00", "1:00:00:00"])(
    "refuses %s",
    (text) => {
      expect(parseDuration(text)).toBeNull();
    },
  );
});

describe("percentages", () => {
  it("writes a share with its unit", () => {
    expect(formatPercent(90)).toBe("90\u00a0%");
  });

  it.each([
    ["90", 90],
    ["90%", 90],
    ["75 %", 75],
    [" 1 ", 1],
    ["100", 100],
    ["90\u00a0%", 90],
  ])("reads %s", (text, value) => {
    expect(parsePercent(text)).toBe(value);
  });

  it.each(["", "0", "101", "-5", "9.5", "half"])("refuses %s", (text) => {
    expect(parsePercent(text)).toBeNull();
  });
});
