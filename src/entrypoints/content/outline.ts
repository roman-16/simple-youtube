import { KEEP, KEPT, type Kept, type Page } from "@/options/schema";
import type { Held } from "@/status";

const KEPT_PARTS = Object.keys(KEPT) as Kept[];

const ASIDE = 2;

const LEAVES = new Set(["img", "path", "script", "style", "svg", "template"]);

const MARKERS = new Set([
  "data-style",
  "line-end-style",
  "name",
  "overlay-style",
  "page-subtype",
  "role",
  "section-identifier",
  "tab-title",
  "target-id",
  "type",
  "visibility",
]);

const MARKER = /^[A-Za-z_-]{1,64}$/;

const CLASS = /^[A-Za-z]+(?:-[A-Za-z]+)*$/;

const SITE = /^https:\/\/(?:m|www)\.youtube\.com(?=\/)/;

const OWN_PATHS = [
  /^\/$/,
  /^\/feed\/[a-z_]+$/,
  /^\/(?:channel_memberships|gaming|labs|playables|podcasts|premium|shorts)$/,
];

const OWN_SITES = [
  "https://music.youtube.com",
  "https://studio.youtube.com",
  "https://tv.youtube.com",
  "https://www.youtubekids.com",
];

const holds = (element: Element, kept: Kept) =>
  element.matches(KEPT[kept].selector) ||
  element.querySelector(KEPT[kept].selector) !== null;

export const holdsKept = (element: Element) =>
  element.matches(KEEP) || element.querySelector(KEEP) !== null;

export const keptIn = (elements: Element[]): Kept[] =>
  KEPT_PARTS.filter((kept) => elements.some((element) => holds(element, kept)));

const link = (href: string) => {
  const site = OWN_SITES.find((own) => href.startsWith(own));
  if (site) return `${site}/`;

  const [path = ""] = href.replace(SITE, "").split("?");

  return OWN_PATHS.some((own) => own.test(path)) ? path : "…";
};

const shown = ({ name, value }: Attr) =>
  name !== "class" &&
  name !== "href" &&
  name !== "id" &&
  (value === "" || (MARKERS.has(name) && MARKER.test(value)));

const attributesOf = (element: Element) => {
  const href = element.getAttribute("href");

  return [
    ...[...element.attributes]
      .filter(shown)
      .map(({ name, value }) => (value ? `${name}=${value}` : name)),
    ...(href === null ? [] : [`href=${link(href)}`]),
  ];
};

const unscoped = (classes: string[]) => {
  const scope = classes.indexOf("style-scope");

  return scope === -1
    ? classes
    : classes.filter((_, index) => index !== scope && index !== scope + 1);
};

const head = (element: Element) => {
  const tag = element.tagName.toLowerCase();
  const id = CLASS.test(element.id) ? `#${element.id}` : "";
  const classes = unscoped([...element.classList])
    .filter((name) => CLASS.test(name))
    .map((name) => `.${name}`)
    .join("");
  const attributes = attributesOf(element);
  const kept = KEPT_PARTS.find((part) => element.matches(KEPT[part].selector));

  return [
    `${tag}${id}${classes}`,
    ...(attributes.length > 0 ? [`[${attributes.join(" ")}]`] : []),
    ...(kept ? [`← ${KEPT[kept].name}`] : []),
  ].join(" ");
};

const lines = (element: Element, depth: number, room: number): string[] => {
  const own = `${"  ".repeat(depth)}${head(element)}`;
  if (
    room === 0 ||
    element.matches(KEEP) ||
    LEAVES.has(element.tagName.toLowerCase())
  )
    return [own];

  const blocks = [...element.children].map((child) =>
    lines(child, depth + 1, holdsKept(child) ? ASIDE : room - 1),
  );
  const folded: string[][] = [];
  let repeats = 0;

  blocks.forEach((block, index) => {
    if (block.join("\n") === blocks[index + 1]?.join("\n")) {
      repeats += 1;
      return;
    }

    const [first = "", ...rest] = block;
    folded.push(repeats > 0 ? [`${first}  × ${repeats + 1}`, ...rest] : block);
    repeats = 0;
  });

  return [own, ...folded.flat()];
};

export const outline = (element: Element) =>
  lines(element, 0, ASIDE).join("\n");

export const heldOf = (elements: Element[], page: Page): Held => ({
  count: elements.length,
  kept: keptIn(elements),
  page,
  structure: elements[0] ? outline(elements[0]) : "",
});
