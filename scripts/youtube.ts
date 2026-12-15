import { type Chrome, type Session, until } from "./chrome";

export type Device = "desktop" | "phone";

type Screen = {
  deviceScaleFactor: number;
  height: number;
  mobile: boolean;
  width: number;
};

const SCREENS: Record<Device, Screen> = {
  desktop: { deviceScaleFactor: 1, height: 1200, mobile: false, width: 1440 },
  phone: { deviceScaleFactor: 2, height: 915, mobile: true, width: 412 },
};

const MINUTE = 600;

const identity = (agent: string, device: Device) => {
  if (device === "desktop") return agent.replace("HeadlessChrome", "Chrome");

  const [, version = ""] = /Chrome\/([\d.]+)/.exec(agent) ?? [];

  return `Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version} Mobile Safari/537.36`;
};

export const welcome = async (page: Session) => {
  for (const [name, value] of [
    ["PREF", "hl=en"],
    ["SOCS", "CAI"],
  ])
    await page.call("Network.setCookie", {
      domain: ".youtube.com",
      name,
      path: "/",
      secure: true,
      value,
    });
};

export const browse = async (
  chrome: Chrome,
  device: Device = "desktop",
  width = SCREENS[device].width,
) => {
  const page = await chrome.page("about:blank");
  const agent = await page.evaluate<string>("navigator.userAgent");
  await page.call("Network.enable");
  await page.call("Network.setUserAgentOverride", {
    acceptLanguage: "en-US",
    userAgent: identity(agent, device),
  });
  await welcome(page);
  await page.call("Emulation.setDeviceMetricsOverride", {
    ...SCREENS[device],
    width,
  });
  await page.call("Emulation.setTouchEmulationEnabled", {
    enabled: device === "phone",
  });
  await page.call("Page.enable");

  return page;
};

export const arrive = async (page: Session, url: string) => {
  await page.call("Page.navigate", { url });
  if (await until(page, "document.querySelector('ytd-app, ytm-app')", MINUTE))
    return;

  if (await page.evaluate<boolean>("location.host.startsWith('consent.')"))
    throw new Error("YouTube showed its cookie consent page");
  throw new Error(`YouTube showed nothing at ${url}`);
};
