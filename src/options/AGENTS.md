# Options

- Selectors find YouTube's parts by tags, attributes and links, never by its words, which follow the page's language; a word stands only where nothing else tells the part apart, as for the Shorts entries.
- The sidebar's Shorts entry is looked for only in the section that holds Home, because a subscribed channel can be called Shorts too.
- Mixes are told apart by the `RD` content id of a collection lockup, because the links of ordinary videos carry `start_radio=1` too.
- The watch page's `#secondary` and `#related` are matched without `ytd-watch-flexy` above them: for a signed-in viewer YouTube places the column outside it.
- Removing Shorts from feeds reaches search results and the Subscriptions feed only through their Include switches, off by default: there the viewer asked for what is listed.
- A pause lives in local storage, so pausing one browser never pauses another.
- Presets leave the block lists alone.
