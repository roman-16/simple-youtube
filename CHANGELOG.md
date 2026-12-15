# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Adding a version section here is what publishes a release, so this file is the one place a version is decided: see [Releasing](CONTRIBUTING.md#releasing). Versions that shipped before this file existed are on the [releases page](https://github.com/roman-16/simple-youtube/releases).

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
