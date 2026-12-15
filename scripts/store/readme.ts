import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import packageJson from "../../package.json";
import { defaults } from "../../src/options/defaults";
import { type DeepPartial, deepMerge } from "../../src/options/merge";
import { presets } from "../../src/options/presets";
import type { Options } from "../../src/options/types";
import { type Chrome, launch, type Session } from "./chrome";
import { SHOTS } from "./listing";
import {
  type Canvas,
  capturePopup,
  compose,
  frame,
  type Scheme,
  STORE,
  scheme,
  stylesheet,
  until,
  wait,
} from "./pictures";

const ASSETS = ".github/assets";

const EXTENSION = resolve(".output/chrome-mv3");

const SCHEMES: Scheme[] = ["dark", "light"];

const WATCH = "https://www.youtube.com/watch?v=";

const FILMS = ["aqz-KE-bpKQ", "eRsGyueVLvQ", "WhWc3b3KhnY"];

const VIEWING = 25_000;

const MOMENT = 160;

const VIEWPORT: Canvas = { height: 1200, width: 1440 };

const PAIR: Canvas = { height: 560, width: 1280 };

const SOCIAL: Canvas = { height: 640, width: 1280 };

const MINUTE = 600;

const LOADS = 8;

const VIDEO = "#movie_player video";

const READY = `!document.querySelector('#movie_player.ad-showing') && document.querySelector('${VIDEO}')?.readyState >= 2`;

type Scene = {
  history: boolean;
  name: string;
  shorts: string;
  url: string;
  video: boolean;
};

const SCENES: Scene[] = [
  {
    history: false,
    name: "watch-page",
    shorts: "#secondary ytm-shorts-lockup-view-model",
    url: `${WATCH}${FILMS[0]}&t=${MOMENT}s`,
    video: true,
  },
  {
    history: true,
    name: "home",
    shorts: "ytd-browse ytm-shorts-lockup-view-model",
    url: "https://www.youtube.com/",
    video: false,
  },
];

const PLAYER_CHROME = `
.ytp-chrome-top, .ytp-chrome-bottom, .ytp-gradient-top, .ytp-gradient-bottom,
.ytp-pause-overlay-container, .ytp-bezel, .ytp-spinner, .ytp-tooltip,
.ytp-paid-content-overlay, .ytp-cards-teaser, .ytp-ce-element,
.ytp-large-play-button, .ytp-unmute,
ytd-popup-container, tp-yt-iron-overlay-backdrop {
  display: none !important;
}`;

const STRANGERS = `
ytd-rich-item-renderer, yt-lockup-view-model, ytm-shorts-lockup-view-model,
ytd-compact-video-renderer, ytd-ad-slot-renderer, ytd-comment-thread-renderer,
#masthead-ad {
  filter: blur(7px) !important;
}`;

const OTHER_CHANNELS =
  "ytd-browse #contents img, #secondary img, #comments #contents img";

const everythingOff = presets.find(({ id }) => id === "none")?.options ?? {};

const configure = (settings: Session, options: DeepPartial<Options>) =>
  settings.evaluate(
    `chrome.storage.sync.set({ options: ${JSON.stringify(deepMerge(defaults, options))} })`,
  );

const inject = (page: Session, css: string) =>
  page.evaluate(`(() => {
    const style = document.createElement("style");
    style.textContent = ${JSON.stringify(css)};
    document.head.append(style);
  })()`);

const visible = (selector: string) =>
  `[...document.querySelectorAll(${JSON.stringify(selector)})].some((element) => element.getClientRects().length > 0)`;

const blurred = (selector: string) =>
  `[...document.querySelectorAll(${JSON.stringify(selector)})]
    .filter((element) => element.getClientRects().length > 0)
    .every((element) => {
      for (let node = element; node; node = node.parentElement)
        if (getComputedStyle(node).filter.includes("blur")) return true;
      return false;
    })`;

const play = (page: Session, ms: number) =>
  page.call("Runtime.evaluate", {
    awaitPromise: true,
    expression: `(async () => {
      const video = document.querySelector("${VIDEO}");
      await video.play();
      await new Promise((done) => setTimeout(done, ${ms}));
      video.pause();
    })()`,
    userGesture: true,
  });

