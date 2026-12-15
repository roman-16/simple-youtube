# Contributing

## Development

Built with [WXT](https://wxt.dev), React and TypeScript. Requires [Bun](https://bun.sh) (a [devbox](https://www.jetify.com/devbox) config is included for a reproducible toolchain).

```bash
git clone https://github.com/roman-16/simple-youtube.git
cd simple-youtube
bun install
bun run dev        # dev server with hot reload (Chromium; use `wxt -b firefox` for Firefox)
bun run build      # production bundles for both browsers into .output/
bun run zip        # packaged zips for both browsers
bun run test       # unit tests
bun run typecheck  # type-check
bunx biome check . # format and lint checks
bun run store      # store listing: descriptions and screenshots into .output/store/
bun run readme     # the README's pictures into .github/assets/
bun run monitor    # live YouTube checked against the extension
bun run notes      # the version and the release notes CHANGELOG.md would publish
```

## When YouTube changes

Everything the extension hides is matched against YouTube's rendered markup, which YouTube renames without notice. `tests/fixtures/` therefore holds markup captured from real YouTube pages, desktop (`www.youtube.com`) and phone (`m.youtube.com`, prefixed `phone-`), and the tests assert against those instead of hand-written stand-ins. Pages captured signed in are anonymized: placeholder names, titles and ids stand in for the account's own. When a feature stops working, save the page it should have worked on, replace the matching fixture with the relevant element, and run `bun run test` to see which selector reality has moved away from.

Each feature's selectors live beside its switch in `src/options/schema.ts`; the content script builds its stylesheet from them, and the popup's counts query the same selectors.

No switch ever hides one of the kept parts listed beside the switches, such as the sidebar's Home entry, the search box or the player, or anything that contains one. When YouTube changes a page so that a switch's target would take a kept part with it, the switch leaves that part alone: the popup says `YouTube changed this part, so it stays visible.` under it and the toolbar icon shows `!` on that tab. Its **Report on GitHub** link opens a **YouTube changed a part** issue filled in with the switch, the page, the versions and the part's structure: its tags, ids, classes, marker attributes and YouTube's own links, without any text.

### The monitor

`bun run monitor` builds the extension, loads it in Chrome signed out with every switch on except Open Subscriptions instead, and visits YouTube's home page, a watch page, a search and a channel, each on the desktop and on the phone site. On each page it checks that the kept parts are there, that each switch finds and hides what is always there for a signed-out visitor, that the video lengths, titles and channel names it needs are read, and that no switch is held back. It prints one line per page and exits with 1 on any finding:

```console
$ bun run monitor
Home        desktop  passes
Watch page  desktop  passes
Search      desktop  Video titles: read for 0 of 20 videos
…

1 finding.
```

The Monitor workflow runs it every morning at 05:00 UTC and can be started by hand. A finding fails the run, GitHub emails the failure, and the run's page lists the findings. A finding means YouTube moved something the extension relies on: save the page, update its fixture and the selectors as above. A page it couldn't load says why, such as YouTube asking to sign in. GitHub pauses the schedule after 60 days without activity in the repository; resume it under Actions or with `gh workflow enable monitor.yml`.

## Releasing

[`CHANGELOG.md`](CHANGELOG.md) is the release button. Add a version section to it in [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) form and push it to `main`; that is the whole of it. The version, the tag, the release notes and the version the extension reports all come from that one section.

A section may open with `### Highlights` above the categories: the few bullets somebody skims to learn what the release is about, each restating an entry below it. A release that amounts to bug fixes has none. The section is written when the release is cut, from the commits since the last tag, so there is no `[Unreleased]` heading and a push that is not a release leaves the file untouched.

The **Release** workflow runs when **Check** passes on `main`, reads the newest section, and stops when its release is already published, which is what nearly every push does. Otherwise it builds the zips, tags the commit, publishes the GitHub release with the section as its notes, and then uploads to the Chrome Web Store and addons.mozilla.org and publishes the Firefox listing.

A release that failed before the GitHub release is finished by re-running the workflow: an existing tag is reused and its own commit released. The stores refuse a version uploaded twice, so a failed upload is re-run as that one job. `bun run test` holds the file to its format: versions are three numbers and move one step at a time, so after 3.5.1 the file may say 3.5.2, 3.6.0 or 4.0.0 and nothing else, and a `[YANKED]` section is never published again.

## Store listing

The listing is made from the repository: the summary is `description` in `package.json`, the description is the README down to Installation without its HTML (the pictures, buttons and badges show on GitHub only), and the four screenshots are taken by `bun run store` from the built popup (`scripts/store/listing.ts` holds their captions and states). Firefox's other fields (categories, tags, links) are in `store/firefox.json`.

- **Firefox**: the Release workflow publishes all of it to addons.mozilla.org after the upload.
- **Chrome**: the Web Store has no API for the listing, so after a change paste `description.txt` and upload the screenshots from `.output/store/` (or the release run's `store-listing` artifact) in the Developer Dashboard. The summary ships with the package.

## README pictures

`bun run readme` builds the extension and writes the README's pictures to `.github/assets/`: the four popup screenshots in light and dark, YouTube's home page and a watch page before and after with the recommended settings, and `social.png`, the card a link to the repository shows, which is uploaded by hand under Settings → Social preview. Run it after a change to the popup or to what the recommended settings hide, and commit the pictures with the change.

It runs on a PC, never in CI, because it plays videos, and YouTube is reported to refuse playback to browsers in data centers. It stays signed out: it first watches three of Blender's open films, because YouTube's home page is empty for a visitor without history, and it blurs every video from other channels. It stops with the reason when YouTube shows its cookie page, asks to sign in, shows no Shorts to hide, or when something from another channel would show unblurred.

The README's `700+ users` badge is fixed text, since no badge service reads the Chrome Web Store's count reliably; update it by hand.
