import { defaults } from "./defaults";
import type { DeepPartial } from "./merge";
import { type SectionNode, schema } from "./schema";
import type { Options } from "./types";

const switches = (
  node: SectionNode,
  value: (key: string, child: SectionNode["children"][string]) => unknown,
): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(node.children)
      .filter(([, child]) => child.kind !== "list")
      .map(([key, child]) => [key, value(key, child)])
      .filter(([, result]) => result !== undefined),
  );

const setAll = (node: SectionNode, on: boolean): Record<string, unknown> => ({
  enabled: on,
  ...switches(node, (_key, child) => {
    if (child.kind === "section") return setAll(child, on);
    return child.kind === "bool" ? on : undefined;
  }),
});

const withoutLists = (
  node: SectionNode,
  value: Record<string, unknown>,
): Record<string, unknown> => ({
  enabled: value.enabled,
  ...switches(node, (key, child) =>
    child.kind === "section"
      ? withoutLists(child, value[key] as Record<string, unknown>)
      : value[key],
  ),
});

export const presets = [
  {
    id: "recommended",
    label: "Reset to recommended",
    options: withoutLists(schema, defaults) as DeepPartial<Options>,
    receipt: "Reset to recommended",
  },
  {
    id: "all",
    label: "Turn everything on",
    options: setAll(schema, true) as DeepPartial<Options>,
    receipt: "Everything turned on",
  },
  {
    id: "none",
    label: "Turn everything off",
    options: setAll(schema, false) as DeepPartial<Options>,
    receipt: "Everything turned off",
  },
] as const;

export type Preset = (typeof presets)[number];