const welcome = async (page: Session) => {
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

const browse = async (chrome: Chrome, colors: Scheme) => {
  const page = await chrome.page("about:blank");
  const agent = await page.evaluate<string>("navigator.userAgent");
  await page.call("Network.enable");
  await page.call("Network.setUserAgentOverride", {
    acceptLanguage: "en-US",
    userAgent: agent.replace("HeadlessChrome", "Chrome"),
  });
  await welcome(page);
  await page.call("Emulation.setDeviceMetricsOverride", {
    deviceScaleFactor: 1,
    height: VIEWPORT.height,
    mobile: false,
    width: VIEWPORT.width,
  });
  await scheme(page, colors);
  await page.call("Page.enable");

  return page;
};

const arrive = async (page: Session, url: string) => {
  await page.call("Page.navigate", { url });
  if (!(await until(page, "document.querySelector('ytd-app')", MINUTE))) {
    if (await page.evaluate<boolean>("location.host.startsWith('consent.')"))
      throw new Error("YouTube showed its cookie consent page");
    throw new Error(`YouTube showed nothing at ${url}`);
  }
  if (
    await page.evaluate<boolean>(
      visible("yt-playability-error-supported-renderers"),
    )
  )
    throw new Error("YouTube asked to sign in before playing a video");
};

const watchFilms = async (chrome: Chrome) => {
  const page = await browse(chrome, "dark");
  for (const film of FILMS) {
    await arrive(page, `${WATCH}${film}`);
    await until(page, `document.querySelector('${VIDEO}')`, MINUTE);
    await play(page, VIEWING).catch(() => wait(VIEWING));
  }
  await page.call("Page.close");
};

const stage = async (page: Session, scene: Scene) => {
  for (let loads = 0; loads < LOADS; loads++) {
    if (!scene.history) {
      await page.call("Network.clearBrowserCookies");
      await welcome(page);
    }
    await arrive(page, scene.url);
    if (scene.video && !(await until(page, READY, MINUTE / 3))) continue;
    if (await until(page, visible(scene.shorts), 100)) return;
  }

  throw new Error(
    `YouTube showed no Shorts on the ${scene.name} in ${LOADS} loads`,
  );
};

const prepare = async (page: Session, scene: Scene) => {
  if (scene.video) {
    await wait(3000);
    await until(page, "document.readyState === 'complete'");
    await play(page, 1500);
    await inject(page, PLAYER_CHROME);
    await page.evaluate("window.scrollTo(0, document.body.scrollHeight)");
    await until(page, "document.querySelector('ytd-comment-thread-renderer')");
  }
  await inject(page, STRANGERS);
  await page.evaluate("window.scrollTo(0, 0)");
  await wait(1500);

  if (!(await page.evaluate<boolean>(blurred(OTHER_CHANNELS))))
    throw new Error(
      `Pictures from other channels on the ${scene.name} escaped the blur`,
    );
};

const capture = async (page: Session) => {
  await wait(500);
  const { data } = await page.call<{ data: string }>("Page.captureScreenshot", {
    format: "png",
  });

  return data;
};

const beforeAndAfter = async (
  chrome: Chrome,
  settings: Session,
  scene: Scene,
  colors: Scheme,
) => {
  await configure(settings, everythingOff);
  const page = await browse(chrome, colors);
  await stage(page, scene);
  await prepare(page, scene);
  const before = await capture(page);

  await configure(settings, {});
  if (!(await until(page, `!(${visible(scene.shorts)})`)))
    throw new Error(
      `Shorts still show on the ${scene.name} with the recommended settings`,
    );
  const after = await capture(page);
  await page.call("Page.close");

  return pair(before, after);
};

const pair = (before: string, after: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
${stylesheet()}
html, body { width: ${PAIR.width}px; height: ${PAIR.height}px; overflow: hidden; background: transparent; }
body { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-content: center; }
figure { margin: 0; display: grid; gap: 12px; }
figcaption { font-size: 26px; font-weight: 600; color: var(--text-strong); }
img {
  width: 100%;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
}
</style>
</head>
<body>
<figure><figcaption>Before</figcaption><img alt="" src="data:image/png;base64,${before}"></figure>
<figure><figcaption>After</figcaption><img alt="" src="data:image/png;base64,${after}"></figure>
</body>
</html>`;

const [headline = "", summary = ""] = packageJson.description.split(": ");

const chrome = await launch();

try {
  mkdirSync(ASSETS, { recursive: true });
  const id = await chrome.extension(EXTENSION);
  const settings = await chrome.page(`chrome-extension://${id}/popup.html`);
  await until(settings, "document.querySelector('.group')");

  for (const colors of SCHEMES)
    for (const [index, shot] of SHOTS.entries()) {
      const popup = await capturePopup(chrome, id, shot, colors);
      writeFileSync(
        `${ASSETS}/screenshot-${index + 1}-${colors}.png`,
        await compose(chrome, frame(shot.caption, popup), STORE, colors),
      );
    }

  for (const scene of SCENES) {
    if (scene.history) await watchFilms(chrome);
    for (const colors of SCHEMES)
      writeFileSync(
        `${ASSETS}/${scene.name}-${colors}.webp`,
        await compose(
          chrome,
          await beforeAndAfter(chrome, settings, scene, colors),
          PAIR,
          colors,
          {
            density: 2,
            output: { format: "webp", quality: 90 },
            transparent: true,
          },
        ),
      );
  }

  const [first] = SHOTS;
  if (first)
    writeFileSync(
      `${ASSETS}/social.png`,
      await compose(
        chrome,
        frame(
          headline,
          await capturePopup(chrome, id, first, "dark"),
          SOCIAL,
          `${summary.charAt(0).toUpperCase()}${summary.slice(1)}`,
        ),
        SOCIAL,
        "dark",
      ),
    );
} finally {
  chrome.close();
}

console.log(`README pictures written to ${ASSETS}`);
