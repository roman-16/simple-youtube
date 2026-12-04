import {
  type AnyNode,
  type Label,
  type Page,
  type SectionNode,
  schema,
} from "./schema";
import type { Options } from "./types";

export type Device = "desktop" | "phone";

export type Extender = { key: string; page: Page };

export type Feature = {
  extenders: Extender[];
  flag: string;
  key: string;
  node: AnyNode;
  path: string[];
};

const kebab = (word: string) =>
  word.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

export const flagOf = (key: string) =>
  `data-sy-${key.split(".").map(kebab).join("-")}`;

const includeSwitches = (node: SectionNode, path: string[]): Extender[] =>
  Object.entries(node.children).flatMap(([key, child]) =>
    child.kind === "bool" && child.includes
      ? [{ key: [...path, key].join("."), page: child.includes }]
      : [],
  );

const collect = (
  node: SectionNode,
  path: string[],
  inherited: Extender[],
): Feature[] => {
  const extenders = [...inherited, ...includeSwitches(node, path)];

  return Object.entries(node.children).flatMap(([key, child]) => {
    const childPath = [...path, key];
    const feature = {
      flag: flagOf(childPath.join(".")),
      key: childPath.join("."),
      node: child,
      path: childPath,
    };

    if (child.kind !== "section") return [{ ...feature, extenders }];

    return [
      {
        ...feature,
        extenders: [...extenders, ...includeSwitches(child, childPath)],
      },
      ...collect(child, childPath, extenders),
    ];
  });
};

export const features = collect(schema, [], []);

export const featureAt = (key: string): Feature => {
  const feature = features.find((candidate) => candidate.key === key);
  if (!feature) throw new Error(`No feature ${key}`);

  return feature;
};

const valueAt = (options: Options, path: string[]): unknown =>
  path.reduce<unknown>(
    (value, key) => (value as Record<string, unknown> | undefined)?.[key],
    options,
  );

const switchedOn = (node: AnyNode, value: unknown) => {
  if (node.kind === "bool") return value === true;
  if (node.kind === "section") return (value as { enabled: boolean }).enabled;

  return true;
};

export const isOn = (options: Options, path: string[]): boolean => {
  if (!options.enabled) return false;

  let node: AnyNode = schema;

  for (const [index, key] of path.entries()) {
    if (node.kind !== "section") return false;

    const child: AnyNode | undefined = node.children[key];
    if (
      !child ||
      !switchedOn(child, valueAt(options, path.slice(0, index + 1)))
    )
      return false;

    node = child;
  }

  return true;
};

export const actsOn = (
  options: Options,
  feature: Feature,
  pages: readonly Page[] | undefined,
  page: Page,
): boolean =>
  !pages ||
  pages.includes(page) ||
  feature.extenders.some(
    (extender) =>
      extender.page === page && isOn(options, extender.key.split(".")),
  );

export const labelOf = (label: Label, device: Device) =>
  typeof label === "string" ? label : label[device];

export const rulesOf = (node: AnyNode) =>
  (node.kind === "bool" || node.kind === "section" ? node.hides : undefined) ??
  [];

export const reaches = (node: AnyNode, device: Device): boolean => {
  const rules = rulesOf(node);
  if (rules.length > 0) return rules.some((rule) => rule[device]?.length);
  if (node.kind !== "section") return true;

  return Object.values(node.children).some((child) => reaches(child, device));
};
