# Media player

`custom:glass-media`

Your music on the dashboard: what plays, its controls and the volume, with your library – playlists, albums, artists – to start something new. The cover's colours tint the card, or it keeps the material you give it.

![The player with the cover behind it](../images/cards/media.webp) ![Without the cover, white by day](../images/media/player.webp) ![Upright, on a narrow card](../images/media/vertical.webp)

## Uses

- **A room's player** – the speaker in that room, the others a tap away.
- **A music pop-up on a tablet** – the player and the library side by side, with a search.
- **A phone** – the player down to the dock, the library over it.
- **A screensaver** – the cover large while music plays, a clock when it doesn't.
- **A small pill** – what plays and play / pause, the volume by a drag.
- **A soundbar on the TV** – the film, the episode or the game that plays.

It is built for [Music Assistant](https://music-assistant.io), YouTube Music included, and plays with Sonos, Plex or any other player in Home Assistant – see [What it can play](#what-it-can-play).

## Quick start

```yaml
type: custom:glass-media
entity: media_player.living_room     # the player
entities:                            # more players – the card shows the one that's playing
  - media_player.kitchen
  - media_player.bathroom
```

You can also add it in Dashboard Studio, or with *Add card* in Home Assistant – look for **Media player**.

## Layouts

`show:` picks what the card holds, `layout:` its shape.

### Player and library

By default (`show: all`) the library lies over the player. While nothing plays it stays open; once music plays it slides up to a small handle, and a tap on the handle brings it back. It tucks itself away after a few seconds without a touch (`library_close`, 8 seconds, `0` keeps it open); `library_layout: below` puts it under the player for good.

![The player with the library's handle at the top](../images/media/all.webp)

### Just the player

`show: player` – the player alone. On a card 320 px wide or less the cover stands over it. Its library is then in the [sidebar](#the-sidebar).

![Just the player](../images/media/player.webp)

### Just the library

`show: library` – the library alone, always open, with the player's name at the top to switch players.

![Just the library](../images/media/library.webp)

### Tile

`layout: tile` – one pill with the cover, what plays and play / pause. The pill is the volume: drag along it. A tap on the cover opens the [sidebar](#the-sidebar) on the whole player – seeking, previous and next, shuffle and repeat.

![The player as a pill](../images/media/tile.webp)

### A tablet pop-up

The player on the left, the library on the right and a search in the header: two cards with the same players, one `show: player`, one `show: library`. They link up by themselves – pick another player on the left and the library follows, and what you tap in the library plays on it.

![The player and the library side by side](../images/media/popup.webp)

The pop-up's YAML:

```yaml
type: custom:bubble-card
card_type: pop-up
hash: "#music"
show_header: false
width_desktop: 1280px
cards:
  - type: custom:glass-popup-header
    name: Music
    icon: mdi:music-note
    search: true                      # a search field that searches the library below
    search_placeholder: Search music
    title_width: calc(max(340px, calc((100cqw - 22px) * 0.36 / 1.36)) - 20px)
  - type: custom:glass-panel
    glass: none
    layout: row
    gap: 16
    padding: 0
    align: stretch
    height: 624px
    cards:
      - type: custom:glass-panel
        role: sidebar                 # the side panel's dark glass
        padding: 22
        view_layout: { grow: 0, shrink: 0, basis: "max(340px, calc((100% - 22px) * 0.36 / 1.36))" }
        cards:
          - type: custom:glass-media
            entity: media_player.living_room
            entities: [media_player.kitchen, media_player.bathroom]
            show: player
      - type: custom:glass-media
        entity: media_player.living_room
        entities: [media_player.kitchen, media_player.bathroom]
        show: library
        view_layout: { grow: 1, basis: 0px }
```

### A phone

One card does both jobs. With `fill_height: true` it fills the screen down to the dock: the cover as large as it fits, the volume at the bottom. The library slides up over it from the handle.

| Player | Library |
| --- | --- |
| ![The player on a phone](../images/media/phone.webp "phone") | ![The library over it](../images/media/phone-library.webp "phone") |

### Screensaver

`layout: screen` – the cover large over a slowly drifting copy of itself, the song in big type, the time and date in the corner (`clock: false` hides them). With nothing playing it is a large clock. After five seconds without a touch the buttons fade away.

![The screensaver, right after a touch](../images/media/screen-touch.webp)

Put the card on its own in a dashboard (a panel view) and point your kiosk app's screensaver at that dashboard – whenever music plays, the screensaver shows it. The [Screensaver](screensaver.md) card shows the same over the tablet's whole screen, or a clock until something plays.

```yaml
type: custom:glass-media
entity: media_player.living_room
entities: [media_player.kitchen]
layout: screen
```

## Features

### Colour and material

With `art_background: true` the cover lies blurred under the glass and tints the card with its colours; the text turns dark or white so it reads. `art_glass` picks that glass – `liquid` (light) or `dark-liquid` – and at night the cover dims. Without the cover the card takes its material, and `controls_glass` and `accent_color` the buttons' and bars' – as this one, white by day.

| The cover behind it | Another cover |
| --- | --- |
| ![The cover's colours](../images/cards/media.webp) | ![Another cover's colours](../images/media/card-1.webp) |

### The controls

Play / pause is the solid button in the middle; it reacts the moment you press it, even if the player itself takes a few seconds to follow (Plex does). Previous, next, shuffle and repeat appear when the player supports them – shuffle and repeat light up when they're on, and repeat cycles through *all → one → off*. You can tap or drag the progress bar to jump in the song, and drag the volume bar to change the volume; the speaker icon on it mutes and unmutes.

A tap on the cover opens the visualizer, and holding it opens Home Assistant's more-info dialog (`hold_action`).

A title or an artist too long for the card drifts slowly to its end, glides back and waits a moment before it drifts again.

`volume_bar: vertical` puts the volume in a slim upright bar at the card's right.

### The visualizer

Tap the cover and it turns into the cover's own colours moving to the music; tap again for the cover. Swipe sideways to switch between three looks: **Ring** (blocks around the centre pushed out by the beat), **Bars** (bars up and down from a middle line) and **Orbit** (the cover breathing in a circle with dots of its colours around it). Your browser remembers your choice for every media card.

Home Assistant never gives the card the actual sound – the speaker plays it, not the browser – so the visualizer composes its own: a beat, hi-hats and a melody based on the song, following where you are in it. It pauses when you pause and takes almost no power. While something plays, that tap belongs to the visualizer. If you'd rather it did something else, set `visualizer: false` (**Visualizer** under **Controls** in the editor) and the cover uses `tap_action` instead.

### The library

The library shows what the player can browse, in rows just like a music app: what you've played, what's new, playlists, albums, artists and radio. Artists are round, albums and playlists square.

- **Swipe a row** sideways and the library up and down (with a mouse, drag). Inside a Bubble Card pop-up it never drags the pop-up along.
- **All ›** opens the whole row, and an artist opens their albums.
- **Tap a cover** to play it. A spinner shows until the player starts, and the card stays on that player meanwhile.
- **Hold a playlist or an album** (or right-click it) to open it: its cover, a play button and its tracks. Tap a track to play it – with [Music Assistant's token](#music-assistants-address-and-token-optional) the playlist then plays on from that track.

#### Search

If you turn on `search: true` in the [pop-up header](popup-header.md), you get a search field that's linked to the library in the same pop-up – there's nothing else to set. As you type, the library turns into a grid: first what matches in the rows already loaded, then, once you pause, what the player's own search finds (Music Assistant searches all of YouTube Music, for example). ✕, Esc or an empty field bring the rows back.

![Search](../images/media/popup-search.webp)

> In the web demo the search only finds what's already in the demo's library.

#### Your own rows

You can add covers of your own – a radio stream, a favourite playlist – and they come first, grouped into rows by `row`:

```yaml
favorites:
  - name: Morning radio
    image: /local/covers/radio.jpg
    row: Radio
    media_content_id: http://radio.example/stream.mp3
    media_content_type: music
  - name: Kitchen jazz
    source: Jazz FM          # or one of the player's sources
```

`library_sections` lets you pick which rows to show and in what order (by their titles), and `library: false` turns the library off.

### Players

List more players in `entities` and the card shows the one that's playing. When you pause, it stays on that player so play is right at hand, and it only moves on when another player starts. A tap on the player's name (▾) lists them all in the [sidebar](#the-sidebar); the one you pick stays until another one starts playing after it.

A tablet that lives in one room can stay with that room's speaker instead: with `follow_playing: false` the card always shows `entity`. You can still pick another player by hand – it stays while something plays on it, then the card goes back to its own.

### The sidebar

A tap on the player's name – or the speakers button – opens the card's sidebar: **Speakers** to pick the shown player, **Play together** to group speakers, **Library** for the shown player's library. The tile's sidebar starts with one more, **Player**: the whole player with everything its pill has no room for (`sidebar_player: true` adds it to any card). In a sidebar the volume is filled in the dashboard's accent colour.

In the editor the tabs are switches under **Controls**: **Player in the sidebar**, **Play together in the sidebar** and **Library in the sidebar**; **Sidebar opens on** (`sidebar_tab`) picks the first one shown. The editor offers only what the chosen layout uses. In YAML:

```yaml
type: custom:glass-media
entity: media_player.living_room
layout: tile
sidebar_tab: player         # player | play (Speakers) | group (Play together) | library
```

![The tile's sidebar: the whole player](../images/media/tile-sidebar.webp "phone")

| Speakers | Play together | Library |
| --- | --- | --- |
| ![The players to pick from](../images/media/players.webp) | ![Speakers to group](../images/media/speakers.webp) | ![The library in the sidebar](../images/media/sidebar-library.webp) |

A tap on a speaker under **Speakers** shows it and closes the sidebar (with a **Player** tab: shows it there); under **Play together** each speaker has its tick and volume. **Library** is on by default with `show: player`, and in another card's sidebar (`sidebar_tabs`); `sidebar_library: true` adds it to any card, `false` leaves it out – with it, a tap anywhere on the player opens the sidebar on the library. `speaker_panel: menu` shows the lists over the card instead.

Give each speaker its photo with `speaker_images`. A photo without a background (a PNG or WebP with transparency) stands on its tile best; shoot them all from the same angle – the front, slightly from above – so they look alike. Without a photo the speaker shows its icon.

```yaml
speaker_images:
  - entity: media_player.kitchen
    image: /local/devices/sonos-era-100.png
  - entity: media_player.office
    image: /local/devices/google-nest-mini.png
    name: Office            # optional: its name in the sidebar
speakers_glass: frosted     # the tiles' material (optional), speakers_color their colour
```

### Playing together

The button to the right of the volume bar lets you group speakers, so they all play the same thing. Tick a speaker and it joins, untick it and it leaves; each one keeps its own volume bar, and the button shows how many play along (`+1`).

You can only group players of the same kind – Sonos with Sonos, Chromecast with Chromecast – because that's what the speakers themselves can do. The card offers exactly those, from your whole home, not just the card's `entities`. `speakers: false` hides the button and the sidebar's **Play together** tab.

When you look at a silent speaker while others play together, a bar at the top shows what plays where, with **Join** to add this speaker.

### A soundbar on the TV

A Sonos soundbar connected to the TV over HDMI only tells Home Assistant that it plays *TV Audio*. If you list the devices connected to the TV in `tv_sources`, the card shows what's actually on instead: the film, episode, video or game, with its picture, the time and play / pause. The volume still belongs to the soundbar.

What the card can tell depends on what Home Assistant knows about each device:

| Device or app | What you need in Home Assistant | What the card shows |
| --- | --- | --- |
| Sonos soundbar | the Sonos integration (Music Assistant's player of it works too) | that it plays the TV's sound – its volume stays in the card |
| The TV | its integration, e.g. LG webOS | which input is on screen, so only the device on it counts (optional, but recommended) |
| Apple TV | the Apple TV integration | the app, the title and, when the app gives one, the picture; play / pause |
| Plex, Infuse on the Apple TV | the Plex integration – it adds a player for each Plex app (Plex for Apple TV, Infuse) | the film's or episode's poster and its title |
| YouTube on the Apple TV | [YouTube on TV](https://github.com/jorgediez/ha-youtube-on-tv) | the video's thumbnail and its channel |
| Live TV (SledovaniTV and the like) | a TV guide: the [EPG integration](https://github.com/jerod33/ha-epg) | the channel the programme is on (and its logo, see below) |
| PlayStation 5 | the PlayStation Network integration | the game and its cover |

> So far this has been tested with a Sonos Arc Ultra on an LG webOS TV, with an Apple TV 4K (Plex, Infuse, YouTube, SledovaniTV) and a PlayStation 5 plugged into the TV. Other soundbars, TVs and devices should work the same way when their integration reports what plays – if one doesn't, please [open an issue](https://github.com/martinargalas/glass-cards/issues).

In Dashboard Studio it's the **Soundbar on the TV** section: add the soundbar, pick the TV, then its devices – each with the TV's input from a list. In YAML:

```yaml
tv_sources:
  - speaker: media_player.living_room
    tv: media_player.lg_tv                 # optional: the TV, which knows the input on screen
    sources:
      - entity: media_player.plex_apple_tv # Plex on the Apple TV: the film's poster, the episode
        input: Apple TV
      - entity: media_player.apple_tv      # the Apple TV itself: the app and what it plays
        input: Apple TV
      - entity: media_player.playstation_5 # the game
        input: PS5
```

Each soundbar gets its own list. Of the devices that play or are paused, the card follows the one that changed last – you started, paused or switched something on it. When a device listed before it plays the same thing, that one shows instead, so put the richest one first: Plex knows the film and its poster, while the Apple TV knows only what the app tells it. A paused video still shows; an Apple TV on its home screen, or with only an app's menu open, counts as nothing playing. In the list of players, the soundbar shows what plays on the TV, with the small icon of the Apple TV's app (looked up in the App Store by the app's id).

Pictures from the TV that aren't square – a film's poster, a game's banner – show whole over a blurred copy of themselves. Two sources get more help:

- **Live TV in an app** (SledovaniTV and the like) tells only the programme. With a TV guide in Home Assistant – the [EPG integration](https://github.com/jerod33/ha-epg), a sensor per channel with its `channel_name` and `current_title` – the card finds which channel shows it, recordings too, and names it under the programme – with the channel's logo over the picture when the channel's sensor has the logo as its picture.
- **YouTube on an Apple TV** gives no picture of its own. Add [YouTube on TV](https://github.com/jorgediez/ha-youtube-on-tv) as a device listed above the Apple TV and the video's thumbnail shows, cut to a square.

Devices don't always say when you've moved on – a PlayStation may report the same game for an hour, and Plex may keep saying it plays long after you closed it. If your TV is in Home Assistant, add it as `tv` and give each device the `input` the TV calls it (its `source`, as the TV entity shows it). The card then only looks at the devices on the input that's on screen, and on any other input – an app of the TV itself, like Netflix – it shows the TV. Music from Music Assistant on the soundbar always comes first: the list only matters while the soundbar plays the TV's sound.

### Keyboard media keys

With `media_keys: true` you can control the card's player with your computer keyboard's media keys – play / pause, next and previous – even when the browser is minimised, Home Assistant is in a background tab or the card sits in a closed pop-up. Your system's own media controls (Control Center on macOS, the media flyout on Windows) show the song with its cover and work too.

Browsers only send media keys to a page that plays sound, so the tab plays a loop of silence (you'll see a speaker on it) – and browsers only allow that after you've clicked the page once, so click anywhere after Home Assistant loads. If you start Spotify or a YouTube video afterwards, it takes the keys over. This works in Chrome, Edge and Firefox; Safari is stricter and may not.

### What it can play

What you get – the library, search, grouping – depends on the player.

#### Music Assistant – recommended

If your speakers play through Music Assistant – Sonos, Chromecast, Sendspin, AirPlay and the rest – you get everything the card can do. All you need is the **Music Assistant integration in Home Assistant**; there's nothing extra to set up in the card.

- **Your library** is Music Assistant's: playlists, albums, artists and radio from every music source you've added to it.
- **YouTube Music** – add it to Music Assistant (Settings → Music providers → YouTube Music) and your YouTube Music library shows up in the card and plays on any of your speakers.
- **Search** goes through Music Assistant, so it searches the whole catalogue of your sources – all of YouTube Music, for example.
- **Grouping** works between speakers of the same kind, see [Playing in more rooms](#playing-together).

The card also understands Music Assistant's quirks. A Sonos playing Music Assistant's stream, for instance, reports *idle* when you pause it – the card still shows the song as paused, with the play button ready, instead of jumping to "nothing playing".

##### Music Assistant's address and token (optional)

Home Assistant passes most of Music Assistant on to the card, but not all of it. If you give the card Music Assistant's address and a token, it can ask Music Assistant directly and you also get:

- **Music Assistant's home** at the top of the library – *Top picks for you*, *Listen again*, your mixes and albums for you, just like in Music Assistant's own app;
- **every playlist and album with all its tracks** – tap a track and the playlist plays on from there;
- **each player's kind** (Sonos, Chromecast, AirPlay…) next to its name in the list of players.

```yaml
music_assistant_url: http://192.168.1.10:8095
music_assistant_token: eyJhbGciOi…   # Music Assistant → Settings → profile → tokens
```

> **⚠ Please read this before you add the token.** The token is stored in the dashboard's configuration as plain text, and your browser sends it straight to Music Assistant. Anyone who can open the dashboard's settings – or listen to the network traffic of a dashboard opened over plain `http` – can read it and use it to control your Music Assistant. Only fill it in if you're comfortable with that and you trust the network. The card works fine without it; you just won't see Music Assistant's home rows and the tracks of every playlist. This is a deliberate trade-off: it saves you from installing a separate integration just for this card.

Because the browser talks to Music Assistant directly, it has to be able to reach that address. Note that a dashboard opened over `https` can't reach Music Assistant on plain `http`.

#### Sonos with YouTube Music

Sonos speakers can play your YouTube Music too, and there are two ways to set it up:

**1. Hearted playlists in the Sonos app** – the quick one. Heart a YouTube Music playlist in the Sonos app (it lands in *My Sonos*) and it appears in the card's library for your Sonos speakers. It starts quickly and reliably, because Sonos plays it through its own YouTube Music service. The catch is that you only get the playlists you've hearted by hand. You don't need Music Assistant for this – the Sonos integration in Home Assistant is enough.

**2. Through Music Assistant** – the complete one. Add both the Sonos and the YouTube Music providers to Music Assistant, and your whole YouTube Music library and search are available on your Sonos speakers. For everything to play smoothly – pause, the song's progress, grouping – keep the **Sonos integration in Home Assistant** as well, next to Music Assistant's. Each speaker then exists twice in Home Assistant, and the card pairs them up on its own: the controls go through Music Assistant, while the speaker's own entity keeps the card informed.

#### Plex

Plex works through Home Assistant's Plex integration: the library shows what you played and added recently, your playlists and the music library. Home Assistant's Plex integration has no shuffle or repeat, so the card doesn't show them either – if you play Plex through Music Assistant (with Plex as one of its music sources), you get both.

#### Other Home Assistant players

Any `media_player` in Home Assistant works – a TV, an AV receiver, a Chromecast without Music Assistant. The card shows only the controls the player supports, so an Apple TV gets no shuffle and a radio no progress bar. If the player can browse its media, that's the library; if it can't, the library lists its sources (radio stations – inputs such as HDMI are left out).

##### YouTube Music on Chromecast speakers, without Music Assistant

> **Using Sonos, or speakers in Music Assistant?** This isn't for you – add YouTube Music to Music Assistant instead (see [Music Assistant](#music-assistant--recommended) and [Sonos with YouTube Music](#sonos-with-youtube-music)).

The [YouTube Music Player](https://github.com/KoljaWindeler/ytube_music_player) integration (HACS) plays YouTube Music on players Home Assistant itself can send a stream to – mainly Google Cast speakers and displays (Nest, Chromecast) through Home Assistant's Cast integration. The card then takes the library from it, for those speakers:

```yaml
type: custom:glass-media
entity: media_player.kitchen_nest
entities: [media_player.living_room_nest, media_player.bathroom_nest]
library_from: media_player.ytube_music_player   # YouTube Music's library for these speakers
```

Tapping a playlist tells YouTube Music to play it on the speaker you picked; next, pause and the rest then go to YouTube Music, which holds the queue. Sonos usually can't play the stream it hands over, and a speaker that belongs to Music Assistant is Music Assistant's to play – so for those, Music Assistant's own YouTube Music is the way.

To sign the integration in, follow [ytmusicapi's browser setup](https://ytmusicapi.readthedocs.io/en/stable/setup/browser.html) and copy the resulting `browser.json` to `/config/.storage/header_ytube_music_player.json`. Be aware that YouTube sometimes refuses to hand out a song's stream (`self decoded url return 403` in the log) – the speaker then has nothing to play. That's between the integration and YouTube; Music Assistant is the more dependable way.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `entity` | string | the player |
| `entities` | string[] | more players: the card shows the one playing (a tap on the name picks another) |
| `follow_playing` | boolean | with more players: move to the one that starts playing (default true); false: always `entity` – one picked by hand stays while something is on it |
| `name` | string | Name in the sidebar |
| `layout` | "card" \| "tile" \| "screen" | card (default), tile – one pill; screen – the whole screen (a kiosk's screensaver) |
| `clock` | boolean | layout screen: the time and the date (default true) |
| `show` | "all" \| "player" \| "library" | all (default): the player with its library; player: the player alone; library: the library alone, as a card of its own (beside the player, as in a pop-up's two sides) |
| `volume_bar` | "row" \| "vertical" | the card's volume: a bar under the player (row, default) or a slim upright one at its right (vertical) – the card and its player layout only, not stacked on a phone |
| `speakers` | boolean | the speakers to group with the one shown: the button by the volume and the sidebar's Play together tab (default true) |
| `speaker_panel` | "sidebar" \| "menu" | where the players to pick from (a tap on the player's name) and the speakers to group show: the card's sidebar – each speaker a tile with its photo and what it plays (sidebar, default) – or a list over the card (menu) |
| `sidebar_library` | boolean | the speakers' sidebar: a third tab with the shown player's library, and a tap on the player (not on its buttons, bars or cover) opens the sidebar on it (default: on with `show: player` and as one of the tabs in another card's sidebar, see `sidebar_tabs`) |
| `sidebar_tabs` | boolean | opened in another card's sidebar (a speaker's tile or appliance with the player as its `panel`): Player, Play together and Library as its tabs (default: on, off with `show: player`) |
| `sidebar_player` | boolean | the sidebar's Player tab: the whole player – cover, seeking, previous / next, volume (default: on with `layout: tile`) |
| `sidebar_tab` | "player" \| "play" \| "group" \| "library" | the tab the sidebar opens on: Player, Speakers (play), Play together (group) or Library (default: Player where there is one, Library after a tap on the player, else Speakers) – also with `sidebar_tabs` |
| `speaker_images` | { entity: string; image?: string; name?: string }[] | each speaker's photo in the sidebar – best without a background (a PNG / WebP with transparency) – and its name there |
| `library` | boolean | show: all – the player's library (playlists, albums, artists in rows): open while nothing plays, a handle on top while it does (default true) |
| `library_close` | number | opened while something plays: down again after this many seconds without a touch (default 8; 0 = stays) |
| `library_layout` | "sheet" \| "below" | show: all – the library as a sheet over the player (default, its handle on top), or below it |
| `favorites` | Pick[] | your own covers, the first row of the library |
| `library_from` | string | the library of another player for the others (YouTube Music Player's for Chromecast speakers): a tap plays it through that player on the one picked |
| `library_sections` | string[] | which rows of the library, in this order (their titles); default: all, played and new first |
| `tv_sources` | { speaker?: string; tv?: string; sources: (string \| { entity: string; input?: string })[] }[] | a speaker on a TV's HDMI (a Sonos soundbar): what the TV plays, from these players – the first one playing (or paused), in this order – while the speaker plays the TV's sound |
| `music_assistant_url` | string | Music Assistant's own address (`http://…:8095`) – with a token, the card talks to Music Assistant itself: its home's rows, every playlist's tracks, each player's kind (optional) |
| `music_assistant_token` | string | a token made in Music Assistant (Settings → profile → tokens) – stored in the dashboard in plain text: anyone who can read the dashboard's configuration can read it (optional, see the docs) |
| `media_keys` | boolean | the keyboard's media keys (play / pause, next, previous) play on this card's player – also with the window minimised or the card in a closed pop-up (default false) |
| `visualizer` | boolean | a tap on the cover shows a visualizer in its place – the cover's colours moving to the music (default true; false: the tap action) |
| `tap_action` | action | Tap |
| `hold_action` | action | Hold |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `art_background` | boolean | Blurred cover behind the glass |
| `art_glass` | "liquid" \| "dark-liquid" | the glass the cover's colours light: liquid (light) or dark-liquid; default by day and night (in a panel: by the panel) |
| `speakers_glass` | material | the sidebar's speaker tiles: their material and colour (default: a faint tint of the text) |
| `speakers_color` | string | Colour of the speakers (a tint of its material). |
| `fill_height` | boolean | the card as tall as the screen lets it: down to the dock (glass-dock, Bubble Card's buttons) |
| `controls_glass` | material | the buttons and bars: real liquid glass over the blurred art (default liquid-gl; dark-liquid-gl at night) |
| `volume_glass` | material | the upright volume bar's material (core/materials); default: liquid glass (WebGL) over the blurred cover, its frosted capsule on the card's plain colour |
| `volume_color` | string | Colour of the volume (a tint of its material). |
| `volume_buttons_glass` | material | the round buttons on the upright volume bar (mute, speakers); default: frosted glass, as the minimal thermostat's ▲ / ▼ |
| `volume_buttons_color` | string | Colour of the volume buttons (a tint of its material). |
| `controls_color` | string | Colour of the controls (a tint of its material). |
| `accent_color` | string | the volume and progress bars' fill in this colour instead of the cover's (e.g. a calm grey on a light tile) |
| `play_color` | string | the play / pause button in this colour, its icon white (`accent`: the dashboard's; default: graphite by day, light at night) |
<!-- /options -->

## Sidebar

The card can open a sidebar of your own – rows of entities (switches, buttons, values, choices,
graphs, gauges) and any card at all (glass, Home Assistant, HACS). Set it in the editor's
**Sidebar** section, and fill it in Dashboard Studio (**Edit the sidebar**) as you edit the
dashboard: click a row to change it, drag to reorder, “+” adds a row or a card.

```yaml
sidebar_opens: tap           # only tap here – none: the speaker button as before
sidebar_title: Living room   # its title (default: the card's name)
sidebar:
  switches: [light.floor_lamp]
  pills: [sensor.living_room_temperature]
  cards:
    - type: custom:glass-air-quality
      entity: sensor.living_room_air_quality
```

Everything else – its layout, the side it comes from, its size and header, its look, a footer, closing by
itself, opening it from another card or a `#link` – is on the [Sidebar](../sidebar.md) page; all of it
goes in `sidebar:`.

Here only a **tap on the speaker button** opens it (`sidebar_opens: tap`); the speaker list it opened before gives way to your sidebar.

## Tips

- `follow_playing: false` keeps a room's tablet on its own speaker; another one you pick stays only while it plays.
- `speaker_images` gives each speaker its photo in the sidebar – transparent PNGs, all shot from the same angle.
- `speakers: false` hides grouping; `library: false` the library.

---

[All cards](../README.md#the-cards) · [Pop-up header](popup-header.md) · [Look and feel](../appearance.md)
