import { describe, expectTypeOf, it } from "vitest";
import type { DeepPartial } from "@/options/merge";
import type { TimeValue } from "@/options/schema";
import type { Options } from "@/options/storage";

describe("Options", () => {
  it("infers booleans for switches", () => {
    expectTypeOf<Options["enabled"]>().toEqualTypeOf<boolean>();
    expectTypeOf<
      Options["homeFeed"]["removeShelves"]
    >().toEqualTypeOf<boolean>();
    expectTypeOf<
      Options["shorts"]["removeFromFeeds"]["includeSubscriptions"]
    >().toEqualTypeOf<boolean>();
  });

  it("infers a time value for lengths", () => {
    expectTypeOf<
      Options["videos"]["removeShortVideos"]["maxLength"]
    >().toEqualTypeOf<TimeValue>();
  });

  it("infers a number for shares", () => {
    expectTypeOf<
      Options["videos"]["removeWatched"]["threshold"]
    >().toEqualTypeOf<number>();
  });

  it("infers lists of words", () => {
    expectTypeOf<Options["blocked"]["channels"]>().toEqualTypeOf<string[]>();
  });

  it("gives every section an enabled flag", () => {
    expectTypeOf<Options>().toExtend<{
      blocked: { enabled: boolean };
      enabled: boolean;
      homeFeed: { enabled: boolean };
      shorts: { enabled: boolean; removeFromFeeds: { enabled: boolean } };
      videos: { enabled: boolean; removeWatched: { enabled: boolean } };
    }>();
  });

  it("has no unknown members", () => {
    expectTypeOf<Options>().not.toHaveProperty("unknown");
  });
});

describe("DeepPartial<Options>", () => {
  it("makes every level optional", () => {
    expectTypeOf<{
      shorts: { removeFromFeeds: { enabled: boolean } };
    }>().toExtend<DeepPartial<Options>>();
    expectTypeOf<Record<string, never>>().toExtend<DeepPartial<Options>>();
  });
});
