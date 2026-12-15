# Simple YouTube

- The popup's look is a copy of the design system in `~/.nixos/shared/design`: `src/entrypoints/popup/design/tokens.css` holds its palettes and font, `design.css` its roles and the parts the popup uses, rule for rule. It is a copy because that repository is private and the stores' reviewers build the extension from this one alone. A color, a size or a part changes in the system first and is copied here afterwards, and a component never writes one of its own.
- A report's page structure carries only tags, ids, classes, marker attributes and YouTube's own fixed links, never text, titles, labels, pictures or links to channels and videos, because a signed-in page names the viewer's subscriptions and issues are public.

## The README

- The README down to Installation is also the stores' description: its HTML (pictures, buttons, badges) shows on GitHub only and is left out of it, so whatever the stores must say is written in Markdown.
- Its pictures in `.github/assets/` are committed, made by `bun run readme` on a PC and never in CI, because it plays videos and YouTube is reported to refuse playback to browsers in data centers. A change to the popup, or to what the recommended settings hide, reruns it and commits the pictures with it.
- The before and after pictures show the recommended settings to a signed-out visitor, so they show what installing does and hold no account; videos from other channels are blurred because the README is public.

## The changelog is the release button

[`CHANGELOG.md`](CHANGELOG.md) is not documentation about releases, it is what causes them. A version section reaching `main` is a release request: Check passes, the Release workflow reads the newest section, and that version's tag, release notes, store uploads and the version the extension reports all follow from it. Nearly every push adds no section and releases nothing.

- **There is no `[Unreleased]` section here, and adding one is not how to record a change.** The parser rejects it. The file gains a section only when a release is cut, written then from the commits since the last tag.
- **Never add a version section unless the user asked for a release.** There is nowhere to park an entry: a section is a release.
- Write the commit message so the entry can be written from it later: what moved on the page or in the popup someone using the extension sees, and what that means for them.
- An entry follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/): the six categories in the specification's order, one line per change, written for the person using the extension. Internal work gets no entry.
- A release may open with `### Highlights`, above the categories: the few bullets somebody skims to learn what it is about, each `- **Theme** - what they can now do, and where`. Nothing appears there that is not already an entry below, so it is written last, from the ledger. A release whose answer is "bug fixes" has none, and then the section is absent rather than thin.
- Versions are `X.Y.Z` and move one step at a time; the stores take nothing else. `bun run notes` prints what the release page would say.

## After a push

A push is not done until its runs are. After every `git push`, watch the runs on the pushed commit to their end and report what each concluded.

- `gh run list --commit <sha>` lists them and `gh run watch <id> --exit-status` follows one. Both only read, so neither needs approval.
- On `main`, **Release** starts only once **Check** has completed, so it is not in the list right after the push: watch Check, then find the Release run that follows it and watch that too.
- When the push carries a version section, that Release run is the release. Confirm the tag, the GitHub release, and the `chrome`, `firefox` and `firefox-listing` jobs, which are the uploads to the stores and the Firefox listing.
- Report a failed run with its failing step's log, `gh run view <id> --log-failed`, and never re-run one without approval. When a store job alone failed, re-running that one job is the fix: re-running the whole workflow finds the release published and does nothing.
