import { browser } from "#imports";
import type { Kept, Page } from "@/options/schema";
import type { Options } from "@/options/storage";

export type Held = {
  count: number;
  kept: Kept[];
  page: Page;
  structure: string;
};

export type Count = { held?: Held; hidden: number; of?: number };

export type Status = Record<string, Count>;

type Request = { options: Options; type: "sy-status" };

type HeldReport = { held: number; type: "sy-held" };

const request = (options: Options): Request => ({
  options,
  type: "sy-status",
});

const isRequest = (message: unknown): message is Request =>
  (message as Request | undefined)?.type === "sy-status";

const isHeldReport = (message: unknown): message is HeldReport =>
  (message as HeldReport | undefined)?.type === "sy-held";

export const provideStatus = (measure: (options: Options) => Status) => {
  browser.runtime.onMessage.addListener((message, _sender, respond) => {
    if (!isRequest(message)) return;

    respond(measure(message.options));
  });
};

export const requestStatus = async (
  options: Options,
): Promise<Status | undefined> => {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return undefined;

  try {
    return await browser.tabs.sendMessage(tab.id, request(options));
  } catch {
    return undefined;
  }
};

export const heldSwitches = (status: Status) =>
  Object.values(status).filter((count) => count.held).length;

export const reportHeld = (held: number) =>
  browser.runtime
    .sendMessage({ held, type: "sy-held" } satisfies HeldReport)
    .catch(() => undefined);

export const onHeld = (listener: (held: number, tabId: number) => void) => {
  browser.runtime.onMessage.addListener((message, sender) => {
    const tabId = sender.tab?.id;
    if (!isHeldReport(message) || tabId === undefined) return;

    listener(message.held, tabId);
  });
};
