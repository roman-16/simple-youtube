import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BINARIES = [
  "google-chrome-stable",
  "google-chrome",
  "chromium",
  "chromium-browser",
];

const binary = (): string => {
  const configured = process.env.CHROME;
  if (configured) return configured;

  for (const name of BINARIES) {
    try {
      return execFileSync("which", [name], { encoding: "utf8" }).trim();
    } catch {}
  }

  throw new Error(
    `No Chrome found: install one of ${BINARIES.join(", ")} or set CHROME`,
  );
};

export const wait = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const port = async (
  profile: string,
  browser: ChildProcess,
  output: () => string,
): Promise<string> => {
  const file = join(profile, "DevToolsActivePort");

  for (let tries = 0; tries < 300; tries++) {
    if (existsSync(file)) {
      const [found] = readFileSync(file, "utf8").split("\n");
      if (found) return found;
    }
    if (browser.exitCode !== null) break;
    await wait(100);
  }

  throw new Error(
    `Chrome did not open its debugging port:\n${output().slice(-4000)}`,
  );
};

type Response = {
  error?: { message: string };
  id?: number;
  result?: Record<string, unknown>;
};

export type Session = {
  call: <T = Record<string, unknown>>(
    method: string,
    params?: Record<string, unknown>,
  ) => Promise<T>;
  evaluate: <T>(expression: string) => Promise<T>;
};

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

export type Chrome = {
  close: () => void;
  extension: (path: string) => Promise<string>;
  page: (url: string) => Promise<Session>;
};

export const launch = async (): Promise<Chrome> => {
  const profile = mkdtempSync(join(tmpdir(), "simple-youtube-chrome-"));
  const browser: ChildProcess = spawn(
    binary(),
    [
      "--headless=new",
      "--enable-unsafe-extension-debugging",
      "--force-color-profile=srgb",
      "--hide-scrollbars",
      "--mute-audio",
      "--no-default-browser-check",
      "--no-first-run",
      "--no-sandbox",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  let errors = "";
  browser.stderr?.on("data", (chunk) => {
    errors += String(chunk);
  });

  const version = await fetch(
    `http://127.0.0.1:${await port(profile, browser, () => errors)}/json/version`,
  ).then(
    (response) => response.json() as Promise<{ webSocketDebuggerUrl: string }>,
  );
  const socket = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve) => socket.addEventListener("open", resolve));

  let next = 0;
  const pending = new Map<number, (response: Response) => void>();
  socket.addEventListener("message", (event) => {
    const response = JSON.parse(String(event.data)) as Response;
    if (typeof response.id !== "number") return;

    const settle = pending.get(response.id);
    if (typeof settle !== "function") return;

    pending.delete(response.id);
    settle(response);
  });

  const send = <T>(
    method: string,
    params: Record<string, unknown> = {},
    sessionId?: string,
  ) =>
    new Promise<T>((resolve, reject) => {
      next += 1;
      pending.set(next, (response) =>
        response.error
          ? reject(new Error(`${method}: ${response.error.message}`))
          : resolve(response.result as T),
      );
      socket.send(JSON.stringify({ id: next, method, params, sessionId }));
    });

  return {
    close: () => {
      socket.close();
      browser.kill();
      rmSync(profile, { force: true, recursive: true });
    },

    extension: async (path) =>
      (await send<{ id: string }>("Extensions.loadUnpacked", { path })).id,

    page: async (url) => {
      const { targetId } = await send<{ targetId: string }>(
        "Target.createTarget",
        { url },
      );
      const { sessionId } = await send<{ sessionId: string }>(
        "Target.attachToTarget",
        { flatten: true, targetId },
      );
      const call: Session["call"] = (method, params) =>
        send(method, params, sessionId);

      return {
        call,
        evaluate: async <T>(expression: string) => {
          const { exceptionDetails, result } = await call<{
            exceptionDetails?: { text: string };
            result: { value: T };
          }>("Runtime.evaluate", {
            awaitPromise: true,
            expression,
            returnByValue: true,
          });
          if (exceptionDetails) throw new Error(exceptionDetails.text);

          return result.value;
        },
      };
    },
  };
};
