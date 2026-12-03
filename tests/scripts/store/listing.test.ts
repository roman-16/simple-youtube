import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  excerpt,
  SHOTS,
  screenshotFile,
  toAmo,
  toPlainText,
} from "../../../scripts/store/listing";

const README = `# Simple YouTube

A lightweight extension.

## Features

- **Home feed**
  - **Remove posts**: hide posts. (on)
- **Short videos**: up to \`1:00\`.

### Pause

Pause it.

## Installation

- **Chrome**: install from [the store](https://example.com).
`;

describe("excerpt", () => {
  it("takes the opening and the features, not the title or what follows", () => {
    expect(excerpt(README)).toBe(`A lightweight extension.

## Features

- **Home feed**
  - **Remove posts**: hide posts. (on)
- **Short videos**: up to \`1:00\`.

### Pause

Pause it.`);
  });

  it("fails loudly on a README without its sections", () => {
    expect(() => excerpt("Nothing here")).toThrow("Installation");
  });

  it("reads the project's own README", () => {
    const text = excerpt(readFileSync("README.md", "utf8"));

    expect(text).toContain("## Features");
    expect(text).not.toContain("## Development");
  });
});

describe("toAmo", () => {
  it("writes headings in bold and nests lists the way AMO's Markdown reads them", () => {
    expect(toAmo(excerpt(README))).toBe(`A lightweight extension.

**Features**

- **Home feed**
    - **Remove posts**: hide posts. (on)
- **Short videos**: up to \`1:00\`.

**Pause**

Pause it.`);
  });
});

describe("toPlainText", () => {
  it("drops the markup and draws the lists with bullets", () => {
    expect(toPlainText(excerpt(README))).toBe(`A lightweight extension.

Features

• Home feed
    ◦ Remove posts: hide posts. (on)
• Short videos: up to 1:00.

Pause

Pause it.`);
  });

  it("spells out links", () => {
    expect(toPlainText("See [the store](https://example.com).")).toBe(
      "See the store (https://example.com).",
    );
  });
});

describe("screenshots", () => {
  it("fills the four places both stores show", () => {
    expect(SHOTS).toHaveLength(4);
    expect(SHOTS.map((_, index) => screenshotFile(index))).toEqual([
      "screenshot-1.png",
      "screenshot-2.png",
      "screenshot-3.png",
      "screenshot-4.png",
    ]);
  });

  it("opens only groups the popup has", () => {
    const groups = [
      "Home feed",
      "Watch page",
      "Search results",
      "Videos",
      "Blocked",
      "Shorts",
      "Sidebar and header",
    ];

    for (const { open } of SHOTS) if (open) expect(groups).toContain(open);
  });
});
