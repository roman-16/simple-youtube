import { useState } from "react";
import { type Device, labelOf, reaches } from "@/options/features";
import type { DeepPartial } from "@/options/merge";
import { type AnyNode, type SectionNode, schema } from "@/options/schema";
import type { Options } from "@/options/storage";
import type { Status } from "@/status";
import {
  formatDuration,
  formatPercent,
  parseDuration,
  parsePercent,
} from "./amounts";
import {
  AmountField,
  BlockList,
  type Caption,
  Group,
  Switch,
} from "./components";
import { issueLink, reportOf } from "./report";
import type { Update } from "./useOptions";

type Section = { enabled: boolean } & Record<string, unknown>;

type Context = { device: Device; status: Status; update: Update };

const nest = (path: string[], value: unknown) =>
  path.reduceRight<unknown>(
    (inner, key) => ({ [key]: inner }),
    value,
  ) as DeepPartial<Options>;

const shown = (node: SectionNode, device: Device) =>
  Object.entries(node.children).filter(([, child]) => reaches(child, device));

const isSwitch = (node: AnyNode) =>
  node.kind === "bool" || node.kind === "section";

const switchedOn = (node: AnyNode, value: unknown) =>
  node.kind === "section" ? (value as Section).enabled : value === true;

const plural = (count: number, [one, many]: readonly [string, string]) =>
  `${count} ${count === 1 ? one : many}`;

const summary = (node: SectionNode, section: Section, device: Device) => {
  const children = shown(node, device);
  const lists = children.flatMap(([key, child]) =>
    child.kind === "list"
      ? [{ entries: (section[key] as string[]).length, noun: child.noun }]
      : [],
  );

  if (lists.length > 0) {
    const filled = lists.filter(({ entries }) => entries > 0);

    return filled.length > 0
      ? filled.map(({ entries, noun }) => plural(entries, noun)).join(", ")
      : (node.empty ?? "");
  }

  const switches = children.filter(([, child]) => isSwitch(child));
  const on = switches.filter(([key, child]) => switchedOn(child, section[key]));

  return `${on.length} of ${switches.length} on`;
};

const caption = (
  node: AnyNode,
  key: string,
  { device, status }: Context,
): Caption | undefined => {
  const count = status[key];
  if (!count) return undefined;
  if (count.held)
    return {
      link: {
        href: issueLink(
          reportOf(count.held, labelOf(node.label, device), device),
        ),
        label: "Report on GitHub",
      },
      text: "YouTube changed this part, so it stays visible.",
      tone: "warning",
    };
  if (count.hidden === 0) return undefined;
  if (count.of !== undefined)
    return {
      text: `${count.hidden} of ${count.of} videos hidden on this page`,
    };
  if ((node.kind === "bool" || node.kind === "section") && node.single)
    return { text: "Hidden on this page" };

  return { text: `${count.hidden} hidden on this page` };
};

const rows = (
  node: SectionNode,
  section: Section,
  path: string[],
  active: boolean,
  context: Context,
  nested = false,
): React.ReactNode[] =>
  shown(node, context.device).flatMap(([key, child]) =>
    row(child, section[key], [...path, key], active, context, nested),
  );

const row = (
  node: AnyNode,
  value: unknown,
  path: string[],
  active: boolean,
  context: Context,
  nested: boolean,
): React.ReactNode[] => {
  const { device, update } = context;
  const id = path.join(".");
  const indent = nested ? "nested" : undefined;
  const label = labelOf(node.label, device);

  if (node.kind === "time" || node.kind === "percent")
    return [
      <li key={id} className={indent ? `amount ${indent}` : "amount"}>
        {node.kind === "time" ? (
          <AmountField
            label={label}
            disabled={!active}
            format={formatDuration}
            parse={parseDuration}
            problem="Use minutes:seconds, like 1:30"
            value={value as Options["videos"]["removeShortVideos"]["maxLength"]}
            onChange={(length) => update(nest(path, length))}
          />
        ) : (
          <AmountField
            label={label}
            disabled={!active}
            format={formatPercent}
            parse={parsePercent}
            problem="Use a number from 1 to 100"
            value={value as number}
            onChange={(share) => update(nest(path, share))}
          />
        )}
      </li>,
    ];

  if (node.kind === "list")
    return [
      <BlockList
        key={id}
        caption={active ? caption(node, id, context)?.text : undefined}
        disabled={!active}
        entries={value as string[]}
        label={label}
        placeholder={node.placeholder}
        onChange={(entries) => update(nest(path, entries))}
      />,
    ];

  const checked = switchedOn(node, value);
  const switchRow = (
    <li key={id} className={indent}>
      <Switch
        label={label}
        caption={active && checked ? caption(node, id, context) : undefined}
        checked={checked}
        disabled={!active}
        onCheckedChange={(on) =>
          update(
            nest(node.kind === "section" ? [...path, "enabled"] : path, on),
          )
        }
      />
    </li>
  );

  if (node.kind === "bool") return [switchRow];

  return [
    switchRow,
    ...rows(node, value as Section, path, active && checked, context, true),
  ];
};

export const Groups = ({
  device,
  disabled,
  options,
  status,
  update,
}: Context & { disabled: boolean; options: Options }) => {
  const [open, setOpen] = useState<string>();

  return shown(schema, device).map(([key, node]) => {
    if (node.kind !== "section") return null;

    const section = options[key as keyof typeof schema.children] as Section;
    const label = labelOf(node.label, device);

    return (
      <Group
        key={key}
        label={label}
        checked={section.enabled}
        disabled={disabled}
        open={open === key}
        summary={summary(node, section, device)}
        onCheckedChange={(enabled) => update(nest([key, "enabled"], enabled))}
        onToggle={() => setOpen(open === key ? undefined : key)}
      >
        {rows(node, section, [key], !disabled && section.enabled, {
          device,
          status,
          update,
        })}
      </Group>
    );
  });
};
