import { describe, expect, it } from "vitest";
import { heldOf, keptIn, outline } from "@/entrypoints/content/outline";

const part = (html: string) => {
  document.body.innerHTML = html;

  return document.body.firstElementChild as Element;
};

describe("outline", () => {
  it("shows tags, ids, classes and markers, never text", () => {
    expect(
      outline(
        part(`<ytd-guide-section-renderer class="style-scope ytd-guide-renderer" is-primary="" line-end-style="dot">
          <h3 hidden="">Explore</h3>
          <div id="items" class="ytLockupViewModelHost content-id-RDvideo000021 style-scope">Some words</div>
        </ytd-guide-section-renderer>`),
      ),
    ).toBe(
      [
        "ytd-guide-section-renderer [is-primary line-end-style=dot]",
        "  h3 [hidden]",
        "  div#items.ytLockupViewModelHost",
      ].join("\n"),
    );
  });

  it("leaves out titles, labels, pictures and what someone typed", () => {
    expect(
      outline(
        part(
          `<a title="Channel One" aria-label="Channel One" data-video-id="abc123"><img src="/avatar.jpg" alt="Channel One"><input value="what I searched" placeholder="Search"></a>`,
        ),
      ),
    ).toBe(["a", "  img", "  input"].join("\n"));
  });

  it("shows YouTube's own links and hides the rest", () => {
    const links = [
      "/",
      "https://www.youtube.com/feed/storefront?bp=ogUCKAU%3D",
      "/gaming",
      "https://music.youtube.com/",
      "/@channel-one",
      "/channel/UC123",
      "/watch?v=abc123",
      "/shorts/abc123",
    ];

    expect(
      outline(
        part(
          `<div>${links.map((href) => `<a href="${href}"></a>`).join("")}</div>`,
        ),
      ),
    ).toBe(
      [
        "div",
        "  a [href=/]",
        "  a [href=/feed/storefront]",
        "  a [href=/gaming]",
        "  a [href=https://music.youtube.com/]",
        "  a [href=…]  × 4",
      ].join("\n"),
    );
  });

  it("folds identical neighbours into one line with a count", () => {
    expect(
      outline(
        part(
          `<div id="items">${'<ytd-guide-entry-renderer><a id="endpoint" href="/@someone"></a></ytd-guide-entry-renderer>'.repeat(3)}</div>`,
        ),
      ),
    ).toBe(
      [
        "div#items",
        "  ytd-guide-entry-renderer  × 3",
        "    a#endpoint [href=…]",
      ].join("\n"),
    );
  });

  it("points at the kept parts", () => {
    const section = part(
      `<div><a id="endpoint" href="/"></a><div id="player-container-id"></div></div>`,
    );

    expect(outline(section)).toBe(
      [
        "div",
        "  a#endpoint [href=/] ← the Home entry",
        "  div#player-container-id ← the player",
      ].join("\n"),
    );
    expect(keptIn([section])).toEqual(["home", "player"]);
  });
});

describe("heldOf", () => {
  it("describes the held parts by the first of them", () => {
    const first = part(`<div><input name="search_query"></div>`);

    expect(heldOf([first, document.body], "search")).toEqual({
      count: 2,
      kept: ["searchBox"],
      page: "search",
      structure: ["div", "  input [name=search_query] ← the search box"].join(
        "\n",
      ),
    });
  });
});
