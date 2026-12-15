import { defineConfig } from "wxt";
import { latest, read } from "./scripts/changelog";

export const FIREFOX_ADDON = "roman@lerchster.dev";

export default defineConfig({
  srcDir: "src",
  publicDir: "src/public",
  manifestVersion: 3,
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "Simple YouTube",
    permissions: ["storage"],
    version: latest(read()).version,
    host_permissions: ["*://*.youtube.com/*"],
    icons: {
      16: "icons/16.png",
      32: "icons/32.png",
      48: "icons/48.png",
      96: "icons/96.png",
      128: "icons/128.png",
    },
    browser_specific_settings: {
      gecko: {
        id: FIREFOX_ADDON,
        data_collection_permissions: {
          required: ["none"],
        },
      },
      gecko_android: {},
    },
  },
  zip: {
    artifactTemplate: "{{browser}}-extension.zip",
    sourcesTemplate: "sources.zip",
  },
  webExt: {
    startUrls: ["https://youtube.com"],
  },
});
