# Options

- Selectors find YouTube's parts by tags, attributes and links, never by its words, which follow the page's language; a word stands only where nothing else tells the part apart, as for the Shorts entries.
- Every hiding selector carries the guard against the kept parts in `KEPT`, so a YouTube change that widens a switch's target leaves the page as it is instead of hiding it. A part some switch means to hide never goes in that list, and kept parts are named without `:has()`, which CSS cannot nest.
- In the browser only the guard raises an alarm, never a part found missing: a page still loading looks the same, and users must never see a false one. Parts gone missing are the monitor's to find.
- YouTube serves two sidebars at once, separate sections and one section with collapsible groups, so every sidebar rule is checked against both fixtures and never hides the section that holds Home.
- In the sidebar with sections, the whole Explore section goes once Remove Movies and Remove Music are both on, so its heading never stands over what is left of it.
- The collapsed sidebar's More entry is matched by its link ending in `#`: it leads nowhere and only opens its menu, and its word follows the page's language.
- The sidebar's Shorts entry is matched only as a direct entry of the section that holds Home, because a subscribed channel can be called Shorts too and channels always sit a level deeper.
- Mixes are told apart by the `RD` content id of a collection lockup, because the links of ordinary videos carry `start_radio=1` too.
- The watch page's `#secondary` and `#related` are matched without `ytd-watch-flexy` above them: for a signed-in viewer YouTube places the column outside it.
- Removing Shorts from feeds reaches search results and the Subscriptions feed only through their Include switches, off by default: there the viewer asked for what is listed.
- A pause lives in local storage, so pausing one browser never pauses another.
- Presets leave the block lists alone.
