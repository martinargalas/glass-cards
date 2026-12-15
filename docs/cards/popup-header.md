# Pop-up header

`custom:glass-popup-header`

A glass header for a pop-up – a [glass pop-up](popup.md), or one of [Bubble Card](https://github.com/Clooos/Bubble-Card) by [Clooos](https://github.com/Clooos) – whose own header is hidden: the icon and name on a bar of liquid glass, any cards in the middle (a period bar…), buttons on the right and a round close button.

![The Energy pop-up's header with its period bar](../images/cards/popup-header.webp)

## Uses

- **Every pop-up** – one header that looks like the rest of the dashboard.
- **A pop-up's controls** – periods, tabs, the alarm's modes or a search, right in its header.

## Quick start

```yaml
type: custom:glass-popup-header
name: Energy
icon: mdi:solar-power-variant
buttons:
  - name: All lights on
    icon: mdi:lightbulb-group
    tap_action:
      action: perform-action
      perform_action: light.turn_on
      target: { entity_id: all }
    confirm: true          # ✕ / ✓ first
cards:
  - type: custom:glass-period-bar
```

Set the pop-up's own header off – `header: false` on a [glass pop-up](popup.md), `show_header: false` on Bubble Card's – and put this card first. Its × closes either. A card's controls lent to the header (the [schedule's](schedule.md) tabs) only come in a glass pop-up – see [Glass pop-up or Bubble Card's?](popup.md#glass-pop-up-or-bubble-cards)

## Features

### Cards in the middle

`cards:` go between the title and the buttons – a [period bar](period-bar.md), [tabs](tabs.md), the [alarm's modes](security.md#in-a-pop-ups-header). Here the Devices pop-up: its categories as chips, its rooms as a drop-down, no name beside the icon.

![The Devices pop-up's header: chips and a drop-down](../images/popup-header/devices.webp)

### Buttons

`buttons:` – round icons, or capsules with a `name`, each with its own `tap_action`. `confirm: true` asks first: the button turns into ✕ / ✓.

### Search

`search: true` puts a search field in the header. What's typed searches the library of a [media player](media.md) card in the same pop-up – the two find each other, nothing to link. `search_placeholder` is its text; ✕ or Esc empties it, and so does closing the pop-up. On a phone (a header narrower than 560 px) the field takes the whole bar and the title gives way.

```yaml
type: custom:glass-popup-header
name: Music
icon: mdi:music-note
search: true
search_placeholder: Search music
title_width: calc(max(340px, calc((100cqw - 22px) * 0.36 / 1.36)) - 20px)   # right above the library
```

With `title_width` the field starts where the content under it starts (e.g. the library beside a side panel) and takes that column's width. See [A player and its library side by side](media.md#a-player-and-its-library-side-by-side).

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `name` | string | Name |
| `icon` | string | Icon |
| `cards` | BaseCardConfig[] | Cards (YAML) |
| `title_width` | string | Where the cards start – e.g. 352px or 30cqw – in line with the content under a side panel |
| `close` | boolean | Close button |
| `search` | boolean | a search field: what's typed searches the library of a media player card in the same pop-up |
| `search_placeholder` | string | the search field's text (default Search) |
| `buttons` | { name?: string; icon?: string; tap_action?: action; active?: condition; align?: "start" \| "end"; confirm?: boolean }[] | Buttons (name, icon, tap_action) |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `bar_glass` | material | Material of the bar – see [Materials](../appearance.md#materials). |
| `bar_color` | string | Colour of the bar (a tint of its material). |
| `icon_glass` | material | Material of the icon – see [Materials](../appearance.md#materials). |
| `icon_background` | string |  |
| `buttons_glass` | material | Material of the buttons – see [Materials](../appearance.md#materials). |
| `buttons_color` | string | Colour of the buttons (a tint of its material). |
| `off_glass` | material | Material of the off – see [Materials](../appearance.md#materials). |
| `off_color` | string | Colour of the off (a tint of its material). |
| `close_glass` | material | Material of the close – see [Materials](../appearance.md#materials). |
| `close_color` | string | Colour of the close (a tint of its material). |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
