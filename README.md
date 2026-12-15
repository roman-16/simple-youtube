# Simple YouTube

A lightweight browser extension that declutters YouTube. It hides Shorts, short and watched videos, the home feed's shelves, the watch page's comments and recommendations, search shelves, blocked channels and words, and the sidebar's and header's extras, and lets you turn every feature on or off from the extension popup. Available for Chrome and Firefox, Firefox for Android included.

## Features

Every feature is individually toggleable. Defaults are listed below, and your settings sync across your browser profile.

- **Home feed**
  - **Remove posts**: hide community posts. (on)
  - **Remove shelves**: hide the horizontal carousels, such as "Watch again" and "YouTube Playables". (on)
  - **Remove suggestion prompts**: hide the "Not interested?" nudge cards. (on)
  - **Remove topic chips**: hide the topic filter bar above the feed. (on)
  - **Open Subscriptions instead**: the logo, Home and `youtube.com/` open the Subscriptions feed. (off)
- **Watch page**
  - **Remove comments**. (off)
  - **Remove recommendations**: the column goes and the video widens; a live chat or a panel you opened keeps its column. (off)
  - **Remove end screens**: the creator's cards in the last seconds and the grid of suggestions after the video ends. (off)
  - **Remove merch shelves**: merch, tickets and offers. (on)
  - **Remove live chat**, chat replay included. (off)
- **Search results**
  - **Remove shelves**: hide the shelves mixed into the results, such as "Latest from …" and "Channels new to you". (on)
- **Videos**: on the home feed and in the watch page's recommendations, optionally including the Subscriptions feed (off by default); search results and channel pages are never filtered.
  - **Remove videos up to a length**: hide videos at or below a maximum length (default `1:00`, written as on a video's thumbnail). (on)
  - **Remove watched videos**: hide videos watched at least to a share (default 90 %). (off)
  - **Remove Mixes**, **Remove live streams**, **Remove upcoming streams**, **Remove members-only videos**. (off)
  - **Remove view counts**: hide the views under every video title in a list, search and channel pages included; the count of the video you watch stays. (off)
- **Blocked**: hide the videos of the channels you list, matched by the name YouTube shows, and of titles holding the words you list, matched as whole words, everywhere but the channel's own page. Case never matters. (empty)
- **Shorts**
  - **Redirect to the video page**: open Shorts on the normal video page. (on)
  - **Remove from feeds**: hide Shorts shelves and Shorts items in the home feed, optionally including search results and the Subscriptions feed (both off by default). (on)
  - **Remove from the channel tabs**: hide the Shorts tab on channel pages. (off)
  - **Remove from the sidebar**: hide Shorts in the sidebar and mini guide, and the Shorts tab of the bottom bar on a phone. (on)
- **Sidebar and header**
  - **Remove Movies**, **Remove Music** and **Remove More from YouTube**: hide those parts of the sidebar. (on)
  - **Remove the Create button**, **Remove voice search**, **Remove the notification bell**. (off)

The popup shows the groups as cards, in your browser's light or dark theme. A click on a group's name opens its switches, one group at a time. Under each switch it says what that switch hid on the page you have open, for example `2 hidden on this page` or, for short videos, `7 of 21 videos hidden on this page`.

### Pause

The ⋯ menu in the popup's header pauses the extension for 10 minutes or 1 hour: every YouTube tab shows everything until the time is up, then hides again without a reload. The popup says until when, with a way to resume at once. A pause stays on the browser it was made in.

### Presets

The ⋯ menu also holds three presets, each of which can be undone for 8 seconds. None of them touches the block lists.

- **Reset to recommended**: the default configuration.
- **Turn everything on**: enable every feature.
- **Turn everything off**: disable every feature.

### Phones

On Firefox for Android the extension works on m.youtube.com. The popup opens from Firefox's menu, under Extensions, and lists only the features the mobile site has; settings made on the phone stay on the phone.

## Installation

- **Chrome**: install from the [Chrome Web Store](https://chromewebstore.google.com/detail/simple-youtube/iecgbpoggpmlohjeojnjjihabobaaeek).
- **Firefox**, on the desktop and on Android: install from [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/simple-youtube).

Once installed, open YouTube and the extension applies your configuration automatically. Click the toolbar icon to open the popup and adjust settings; changes take effect live.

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
bun run notes      # the version and the release notes CHANGELOG.md would publish
```

### Releasing

[`CHANGELOG.md`](CHANGELOG.md) is the release button. Add a version section to it in [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) form and push it to `main`; that is the whole of it. The version, the tag, the release notes and the version the extension reports all come from that one section.

A section may open with `### Highlights` above the categories: the few bullets somebody skims to learn what the release is about, each restating an entry below it. A release that amounts to bug fixes has none. The section is written when the release is cut, from the commits since the last tag, so there is no `[Unreleased]` heading and a push that is not a release leaves the file untouched.

The **Release** workflow runs when **Check** passes on `main`, reads the newest section, and stops when its release is already published, which is what nearly every push does. Otherwise it builds the zips, tags the commit, publishes the GitHub release with the section as its notes, and then uploads to the Chrome Web Store and addons.mozilla.org and publishes the Firefox listing.

A release that failed before the GitHub release is finished by re-running the workflow: an existing tag is reused and its own commit released. The stores refuse a version uploaded twice, so a failed upload is re-run as that one job. `bun run test` holds the file to its format: versions are three numbers and move one step at a time, so after 3.5.1 the file may say 3.5.2, 3.6.0 or 4.0.0 and nothing else, and a `[YANKED]` section is never published again.

### Store listing

The listing is made from the repository: the summary is `description` in `package.json`, the description is this README from its first line to the end of Features, and the four screenshots are taken by `bun run store` from the built popup (`scripts/store/listing.ts` holds their captions and states). Firefox's other fields (categories, tags, links) are in `store/firefox.json`.

- **Firefox**: the Release workflow publishes all of it to addons.mozilla.org after the upload.
- **Chrome**: the Web Store has no API for the listing, so after a change paste `description.txt` and upload the screenshots from `.output/store/` (or the release run's `store-listing` artifact) in the Developer Dashboard. The summary ships with the package.

### Fixtures

Everything the extension hides is matched against YouTube's rendered markup, which YouTube renames without notice. `tests/fixtures/` therefore holds markup captured from real YouTube pages, desktop (`www.youtube.com`) and phone (`m.youtube.com`, prefixed `phone-`), and the tests assert against those instead of hand-written stand-ins. Pages captured signed in are anonymized: placeholder names, titles and ids stand in for the account's own. When a feature stops working, save the page it should have worked on, replace the matching fixture with the relevant element, and run `bun run test` to see which selector reality has moved away from.

Each feature's selectors live beside its switch in `src/options/schema.ts`; the content script builds its stylesheet from them, and the popup's counts query the same selectors.
