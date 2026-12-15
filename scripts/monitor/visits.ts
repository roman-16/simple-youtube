import type { Kept } from "../../src/options/schema";
import type { Device } from "../youtube";

export type Reading = "channels" | "lengths" | "titles";

export type Visit = {
  device: Device;
  kept: Kept[];
  name: string;
  readings: Reading[];
  switches: string[];
  url: string;
  width?: number;
};

const SITES: Record<Device, string> = {
  desktop: "https://www.youtube.com/",
  phone: "https://m.youtube.com/",
};

const CHANNEL = "@MrBeast";

const SEARCH = "results?search_query=blender";

const SIDEBAR_COLLAPSED = 1024;

const WATCH = "watch?v=aqz-KE-bpKQ";

export const VISITS: Visit[] = [
  {
    device: "desktop",
    kept: ["home", "logo", "pageArea", "searchBox"],
    name: "Home",
    readings: [],
    switches: [
      "shorts.removeFromSidebar",
      "sidebarAndHeader.removeMoreFromYouTube",
      "sidebarAndHeader.removeMusic",
      "sidebarAndHeader.removeVoiceSearch",
    ],
    url: SITES.desktop,
  },
  {
    device: "desktop",
    kept: ["home", "logo", "pageArea", "searchBox"],
    name: "Home, collapsed sidebar",
    readings: [],
    switches: ["shorts.removeFromSidebar"],
    url: SITES.desktop,
    width: SIDEBAR_COLLAPSED,
  },
  {
    device: "desktop",
    kept: ["logo", "pageArea", "player", "searchBox"],
    name: "Watch page",
    readings: ["channels", "lengths", "titles"],
    switches: [
      "videos.removeViewCounts",
      "watchPage.removeComments",
      "watchPage.removeRecommendations",
    ],
    url: `${SITES.desktop}${WATCH}`,
  },
  {
    device: "desktop",
    kept: ["logo", "pageArea", "searchBox"],
    name: "Search",
    readings: ["channels", "titles"],
    switches: ["videos.removeViewCounts"],
    url: `${SITES.desktop}${SEARCH}`,
  },
  {
    device: "desktop",
    kept: ["channelTabs", "logo", "pageArea", "searchBox"],
    name: "Channel",
    readings: [],
    switches: ["shorts.removeFromChannelTabs"],
    url: `${SITES.desktop}${CHANNEL}`,
  },
  {
    device: "phone",
    kept: ["bottomBar", "header"],
    name: "Home",
    readings: [],
    switches: ["shorts.removeFromSidebar"],
    url: SITES.phone,
  },
  {
    device: "phone",
    kept: ["header", "player"],
    name: "Watch page",
    readings: ["channels", "lengths", "titles"],
    switches: ["watchPage.removeComments", "watchPage.removeRecommendations"],
    url: `${SITES.phone}${WATCH}`,
  },
  {
    device: "phone",
    kept: ["header"],
    name: "Search",
    readings: ["channels", "titles"],
    switches: ["videos.removeViewCounts"],
    url: `${SITES.phone}${SEARCH}`,
  },
  {
    device: "phone",
    kept: ["channelTabs", "header"],
    name: "Channel",
    readings: [],
    switches: ["shorts.removeFromChannelTabs"],
    url: `${SITES.phone}${CHANNEL}`,
  },
];
