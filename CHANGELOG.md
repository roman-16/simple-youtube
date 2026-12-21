# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Adding a version section here is what publishes a release, so this file is the one place a version is decided: see [Releasing](CONTRIBUTING.md#releasing). Versions that shipped before this file existed are on the [releases page](https://github.com/roman-16/simple-youtube/releases).

## [3.9.0] - 2026-12-21

### Changed

- Built with newer versions of the libraries it uses.

## [3.8.0] - 2026-12-15

### Fixed

- **Remove Movies**, **Remove Music** and **Remove More from YouTube** hide their entries in the collapsed sidebar too.

## [3.7.0] - 2026-12-15

### Highlights

- **A YouTube change no longer hides YouTube** - when YouTube moves things so that a switch would take the sidebar's Home entry, the search box, the player or another essential part with it, the switch leaves that part visible, says so in the popup and puts `!` on the toolbar icon. **Report on GitHub** under the switch opens an issue with the details already filled in.

### Added

- The toolbar icon shows `!` on a tab where a switch is held back, and the popup says "YouTube changed this part, so it stays visible." under that switch.
- **Report on GitHub** under a held-back switch opens an issue filled in with the switch, the page, the versions and the part's structure, without any text from the page.

### Changed

- A switch leaves a part visible once it holds the sidebar's Home entry, the logo, the search box, the player, a channel's tabs, the page area or the phone's bottom bar or header, instead of hiding it with them.

## [3.6.0] - 2026-12-15

### Highlights

- **YouTube's new sidebar** - the default switches leave Home, You and Subscriptions in place instead of hiding the whole sidebar, and Movies and Music each have a switch of their own.

### Changed

- **Remove Explore** is split into **Remove Movies** and **Remove Music**, both on. If you had turned Remove Explore off, turn the two off again.

### Fixed

- YouTube's new sidebar keeps Home, You and Subscriptions: the sidebar switches hide only Movies, Music and the More group, not the whole sidebar.
- **Remove from the sidebar** leaves a subscribed channel called Shorts in YouTube's new sidebar.

## [3.5.1] - 2026-12-11

### Fixed

- **Remove from the sidebar** under Shorts hides the sidebar's Shorts entry again.
