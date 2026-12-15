import { readFileSync } from "node:fs";
import { defaults } from "../../src/options/defaults";
import { deepMerge } from "../../src/options/merge";
import type { Chrome, Session } from "./chrome";
import type { Shot } from "./listing";

export type Scheme = "dark" | "light";

export type Canvas = { height: number; width: number };

export type Popup = { data: string; height: number };

export const STORE: Canvas = { height: 800, width: 1280 };

const DESIGN = "src/entrypoints/popup/design";

const FONT =
  "node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2";

const POPUP = 360;

const ENLARGED = 1.5;

const GAP = 4;

const base64 = (path: string) => readFileSync(path).toString("base64");

export const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

export const until = async (
  page: Session,
  condition: string,
  tries = 50,
): Promise<boolean> => {
  for (let tried = 0; tried < tries; tried++) {
    const met = await page
      .evaluate<boolean>(`Boolean(${condition})`)
      .catch(() => false);
    if (met) return true;
    await wait(100);
  }

  return false;
};

const expect = async (page: Session, condition: string) => {
  if (!(await until(page, condition)))
    throw new Error(`Timed out waiting for ${condition}`);
};

export const scheme = (page: Session, value: Scheme) =>
  page.call("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-color-scheme", value }],
  });

const stage = (shot: Shot) => `(() => {
  const status = ${JSON.stringify(shot.status)};
  for (const api of [globalThis.browser, globalThis.chrome]) {
    if (!api?.tabs) continue;
    api.tabs.query = async () => [{ id: 1 }];
    api.tabs.sendMessage = async () => status;
  }
})();`;

export const capturePopup = async (
  chrome: Chrome,
  id: string,
  shot: Shot,
  colors: Scheme,
): Promise<Popup> => {
  const popup = `chrome-extension://${id}/popup.html`;
  const page = await chrome.page(popup);
  await page.call("Emulation.setDeviceMetricsOverride", {
    deviceScaleFactor: 2,
    height: 1000,
    mobile: false,
    width: POPUP,
  });
  await scheme(page, colors);
  await page.call("Page.enable");
  await page.call("Page.addScriptToEvaluateOnNewDocument", {
    source: stage(shot),
  });
  await expect(page, "document.querySelector('.group')");

  await page.evaluate(
    `chrome.storage.sync.set({ options: ${JSON.stringify(deepMerge(defaults, shot.options))} })`,
  );
  await page.call("Page.reload");
  await expect(page, "document.querySelector('.group')");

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

export const stylesheet = () => `${readFileSync(
  `${DESIGN}/tokens.css`,
  "utf8",
).replace(/url\("[^"]+"\)/, `url("data:font/woff2;base64,${base64(FONT)}")`)}
${readFileSync(`${DESIGN}/design.css`, "utf8")}`;

export const icon = () =>
  `data:image/png;base64,${base64("src/public/icons/128.png")}`;

export const frame = (
  headline: string,
  popup: Popup,
  canvas: Canvas = STORE,
  line = "",
) => {
  const room = canvas.height - 96;
  const scale = Math.min(ENLARGED, room / popup.height);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
${stylesheet()}
html, body { width: ${canvas.width}px; height: ${canvas.height}px; overflow: hidden; }
body {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 64px;
  padding: ${(canvas.height - room) / 2}px 96px;
  box-sizing: border-box;
  background: var(--surface);
}
.brand { gap: 12px; margin-bottom: 24px; }
.brand-icon { width: 40px; height: 40px; }
.brand-name { font-size: 22px; }
h2 { margin: 0; font-size: 44px; line-height: 1.15; font-weight: 600; color: var(--text-strong); }
p { margin: 20px 0 0; font-size: 24px; line-height: 1.4; color: var(--text-2); }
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
    <img class="brand-icon" alt="" src="${icon()}">
    <span class="brand-name">Simple YouTube</span>
  </div>
  <h2>${headline}</h2>
  ${line ? `<p>${line}</p>` : ""}
</div>
<img class="shot" alt="" src="data:image/png;base64,${popup.data}" width="${Math.round(POPUP * scale)}" height="${Math.round(popup.height * scale)}">
</body>
</html>`;
};

type Rendering = {
  density?: number;
  output?: { format: "png" } | { format: "webp"; quality: number };
  transparent?: boolean;
};

export const compose = async (
  chrome: Chrome,
  html: string,
  canvas: Canvas,
  colors: Scheme,
  {
    density = 1,
    output = { format: "png" },
    transparent = false,
  }: Rendering = {},
) => {
  const page = await chrome.page("about:blank");
  await page.call("Emulation.setDeviceMetricsOverride", {
    deviceScaleFactor: density,
    height: canvas.height,
    mobile: false,
    width: canvas.width,
  });
  if (transparent)
    await page.call("Emulation.setDefaultBackgroundColorOverride", {
      color: { a: 0, b: 0, g: 0, r: 0 },
    });
  await scheme(page, colors);
  const { frameTree } = await page.call<{
    frameTree: { frame: { id: string } };
  }>("Page.getFrameTree");
  await page.call("Page.setDocumentContent", {
    frameId: frameTree.frame.id,
    html,
  });
  await expect(
    page,
    "document.fonts.status === 'loaded' && [...document.images].every((image) => image.complete)",
  );

  const { data } = await page.call<{ data: string }>(
    "Page.captureScreenshot",
    output,
  );

  return Buffer.from(data, "base64");
};
