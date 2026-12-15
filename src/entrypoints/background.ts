import { browser, defineBackground } from "#imports";
import { onHeld } from "@/status";

export default defineBackground(() => {
  const { name } = browser.runtime.getManifest();

  onHeld((held, tabId) => {
    browser.action.setBadgeText({ tabId, text: held > 0 ? "!" : "" });
    browser.action.setTitle({
      tabId,
      title: held > 0 ? `${name}: YouTube changed part of this page` : name,
    });
  });
});
