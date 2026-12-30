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

`cards:` go between the title and the buttons – a [period bar](period-bar.md), [tabs](tabs.md), the [alarm's modes](security.md#in-a-pop-ups-header). Here the Devices pop-up: its categories as chips, its rooms as a drop-down.

![The Devices pop-up's header: chips and a drop-down](../images/popup-header/devices.webp)

### On a phone

A phone's header shows the pop-up's [bottom menu](popup.md#the-bottom-menu) – its periods or pages – and puts the header's cards in a row under it. The icon sits in the bar, the close button beside it. `dock: false` leaves the menu in the dock.

Drop-downs side by side share the width equally; one alone takes the end of the bar, beside the pop-up's name. A period bar and its kinds fit one row, the kinds as a drop-down, and the period shortens to the room there is: *Wednesday 12/30*, *Wed 12/30*, *12/30*.

![The Energy pop-up's header on a phone](../images/popup-header/phone.webp "phone")

### Beside a main menu

On a dashboard whose [dock is the main menu](dock.md) (`keep: true`), the header shows the pop-up's menu on a tablet too, as small buttons after its name. When that menu is periods and the header holds their [period bar](period-bar.md), it all fits one row: the period with its arrows in the middle, day / week / month / year as a drop-down at the end.

### The icon

`icon_place` says where the icon goes: `inline` in the bar, `apart` in a round of its own, or `none`. `show_name: false` leaves the icon alone, so tabs and filters have more room. `menu_glass` and `menu_color` are the look of the picked item; `menu_color: accent` colours the header's drop-downs too.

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

With `title_width` the field starts where the content under it starts (e.g. the library beside a side panel) and takes that column's width. See [A tablet pop-up](media.md#a-tablet-pop-up).

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `name` | string | Name |
| `show_name` | boolean | false: the icon alone, the name not shown – more room for tabs and filters (default true) |
| `icon` | string | Icon |
| `cards` | BaseCardConfig[] | Cards (YAML) |
| `title_width` | string | Where the cards start – e.g. 352px or 30cqw – in line with the content under a side panel |
| `close` | boolean | Close button |
| `bar_height` | number | the bar's height, px (default: the pop-up's `header_height`, else as the dashboard's own header or 56) |
| `close_size` | number | the close button's size, px (default: the pop-up's `close_size`, else as tall as the bar) |
| `dock` | boolean | on a phone: the pop-up's bottom menu (its periods, its pages) shown in the header, the header's cards in a row under it (default true) |
| `icon_place` | "none" \| "apart" \| "inline" \| "" | the pop-up's icon: `inline` – in the bar before the name; `apart` – a round of its own before the bar, without the name; `none`. Default: inline |
| `search` | boolean | a search field: what's typed searches the library of a media player card in the same pop-up |
| `search_placeholder` | string | the search field's text (default Search) |
| `buttons` | { name?: string; icon?: string; tap_action?: action; active?: condition; align?: "start" \| "end"; confirm?: boolean }[] | Buttons (name, icon, tap_action) |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `menu_glass` | material | the menu in a phone's header: the material of its open item (default: dark) |
| `menu_color` | string | the menu in the header: the colour of its open item; accent – the header's drop-downs too |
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
