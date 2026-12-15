import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "vite";
import { defaults } from "../../src/options/defaults";
import { type DeepPartial, deepMerge } from "../../src/options/merge";
import { presets } from "../../src/options/presets";
import type { Options } from "../../src/options/types";
import { type Chrome, launch, type Session, until, wait } from "../chrome";
import { arrive, browse } from "../youtube";
import { findingsOf, type Result, report, summary, unloaded } from "./findings";
import type { Look, Observation } from "./probe";
import { VISITS, type Visit } from "./visits";

const EXTENSION = resolve(".output/chrome-mv3");

const PATIENCE = 45;

const everything = presets.find(({ id }) => id === "all")?.options ?? {};

const options = deepMerge(deepMerge(defaults, everything), {
  homeFeed: { openSubscriptions: false },
} as DeepPartial<Options>);

const buildProbe = async () => {
  const built = await build({
    build: {
      lib: {
        entry: resolve("scripts/monitor/probe.ts"),
        formats: ["iife"],
        name: "syProbeBundle",
      },
      minify: false,
      write: false,
    },
    configFile: false,
    logLevel: "silent",
    resolve: { alias: { "@": resolve("src") } },
  });
  const [chunk] = (Array.isArray(built) ? built : [built]).flatMap((output) =>
    "output" in output ? output.output : [],
  );
  if (chunk?.type !== "chunk") throw new Error("The probe did not build");

  return chunk.code;
};

const configure = async (chrome: Chrome, id: string) => {
  const settings = await chrome.page(`chrome-extension://${id}/popup.html`);
  await until(settings, "document.querySelector('.group')");
  await settings.evaluate(
    `chrome.storage.sync.set({ options: ${JSON.stringify(options)} })`,
  );
  await settings.call("Page.close");
};

const observe = async (page: Session, visit: Visit, probe: string) => {
  const look: Look = { kept: visit.kept, options, switches: visit.switches };
  let seen: Observation | undefined;

  for (let tried = 0; tried < PATIENCE; tried++) {
    seen = await page
      .evaluate<Observation>(
        `window.scrollTo(0, document.body.scrollHeight);\n${probe}\nsyProbe(${JSON.stringify(look)})`,
      )
      .catch(() => seen);
    if (seen && findingsOf(visit, seen).length === 0) break;
    await wait(1000);
  }

  return seen;
};

const check = async (
  chrome: Chrome,
  visit: Visit,
  probe: string,
): Promise<Result> => {
  const page = await browse(chrome, visit.device, visit.width);

  try {
    await arrive(page, visit.url);
    const seen = await observe(page, visit, probe);
    if (!seen) throw new Error("the page never answered");

    return { findings: findingsOf(visit, seen), visit };
  } catch (error) {
    return { findings: [unloaded(error)], visit };
  } finally {
    await page.call("Page.close").catch(() => undefined);
  }
};

const probe = await buildProbe();
const chrome = await launch();
const results: Result[] = [];

try {
  await configure(chrome, await chrome.extension(EXTENSION));
  for (const visit of VISITS) results.push(await check(chrome, visit, probe));
} finally {
  chrome.close();
}

console.log(report(results));

const { GITHUB_STEP_SUMMARY } = process.env;
if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, summary(results));

process.exitCode = results.some(({ findings }) => findings.length > 0) ? 1 : 0;
