<div align="center">
<img src="src/public/icons/logo.svg" width="96" alt="">
<h1>Simple YouTube</h1>
<p>Declutter YouTube: hide Shorts, short and watched videos, comments, recommendations and more, each with a switch of its own.</p>
<p>
<a href="https://chromewebstore.google.com/detail/simple-youtube/iecgbpoggpmlohjeojnjjihabobaaeek"><img alt="Chrome Web Store" src="https://img.shields.io/badge/Chrome_Web_Store-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white"></a>
<a href="https://addons.mozilla.org/en-US/firefox/addon/simple-youtube"><img alt="Firefox Add-ons" src="https://img.shields.io/badge/Firefox_Add--ons-FF7139?style=for-the-badge&logo=firefoxbrowser&logoColor=white"></a>
</p>
<p>
<img alt="Chrome Web Store rating" src="https://img.shields.io/chrome-web-store/rating/iecgbpoggpmlohjeojnjjihabobaaeek?label=Chrome%20rating">
<img alt="Latest version" src="https://img.shields.io/github/v/release/roman-16/simple-youtube?label=version">
<img alt="700+ users" src="https://img.shields.io/badge/users-700%2B-blue">
</p>
</div>

<picture>
<source media="(prefers-color-scheme: dark)" srcset=".github/assets/home-dark.webp">
<img alt="YouTube's home page before and after: the topic chips, the Shorts shelf and the sidebar's Shorts, Explore and More from YouTube are gone" src=".github/assets/home-light.webp">
</picture>
<p align="center"><sub>The home page, as installed</sub></p>

<picture>
<source media="(prefers-color-scheme: dark)" srcset=".github/assets/watch-page-dark.webp">
<img alt="A watch page before and after: the row of Shorts in the recommendations is gone" src=".github/assets/watch-page-light.webp">
</picture>
<p align="center"><sub>A watch page, as installed. Videos from other channels are blurred.</sub></p>

## Highlights

- **A switch for every part.** Shorts, comments, recommendations, shelves, end screens, view counts, the sidebar's extras and more, grouped by page. A change shows at once, without a reload.
- **See what it hid.** Under each switch, what it hid on the page you have open, such as `7 of 21 videos hidden on this page`.
- **Block channels and words.** Videos from channels you list, or with words you list in their titles, disappear everywhere but on the channel's own page.
- **Pause when you need it all.** For 10 minutes or an hour, then it hides again by itself.
- **On your phone too.** Firefox for Android, on m.youtube.com.
- **Private.** No account, no tracking, no requests of its own. It asks only to keep its settings, which sync through your browser, and to work on youtube.com.

<table>
<tr>
<td width="50%"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/screenshot-1-dark.png"><img alt="The popup's groups: every part of YouTube, a switch of its own" src=".github/assets/screenshot-1-light.png"></picture></td>
<td width="50%"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/screenshot-2-dark.png"><img alt="The Videos group: hide videos by length, by how much you watched, and more" src=".github/assets/screenshot-2-light.png"></picture></td>
</tr>
<tr>
<td width="50%"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/screenshot-3-dark.png"><img alt="The Blocked group: block channels and words" src=".github/assets/screenshot-3-light.png"></picture></td>
<td width="50%"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/screenshot-4-dark.png"><img alt="The menu: pause it for 10 minutes or an hour" src=".github/assets/screenshot-4-light.png"></picture></td>
</tr>
</table>

## Features

The popup shows the groups below as cards, in your browser's light or dark theme. A click on a group's name opens its switches, one group at a time, and under each switch it says what that switch hid on the page you have open, for example `2 hidden on this page` or, for short videos, `7 of 21 videos hidden on this page`. When YouTube has changed a part so that hiding it would take more of the page with it, the switch leaves it visible and says so, with a link to report it on GitHub, and the toolbar icon shows `!`. Each switch is listed with how it is set after installing, and your settings sync across your browser profile.

### Home feed

- **Remove posts**: hide community posts. (on)
- **Remove shelves**: hide the horizontal carousels, such as "Watch again" and "YouTube Playables". (on)
- **Remove suggestion prompts**: hide the "Not interested?" nudge cards. (on)
- **Remove topic chips**: hide the topic filter bar above the feed. (on)
- **Open Subscriptions instead**: the logo, Home and `youtube.com/` open the Subscriptions feed. (off)

### Watch page

- **Remove comments**. (off)
- **Remove recommendations**: the column goes and the video widens; a live chat or a panel you opened keeps its column. (off)
- **Remove end screens**: the creator's cards in the last seconds and the grid of suggestions after the video ends. (off)
- **Remove merch shelves**: merch, tickets and offers. (on)
- **Remove live chat**, chat replay included. (off)

### Search results

- **Remove shelves**: hide the shelves mixed into the results, such as "Latest from …" and "Channels new to you". (on)

### Videos

On the home feed and in the watch page's recommendations, optionally including the Subscriptions feed (off by default); search results and channel pages are never filtered.

- **Remove videos up to a length**: hide videos at or below a maximum length (default `1:00`, written as on a video's thumbnail). (on)
- **Remove watched videos**: hide videos watched at least to a share (default 90 %). (off)
- **Remove Mixes**, **Remove live streams**, **Remove upcoming streams**, **Remove members-only videos**. (off)
- **Remove view counts**: hide the views under every video title in a list, search and channel pages included; the count of the video you watch stays. (off)

### Blocked

Hide the videos of the channels you list, matched by the name YouTube shows, and of titles holding the words you list, matched as whole words, everywhere but the channel's own page. Case never matters. (empty)

### Shorts

- **Redirect to the video page**: open Shorts on the normal video page. (on)
- **Remove from feeds**: hide Shorts shelves and Shorts items in the home feed and the row of Shorts in a watch page's recommendations, optionally including search results and the Subscriptions feed (both off by default). (on)
- **Remove from the channel tabs**: hide the Shorts tab on channel pages. (off)
- **Remove from the sidebar**: hide Shorts in the sidebar and mini guide, and the Shorts tab of the bottom bar on a phone. (on)

### Sidebar and header

- **Remove Movies**, **Remove Music** and **Remove More from YouTube**: hide those parts of the sidebar. (on)
- **Remove the Create button**, **Remove voice search**, **Remove the notification bell**. (off)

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

Open YouTube and the switches apply at once, set as listed above. The popup opens from the toolbar icon, on Android from Firefox's menu under Extensions, and a change shows on the page without a reload.

If Simple YouTube makes YouTube better for you, a rating on the store helps others find it.

## Contributing

YouTube changes its pages without notice, so a switch can stop working. [Open an issue](https://github.com/roman-16/simple-youtube/issues/new) naming the switch and the page it failed on. Building, testing and releasing are in [CONTRIBUTING.md](CONTRIBUTING.md).
