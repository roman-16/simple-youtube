import {
  type Feature,
  features,
  flagOf,
  isOn,
  rulesOf,
} from "@/options/features";
import type { Page, Rule } from "@/options/schema";
import type { Options } from "@/options/storage";
import { PAGE } from "./page";

export const HIDDEN = "sy-hide-video";

const HIDE = "display: none !important";

const hiding = features.flatMap((feature) =>
  rulesOf(feature.node).map((rule) => ({ feature, rule })),
);

const flagged = features.filter(
  ({ node }) =>
    rulesOf(node).length > 0 || (node.kind === "bool" && node.subscriptions),
);

const selectorsOf = (rule: Rule) => [
  ...new Set([...(rule.desktop ?? []), ...(rule.phone ?? [])]),
];

const onPage = (page: Page) => `[${PAGE}="${page}"]`;

const roots = (feature: Feature, rule: Rule): string[] => {
  const root = `html[${feature.flag}]${rule.with ? `[${flagOf(rule.with)}]` : ""}`;
  if (!rule.pages) return [root];

  const listed = `${root}:is(${rule.pages.map(onPage).join(", ")})`;
  if (rule.pages.includes("subscriptions")) return [listed];

  return [
    listed,
    ...feature.extenders.map(
      (extender) => `${root}[${flagOf(extender)}]${onPage("subscriptions")}`,
    ),
  ];
};

export const stylesheet = (): string =>
  [
    ...hiding.map(({ feature, rule }) => {
      const selectors = roots(feature, rule).flatMap((root) =>
        selectorsOf(rule).map((selector) => `${root} ${selector}`),
      );

      return `${selectors.join(",\n")} {\n  ${rule.style ?? HIDE};\n}`;
    }),
    `.${HIDDEN} {\n  ${HIDE};\n}`,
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

const reachesPage = (
  options: Options,
  feature: Feature,
  rule: Rule,
  page: Page,
) =>
  !rule.pages ||
  rule.pages.includes(page) ||
  (page === "subscriptions" &&
    feature.extenders.some((extender) => isOn(options, extender.split("."))));

const outermost = (elements: Set<Element>) =>
  [...elements].filter(
    (element) =>
      ![...elements].some(
        (other) => other !== element && other.contains(element),
      ),
  );

export const measureHidden = (
  options: Options,
  page: Page,
): Record<string, number> => {
  const counts: Record<string, number> = {};

  for (const feature of features) {
    const rules = rulesOf(feature.node).filter(
      (rule) =>
        rule.counted !== false &&
        (!rule.with || isOn(options, rule.with.split("."))) &&
        reachesPage(options, feature, rule, page),
    );
    if (rules.length === 0 || !isOn(options, feature.path)) continue;

    const found = new Set(
      rules.flatMap((rule) => [
        ...document.querySelectorAll(selectorsOf(rule).join(", ")),
      ]),
    );
    const hidden = outermost(found).length;

    if (hidden > 0) counts[feature.key] = hidden;
  }

  return counts;
};
