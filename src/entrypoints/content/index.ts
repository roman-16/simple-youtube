import { defineContentScript } from "#imports";
import { effective, pauseStorage } from "@/options/pause";
import { type Options, optionsStorage } from "@/options/storage";
import { provideStatus } from "@/status";
import { setupNavigation } from "./navigation";
import { DomObserver } from "./observer";
import { currentPage } from "./page";
import { applyFlags, injectStylesheet, measureHidden } from "./stylesheet";
import { filtersVideos, hideVideos, measureVideos } from "./videos";

export default defineContentScript({
  matches: ["*://*.youtube.com/*"],
  runAt: "document_start",
  allFrames: false,
  main() {
    let stored: Options | undefined;
    let pausedUntil: number | undefined;
    let resume: ReturnType<typeof setTimeout> | undefined;

    injectStylesheet();

    const observer = new DomObserver();
    const options = () => stored && effective(stored, pausedUntil);

    const apply = () => {
      const current = options();
      if (!current) return;

      const page = currentPage();
      applyFlags(current);
      navigation.update();

      const hide = () => hideVideos(current, currentPage());
      hide();
      observer.set(filtersVideos(current, page) ? [hide] : []);

      clearTimeout(resume);
      if (pausedUntil !== undefined && pausedUntil > Date.now())
        resume = setTimeout(apply, pausedUntil - Date.now());
    };

    const navigation = setupNavigation(options, apply);

    provideStatus((asked) => {
      const page = currentPage();

      return {
        ...Object.fromEntries(
          Object.entries(measureHidden(asked, page)).map(([key, hidden]) => [
            key,
            { hidden },
          ]),
        ),
        ...measureVideos(asked, page),
      };
    });

    document.addEventListener("visibilitychange", apply);

    Promise.all([optionsStorage.getAll(), pauseStorage.get()]).then(
      ([options, until]) => {
        stored = options;
        pausedUntil = until;
        apply();
      },
    );

    optionsStorage.watch((next) => {
      stored = next;
      apply();
    });

    pauseStorage.watch((until) => {
      pausedUntil = until;
      apply();
    });
  },
});
