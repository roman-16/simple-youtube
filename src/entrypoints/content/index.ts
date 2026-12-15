import { defineContentScript } from "#imports";
import { effective, pauseStorage } from "@/options/pause";
import type { Page } from "@/options/schema";
import { type Options, optionsStorage } from "@/options/storage";
import { heldSwitches, provideStatus, reportHeld, type Status } from "@/status";
import { setupNavigation } from "./navigation";
import { DomObserver } from "./observer";
import { currentPage } from "./page";
import {
  applyFlags,
  HELD,
  injectStylesheet,
  measureHidden,
} from "./stylesheet";
import { filtersVideos, hideVideos, measureVideos } from "./videos";

const measure = (options: Options, page: Page): Status => ({
  ...measureHidden(options, page),
  ...measureVideos(options, page),
});

export default defineContentScript({
  matches: ["*://*.youtube.com/*"],
  runAt: "document_start",
  allFrames: false,
  main() {
    let stored: Options | undefined;
    let pausedUntil: number | undefined;
    let resume: ReturnType<typeof setTimeout> | undefined;
    let reported: number | undefined;
    let recount = false;

    injectStylesheet();

    const observer = new DomObserver();
    const options = () => stored && effective(stored, pausedUntil);

    const report = () => {
      const current = options();
      const held = current ? heldSwitches(measure(current, currentPage())) : 0;
      if (held === reported) return;

      reported = held;
      reportHeld(held);
    };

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

      report();
    };

    const navigation = setupNavigation(options, apply);

    provideStatus((asked) => measure(asked, currentPage()));

    document.addEventListener("visibilitychange", apply);

    document.addEventListener("animationstart", (event) => {
      if (event.animationName !== HELD || recount) return;

      recount = true;
      requestAnimationFrame(() => {
        recount = false;
        report();
      });
    });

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
