# Dock

`custom:glass-dock`

An icon bar floating at the bottom, on one capsule of liquid glass – like the macOS Dock. Its buttons switch the dashboard's pages, or open pop-ups by their `#link` – [glass pop-ups](popup.md) or Bubble Card's. The current one is lit.

![The rooms dashboard's dock: its rooms](../images/cards/dock.webp)

## Uses

- **Navigation on a wall tablet or a phone** – rooms at the bottom, places at the side.
- **A pop-up's periods** – lent to a pop-up while it is open.

## Quick start

```yaml
type: custom:glass-dock
group: page               # buttons with an id switch pages – no pop-ups needed
indicator: dot
items:
  - { icon: mdi:home-outline, name: Rooms, id: home }
  - { icon: mdi:lightbulb-group-outline, name: Lights, id: lights }
  - { icon: mdi:thermometer, name: Climate, id: climate }
```

Put it in the dashboard's `overlay:` so it floats over everything. Cards show for a page with `visibility: [{ condition: select, group: page, id: lights }]` – see [Layout → Pages](../layout.md#pages-without-pop-ups).

## Layouts

### At the bottom

The default – the picture at the top: one capsule floating at the bottom of the screen. `labels: true` with `show_icons: false` gives names instead of icons.

### At the side

![The dock at the side: two capsules](../images/dock/side.webp)

`side: left` (or `right`) stands the dock up as a column at the screen's edge, centred on it – for the general places of a dashboard, while a second dock at the bottom switches its rooms. The dashboard keeps room for it: its layout starts beside the dock. A button's `name` shows in a small tip beside it, and `break: true` starts a capsule of its own from that button.

```yaml
overlay:
  - type: custom:glass-dock
    side: left
    items:
      - { icon: mdi:home-variant-outline, name: Home, home: true }
      - { icon: mdi:lightbulb-group-outline, name: Lights, link: "#lights" }
      - { icon: mdi:lightning-bolt-outline, name: Energy, link: "#energy" }
      - { icon: mdi:cctv, name: Security, link: "#security", break: true }   # a second capsule from here
      - { icon: mdi:broom, name: Cleaning, link: "#cleaning" }
  - type: custom:glass-dock
    group: room
    items:
      - { icon: mdi:sofa-outline, name: Living room, id: living }
      - { icon: mdi:bed-outline, name: Bedroom, id: bedroom }
```

## Features

### The highlight

When another button lights up, the dark highlight divides like a cell: a drop of it swells out towards the new button, still joined to it by a neck that thins as it travels, and the old one shrinks away once they part. To a button in another capsule the drop flies over the gap. A pop-up's pages with addresses of their own (its Schedule page's `#schedule`) keep its button lit.

Hold the highlight and drag it: it follows your finger and picks the button you let it go on. With a mouse just drag it, no holding.

### More buttons than fit

The dock is never wider than the screen. The buttons that don't fit scroll inside the capsule – swipe them, turn the mouse wheel over them or drag them with a mouse – and fade out at an end that has more. The highlight dragged to such an end scrolls on to them by itself. The current button comes into view.

### Badges and pages

`badge: sensor.glass_notifications` on a button shows how many important messages wait – see [Notifications → A number on the dock's button](notifications.md#a-number-on-the-docks-button).

With a paged panel (`pages: true`, see [Panel → Pages](panel.md#pages)) the room picked shows the pages as dots under its name (beside it at the side); a tap on it again turns to the next page, a dot picks one.

### Lent to a pop-up

![The dock lent to the Energy pop-up](../images/dock/popup.webp)

A [glass pop-up](popup.md#the-bottom-menu) with `bottom_menu: periods` borrows the dock at the bottom while it is open: the capsule springs to its new size and shows the pop-up's periods (Day, Week, Month, Year) instead of the rooms, the highlight dividing between them as it does between rooms. Closing the pop-up – its ×, Home or another button at the side – gives the rooms back the same way. A dock at a side or in a panel is never lent.

### With pop-ups

```yaml
items:
  - { icon: mdi:home, home: true }          # closes any pop-up
  - { icon: mdi:lightbulb-group, link: "#lights" }
  - { icon: mdi:radiator, link: "#heating" }
```

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `items` | DockItem[] |  |
| `group` | string | the select group the buttons' `id`s pick in (core/select) |
| `inline` | boolean | In a panel instead of floating |
| `columns` | number | Buttons per row – More buttons make more rows in one rounded panel |
| `indicator` | "pill" \| "light" \| "dot" | Open pop-up |
| `labels` | boolean | the names beside the icons (at the bottom or inline; at the side they are tips) |
| `show_icons` | boolean | with labels: false hides the icons – the names alone (`icons:` is their look, as on every card) |
| `side` | "bottom" \| "left" \| "right" \| "inline" | at the screen's bottom (default), a column at its left or right edge, or `inline` (in a panel) |
| `align` | string | Centred under the area – A dashboard area's name (e.g. main); empty = the screen |
| `bare` | boolean | Icons only, no glass capsule |
| `scroll` | boolean | The full width – for phones |
| `fade` | boolean \| number | Fade what scrolls under it – The page fades into the wallpaper above the dock |
| `collapse` | number | at the bottom: after this many seconds untouched it shrinks to the picked button alone (its name, its pages) – a tap opens it again |

<!-- /options -->

## Tips

- `scroll: true` – the full width (phones). Only at the bottom. Buttons that don't fit scroll with or without it.
- `fade: true` – what scrolls under the dock dissolves into the wallpaper. Only at the bottom.
- `collapse: 6` – left alone 6 s, the bottom dock shrinks to the open button (its name and page dots stay); a tap opens it again. A paged panel with `pages_avoid_dock` keeps its cards above the shrunk dock.
- `bare: true` – icons only, no capsule.
- `inline: true` (or `side: inline`, as the editor writes it) – in a panel instead of floating (e.g. in the side column), `columns` per row.
- The buttons that aren't open take their colour from the wallpaper behind each of them – dark over a light part, white over a dark one – and follow it as the page scrolls. A colour of your own: `--glass-dock-icon` in the dashboard's or the theme's styles (`--glass-dock-ink-dark` / `--glass-dock-ink-light` tune the two automatic ones).

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
