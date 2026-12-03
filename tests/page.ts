import { readFileSync } from "node:fs";
import { stylesheet } from "@/entrypoints/content/stylesheet";
import { flagOf } from "@/options/features";
import type { Page } from "@/options/schema";

const selectors = [
  ...stylesheet().matchAll(/([^{}]+)\{\s*display: none[^}]*\}/g),
]
  .flatMap(([, list = ""]) => list.split(",\n").map((one) => one.trim()))
  .filter(Boolean);

const label = (element: Element): string => {
  const tag = element.tagName.toLowerCase();
  const id = element.id ? `#${element.id}` : "";
  const text = (element.textContent ?? "").replace(/\s+/g, " ").trim();

  return `${tag}${id}${text ? ` "${text.slice(0, 24)}"` : ""}`;
};

export const fixture = (name: string) =>
  readFileSync(`tests/fixtures/${name}.html`, "utf8");

export const load = (
  name: string,
  { on = [], path }: { on?: string[]; path?: Page } = {},
) => {
  document.body.innerHTML = fixture(name);

  for (const key of on) document.documentElement.setAttribute(flagOf(key), "");

  if (path) document.documentElement.setAttribute("data-sy-path", path);
};

export const hidden = (): Element[] => {
  const found = new Set(
    selectors.flatMap((selector) => [...document.querySelectorAll(selector)]),
  );

  return [...found].filter(
    (element) =>
      ![...found].some((other) => other !== element && other.contains(element)),
  );
};

export const targeted = (): string[] => hidden().map(label).sort();
