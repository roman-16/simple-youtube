import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { defaults } from "../../src/options/defaults";
import { deepMerge } from "../../src/options/merge";
import { type Chrome, launch, type Session } from "./chrome";
import {
  excerpt,
  OUTPUT,
  SHOTS,
  type Shot,
  screenshotFile,
  toAmo,
  toPlainText,
} from "./listing";

const EXTENSION = resolve(".output/chrome-mv3");

const DESIGN = "src/entrypoints/popup/design";

const FONT =
  "node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2";

const POPUP = 360;

const ROOM = 704;

const ENLARGED = 1.5;

const GAP = 4;

const WIDTH = 1280;

const HEIGHT = 800;

const base64 = (path: string) => readFileSync(path).toString("base64");

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

const until = async (page: Session, condition: string) => {
  for (let tries = 0; tries < 50; tries++) {
    if (await page.evaluate<boolean>(`Boolean(${condition})`)) return;
    await wait(100);
  }

  throw new Error(`Timed out waiting for ${condition}`);
};

const stage = (shot: Shot) => `(() => {
  const status = ${JSON.stringify(shot.status)};
  for (const api of [globalThis.browser, globalThis.chrome]) {
    if (!api?.tabs) continue;
    api.tabs.query = async () => [{ id: 1 }];
    api.tabs.sendMessage = async () => status;
  }
})();`;

const capturePopup = async (chrome: Chrome, id: string, shot: Shot) => {
  const popup = `chrome-extension://${id}/popup.html`;
  const page = await chrome.page(popup);
  await page.call("Emulation.setDeviceMetricsOverride", {
    deviceScaleFactor: 2,
    height: 1000,
    mobile: false,
    width: POPUP,
  });
  await page.call("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-color-scheme", value: "dark" }],
  });
  await page.call("Page.enable");
  await page.call("Page.addScriptToEvaluateOnNewDocument", {
    source: stage(shot),
  });
  await until(page, "document.querySelector('.group')");

  await page.evaluate(
    `chrome.storage.sync.set({ options: ${JSON.stringify(deepMerge(defaults, shot.options))} })`,
  );
  await page.call("Page.reload");
  await until(page, "document.querySelector('.group')");

  if (shot.open)
    await page.evaluate(`[...document.querySelectorAll('.group-name')]
      .find((button) => button.textContent.startsWith(${JSON.stringify(shot.open)}))
      .click()`);
  if (shot.menu)
    await page.evaluate(
      `document.querySelector('[aria-haspopup="menu"]').click()`,
    );
  await wait(400);

  const { height, top } = await page.evaluate<{ height: number; top: number }>(
    `(() => {
      const shown = document.querySelector(${JSON.stringify(shot.open ? ".group:has([aria-expanded=true])" : ".popup")}).getBoundingClientRect();
      const margin = ${shot.open ? GAP : 0};
      return { height: Math.ceil(shown.height + 2 * margin), top: Math.floor(shown.top - margin) };
    })()`,
  );
  const { data } = await page.call<{ data: string }>("Page.captureScreenshot", {
    captureBeyondViewport: true,
    clip: { height, scale: 1, width: POPUP, x: 0, y: top },
    format: "png",
  });

  return { data, height };
};

type Popup = { data: string; height: number };

const frame = (caption: string, popup: Popup) => {
  const scale = Math.min(ENLARGED, ROOM / popup.height);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
${readFileSync(`${DESIGN}/tokens.css`, "utf8").replace(
  /url\("[^"]+"\)/,
  `url("data:font/woff2;base64,${base64(FONT)}")`,
)}
${readFileSync(`${DESIGN}/design.css`, "utf8")}
html, body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; }
body {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 64px;
  padding: ${(HEIGHT - ROOM) / 2}px 96px;
  box-sizing: border-box;
  background: var(--surface);
}
.brand { gap: 12px; margin-bottom: 24px; }
.brand-icon { width: 40px; height: 40px; }
.brand-name { font-size: 22px; }
h2 { margin: 0; font-size: 44px; line-height: 1.15; font-weight: 600; color: var(--text-strong); }
.shot {
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
  box-shadow: var(--shadow);
}
</style>
</head>
<body>
<div>
  <div class="brand">
    <img class="brand-icon" alt="" src="data:image/png;base64,${base64("src/public/icons/128.png")}">
    <span class="brand-name">Simple YouTube</span>
  </div>
  <h2>${caption}</h2>
</div>
<img class="shot" alt="" src="data:image/png;base64,${popup.data}" width="${Math.round(POPUP * scale)}" height="${Math.round(popup.height * scale)}">
</body>
</html>`;
};

const compose = async (chrome: Chrome, caption: string, popup: Popup) => {
  const page = await chrome.page("about:blank");
  await page.call("Emulation.setDeviceMetricsOverride", {
    deviceScaleFactor: 1,
    height: HEIGHT,
    mobile: false,
    width: WIDTH,
  });
  await page.call("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-color-scheme", value: "dark" }],
  });
  const { frameTree } = await page.call<{
    frameTree: { frame: { id: string } };
  }>("Page.getFrameTree");
  await page.call("Page.setDocumentContent", {
    frameId: frameTree.frame.id,
    html: frame(caption, popup),
  });
  await until(
    page,
    "document.fonts.status === 'loaded' && [...document.images].every((image) => image.complete)",
  );

  const { data } = await page.call<{ data: string }>("Page.captureScreenshot", {
    format: "png",
  });

  return Buffer.from(data, "base64");
};

const describe = () => {
  const features = excerpt(readFileSync("README.md", "utf8"));

  writeFileSync(`${OUTPUT}/description.md`, `${toAmo(features)}\n`);
  writeFileSync(`${OUTPUT}/description.txt`, `${toPlainText(features)}\n`);
};

const photograph = async () => {
  const chrome = await launch();

  try {
    const id = await chrome.extension(EXTENSION);

    for (const [index, shot] of SHOTS.entries()) {
      const popup = await capturePopup(chrome, id, shot);
      writeFileSync(
        `${OUTPUT}/${screenshotFile(index)}`,
        await compose(chrome, shot.caption, popup),
      );
    }
  } finally {
    chrome.close();
  }
};

rmSync(OUTPUT, { force: true, recursive: true });
mkdirSync(OUTPUT, { recursive: true });
describe();
await photograph();
console.log(`Store listing written to ${OUTPUT}`);
