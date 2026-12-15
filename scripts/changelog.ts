import { readFileSync } from "node:fs";

const CATEGORIES = [
  "Added",
  "Changed",
  "Deprecated",
  "Removed",
  "Fixed",
  "Security",
];

const HEADING = /^## \[([^\]]+)\] - (\d{4}-\d{2}-\d{2})( \[YANKED\])?$/;

const HIGHLIGHTS = "Highlights";

const SOURCE = new URL("../CHANGELOG.md", import.meta.url);

const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export type Section = {
  category: string;
  entries: string[];
};

export type Release = {
  body: string;
  changes: Section[];
  date: string;
  heading: number;
  highlights: string[];
  version: string;
  yanked: boolean;
};

export type Changelog = {
  releases: Release[];
};

type Locate = (index: number, message: string) => Error;

const isDay = (date: string) => {
  const parsed = new Date(`${date}T00:00:00Z`);

  return (
    !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date)
  );
};

const successors = (version: string) => {
  const [major = 0, minor = 0, patch = 0] = version.split(".").map(Number);

  return [
    `${major}.${minor}.${patch + 1}`,
    `${major}.${minor + 1}.0`,
    `${major + 1}.0.0`,
  ];
};

const trimBlank = (lines: string[]) => {
  let start = 0;
  let end = lines.length;
  while (start < end && lines[start]?.trim() === "") start++;
  while (end > start && lines[end - 1]?.trim() === "") end--;

  return lines.slice(start, end);
};

const openRelease = (line: string, index: number, at: Locate): Release => {
  if (line === "## [Unreleased]")
    throw at(
      index,
      "an [Unreleased] section: a section is a release, so there is nowhere to park an entry",
    );

  const match = HEADING.exec(line);
  if (!match)
    throw at(index, `expected "## [X.Y.Z] - YYYY-MM-DD", got "${line}"`);

  const [, version = "", date = "", yanked] = match;
  if (!VERSION.test(version))
    throw at(
      index,
      `[${version}] is not a version the stores take: three numbers, and no pre-release`,
    );
  if (!isDay(date))
    throw at(index, `[${version}] is dated ${date}, which is not a day`);

  return {
    body: "",
    changes: [],
    date,
    heading: index,
    highlights: [],
    version,
    yanked: yanked !== undefined,
  };
};

const filed = (release: Release, section: string) =>
  section === HIGHLIGHTS
    ? release.highlights
    : (release.changes.at(-1)?.entries ?? []);

export const parse = (path: string, source: string): Changelog => {
  const at: Locate = (index, message) =>
    new Error(`${path}:${index + 1}: ${message}`);
  const lines = source.replaceAll("\r\n", "\n").split("\n");
  if (lines[0] !== "# Changelog")
    throw at(0, 'the file must start with "# Changelog"');

  const releases: Release[] = [];
  let body: string[] = [];
  let bullets = 0;
  let category = -1;
  let current: Release | null = null;
  let open = "";
  let openAt = 0;

  const settle = (release: Release) => {
    if (open && bullets === 0)
      throw at(openAt, `${open} in [${release.version}] has no entries`);
  };

  const endRelease = () => {
    if (!current) return;
    settle(current);
    if (current.changes.length === 0) {
      if (current.highlights.length > 0)
        throw at(
          current.heading,
          `[${current.version}] is ${HIGHLIGHTS} and nothing else: each of them restates an entry below it`,
        );
      throw at(current.heading, `[${current.version}] has no entries`);
    }
    releases.push({ ...current, body: trimBlank(body).join("\n") });
    body = [];
    bullets = 0;
    category = -1;
    current = null;
    open = "";
  };

  for (const [index, line] of lines.entries()) {
    if (line.startsWith("## ")) {
      endRelease();
      current = openRelease(line, index, at);
      continue;
    }

    const release = current;
    if (!release) continue;

    if (line.startsWith("### ")) {
      const name = line.slice(4);
      settle(release);
      if (name === HIGHLIGHTS) {
        if (release.highlights.length > 0)
          throw at(index, `a second ${HIGHLIGHTS} in [${release.version}]`);
        if (category >= 0)
          throw at(
            index,
            `${HIGHLIGHTS} in [${release.version}] belongs above ${CATEGORIES[category]}: a release says what it is about before what moved`,
          );
      } else {
        const next = CATEGORIES.indexOf(name);
        if (next < 0)
          throw at(
            index,
            `"${name}" is not ${HIGHLIGHTS} or one of ${CATEGORIES.join(", ")}`,
          );
        if (next <= category)
          throw at(
            index,
            `${name} in [${release.version}] belongs above ${CATEGORIES[category]}: the order is ${CATEGORIES.join(", ")}`,
          );
        category = next;
        release.changes.push({ category: name, entries: [] });
      }
      body.push(line);
      bullets = 0;
      open = name;
      openAt = index;
    } else if (line.startsWith("- ")) {
      if (!open)
        throw at(index, `entry in [${release.version}] sits outside a section`);
      const text = line.slice(2).trim();
      if (!text) throw at(index, `empty entry in [${release.version}]`);
      body.push(line);
      bullets++;
      filed(release, open).push(text);
    } else if (line.trim() === "") {
      body.push(line);
    } else if (line.startsWith("  ") && bullets > 0) {
      body.push(line);
      const entries = filed(release, open);
      entries[entries.length - 1] += ` ${line.trim()}`;
    } else {
      throw at(index, `unexpected line in [${release.version}]: "${line}"`);
    }
  }
  endRelease();

  for (const [index, older] of releases.entries()) {
    const newer = releases[index - 1];
    if (newer && !successors(older.version).includes(newer.version))
      throw at(
        newer.heading,
        `[${newer.version}] does not follow [${older.version}], which is followed by ${successors(older.version).join(", ")}`,
      );
  }

  return { releases };
};

export const releasable = (changelog: Changelog): Release | undefined => {
  const [newest] = changelog.releases;

  return newest?.yanked ? undefined : newest;
};

export const latest = (changelog: Changelog): Release => {
  const [newest] = changelog.releases;
  if (!newest) throw new Error("CHANGELOG.md carries no version");

  return newest;
};

export const read = (): Changelog =>
  parse("CHANGELOG.md", readFileSync(SOURCE, "utf8"));

if (import.meta.main) {
  try {
    const target = releasable(read());
    if (process.argv.includes("--notes")) {
      if (!target)
        throw new Error("CHANGELOG.md declares no version to release");
      console.log(target.body);
    } else if (target) {
      console.log(target.version);
    }
  } catch (error) {
    console.error(
      `changelog: ${error instanceof Error ? error.message : error}`,
    );
    process.exit(1);
  }
}
