import { browser } from "#imports";

const KEY = "pausedUntil";

const read = (stored: unknown): number | undefined =>
  typeof stored === "number" && stored > Date.now() ? stored : undefined;

export const pauseStorage = {
  clear: (): Promise<void> => browser.storage.local.remove(KEY),

  get: async (): Promise<number | undefined> => {
    const result = await browser.storage.local.get(KEY);
    return read(result[KEY]);
  },

  pause: (duration: number): Promise<void> =>
    browser.storage.local.set({ [KEY]: Date.now() + duration }),

  watch: (callback: (until: number | undefined) => void): (() => void) => {
    const listener = (
      changes: Record<string, { newValue?: unknown }>,
      area: string,
    ) => {
      if (area !== "local" || !(KEY in changes)) return;
      callback(read(changes[KEY]?.newValue));
    };

    browser.storage.onChanged.addListener(listener);
    return () => browser.storage.onChanged.removeListener(listener);
  },
};

export const effective = <T extends { enabled: boolean }>(
  options: T,
  pausedUntil: number | undefined,
): T =>
  pausedUntil !== undefined && pausedUntil > Date.now()
    ? { ...options, enabled: false }
    : options;
