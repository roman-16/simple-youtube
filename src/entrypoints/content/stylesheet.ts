import {
  actsOn,
  type Feature,
  features,
  flagOf,
  isOn,
  rulesOf,
} from "@/options/features";
import { KEEP, type Page, type Rule } from "@/options/schema";
import type { Options } from "@/options/storage";
import type { Count, Status } from "@/status";
import { heldOf } from "./outline";
import { PAGE } from "./page";

export const HIDDEN = "sy-hide-video";

export const HELD = "sy-held";

const HIDE = "display: none !important";

const MARK = `animation: ${HELD} 1ms`;

const HOLDING = `:is(${KEEP}, :has(${KEEP}))`;

const guarded = (selector: string) => `${selector}:not(${KEEP}, :has(${KEEP}))`;

const holding = (selector: string) => `${selector}${HOLDING}`;

const hiding = features.flatMap((feature) =>
  rulesOf(feature.node).map((rule) => ({ feature, rule })),
);

const flagged = features.filter(
  ({ node }) =>
    rulesOf(node).length > 0 ||
    (node.kind === "bool" && node.includes !== undefined),
);

const selectorsOf = (rule: Rule) => [
  ...new Set([...(rule.desktop ?? []), ...(rule.phone ?? [])]),
];

const onPage = (page: Page) => `[${PAGE}="${page}"]`;

const roots = (feature: Feature, rule: Rule): string[] => {
  const root = `html[${feature.flag}]${rule.with ? `[${flagOf(rule.with)}]` : ""}`;
  const { pages } = rule;
  if (!pages) return [root];

  return [
    `${root}:is(${pages.map(onPage).join(", ")})`,
    ...feature.extenders
      .filter((extender) => !pages.includes(extender.page))
      .map(
        (extender) =>
          `${root}[${flagOf(extender.key)}]${onPage(extender.page)}`,
      ),
  ];
};

const block = (selectors: string[], declaration: string) =>
  `${selectors.join(",\n")} {\n  ${declaration};\n}`;

export const stylesheet = (): string =>
  [
    ...hiding.flatMap(({ feature, rule }) => {
      const selectors = roots(feature, rule).flatMap((root) =>
        selectorsOf(rule).map((selector) => `${root} ${selector}`),
      );
      if (rule.style) return [block(selectors, rule.style)];

      return [
        block(selectors.map(guarded), HIDE),
        block(selectors.map(holding), MARK),
      ];
    }),
    block([guarded(`.${HIDDEN}`)], HIDE),
    block([holding(`.${HIDDEN}`)], MARK),
    `@keyframes ${HELD} {\n  to {\n    --${HELD}: 1;\n  }\n}`,
  ].join("\n\n");

export const injectStylesheet = () => {
  const style = document.createElement("style");
  style.textContent = stylesheet();
  (document.head ?? document.documentElement).append(style);
};

export const applyFlags = (options: Options) => {
  const root = document.documentElement;

  for (const { flag, path } of flagged)
    if (isOn(options, path)) root.setAttribute(flag, "");
    else root.removeAttribute(flag);
};

const outermost = (elements: Set<Element>) =>
  [...elements].filter(
    (element) =>
      ![...elements].some(
        (other) => other !== element && other.contains(element),
      ),
  );

export type Parts = { held: Element[]; hidden: Element[] };

const query = (selectors: string[]) =>
  selectors.length > 0
    ? new Set(document.querySelectorAll(selectors.join(", ")))
    : new Set<Element>();

export const findParts = (options: Options, page: Page): Map<string, Parts> => {
  const parts = new Map<string, Parts>();

  for (const feature of features) {
    if (!isOn(options, feature.path)) continue;

    const rules = rulesOf(feature.node).filter(
      (rule) =>
        rule.style === undefined &&
        (!rule.with || isOn(options, rule.with.split("."))) &&
        actsOn(options, feature, rule.pages, page),
    );
    const counted = rules.filter((rule) => rule.counted !== false);

    const hidden = outermost(query(counted.flatMap(selectorsOf).map(guarded)));
    const held = outermost(query(rules.flatMap(selectorsOf).map(holding)));

    if (hidden.length > 0 || held.length > 0)
      parts.set(feature.key, { held, hidden });
  }

  return parts;
};

const countOf = ({ held, hidden }: Parts, page: Page): Count =>
  held.length > 0
    ? { held: heldOf(held, page), hidden: hidden.length }
    : { hidden: hidden.length };

export const measureHidden = (options: Options, page: Page): Status =>
  Object.fromEntries(
    [...findParts(options, page)].map(([key, parts]) => [
      key,
      countOf(parts, page),
    ]),
  );
