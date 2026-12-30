# Dock

`custom:glass-dock`

An icon bar floating at the bottom, the top or a side of the screen, on one capsule of liquid glass – like the macOS Dock. Its buttons switch the dashboard's pages, or open pop-ups by their `#link` – [glass pop-ups](popup.md) or Bubble Card's. The current one is lit.

![The rooms dashboard's dock: its rooms](../images/cards/dock.webp)

## Uses

- **Navigation on a wall tablet or a phone** – rooms at the bottom, places at the side.
- **A phone's two bars** – rooms at the top, pages at the bottom.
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

### At the top

`side: top` – the same capsule at the top of the screen. The cards start below it and scroll under it.

![The rooms at the top of a phone](../images/dock/top.webp "phone")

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

### Another place on a phone

One dock can sit at the side of a tablet and at the bottom of a phone. In Dashboard Studio: **On a phone**, **Small on a phone**, **Names on a phone** and **Full width on a phone**; in YAML the phone's settings go under `responsive`:

```yaml
type: custom:glass-dock
side: left
items: [...]
responsive:
  mobile:
    side: bottom
    compact: true         # smaller buttons, the names small under the icons
    labels: true
```

`stretch: true` makes the dock as wide as the screen, the buttons sharing the width.

![The rooms dashboard on a phone: rooms at the top, pages at the bottom](../images/rooms/phone-home.webp "phone")

### A status pill

`status` puts a card in a capsule of its own after the buttons, at the bottom or the top. A [status bar](status-bar.md#one-at-a-time) with `layout: rotate` fits best: the alarm, the power from the grid, one after another.

![Rooms with a status pill](../images/dock/status.webp)

```yaml
type: custom:glass-dock
side: top
group: room
items: [...]
status:
  type: custom:glass-status-bar
  layout: rotate
  items:
    - { entity: alarm_control_panel.home_alarm, icon: mdi:shield-check-outline, text: Secured }
    - { entity: sensor.active_power, icon: mdi:arrow-down-bold, format: power, abs: true }
```

`status_glass: none` leaves the card alone, without a capsule, and `status_place: edge` puts it in the screen's right corner while the buttons stay in the middle – e.g. [who is home](people.md):

```yaml
status_place: edge
status_glass: none
status: { type: custom:glass-people, size: 34, people: [person.alex, person.sam] }
```

### A main menu

`keep: true` on a dock at the top or bottom makes it the dashboard's main menu: it stays while a pop-up is open, and a pop-up's own pages or periods show in the pop-up's header instead of in the dock. The pop-ups its buttons open – and those of a dock at the side – are then pages like the others: without a close button, left by another button and not closing by themselves. No other pop-up shows a close button either (a room's, opened from its card), and a tap beside any of them – or beside another page's cards, or on the lit button again – goes to the menu's first page. On a phone a dock at the **top** with `keep: true` stays as well: every pop-up opens below it, its button lit, and a tap on the lit button – there or in the tab bar at the bottom – goes home. A dock at the bottom works as usual there.

```yaml
type: custom:glass-dock
side: top
keep: true
labels: true
group: page
items:
  - { id: home, name: Home }
  - { id: rooms, name: Rooms }
  - { name: Climate, link: "#heating" }
```

### Height and width

`size` is how thick the dock is: its height at the bottom or top, its width at a side. Its buttons, icons and names grow and shrink with it. `length` is the other way: its width at the bottom or top, its height at a side – in px or as a share of the screen. The buttons spread over it.

```yaml
size: 80         # px; default 66, compact 54
length: 60%      # or 700, 50vw…; default as long as its buttons
responsive:
  mobile:
    size: 58     # a phone's own
```

In Dashboard Studio: **Size**, with **Height on a phone**.

### Distance from the edge

`offset: 20` puts the dock 20 px from its edge of the screen – at a side as well as at the top or bottom.

### The highlight

When another button lights up, the dark highlight divides like a cell: a drop of it swells out towards the new button, still joined to it by a neck that thins as it travels, and the old one shrinks away once they part. To a button in another capsule the drop flies over the gap. A pop-up's pages with addresses of their own (its Schedule page's `#schedule`) keep its button lit.

Hold the highlight and drag it: it follows your finger and picks the button you let it go on. With a mouse just drag it, no holding.

### More buttons than fit

The dock is never wider than the screen. The buttons that don't fit scroll inside the capsule – swipe them, turn the mouse wheel over them or drag them with a mouse – and fade out at an end that has more. The highlight dragged to such an end scrolls on to them by itself. The current button comes into view.

### Badges and pages

`badge: sensor.glass_notifications` on a button shows how many important messages wait – see [Notifications → A mark on the dock's button](notifications.md#a-mark-on-the-docks-button).

With a paged panel (`pages: true`, see [Panel → Pages](panel.md#pages)) the room picked shows the pages as dots under its name (beside it at the side); a tap on it again turns to the next page, a dot picks one.

### Tabs at a dock

A [Tabs](tabs.md#at-a-dock) card with `dock: left` shows its tabs here, in a capsule of their own after the dock's buttons, while the page it is on is shown – the floors of a house on the page of rooms, for example.

### Lent to a pop-up

![The dock lent to the Energy pop-up](../images/dock/popup.webp)

A [glass pop-up](popup.md#the-bottom-menu) with `bottom_menu: periods` borrows the dock at the bottom while it is open: the capsule springs to its new size and shows the pop-up's periods (Day, Week, Month, Year) instead of the rooms, the highlight dividing between them as it does between rooms. Closing the pop-up – its ×, Home or another button at the side – gives the rooms back the same way. A dock at a side or in a panel is never lent. On a phone a [pop-up header](popup-header.md#on-a-phone) shows the menu itself.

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
| `inline` | boolean | in a panel instead of floating |
| `status` | BaseCardConfig | a card in a capsule of its own after the buttons (at the bottom or top) – e.g. a status bar with `layout: rotate` |
| `status_place` | "beside" \| "edge" | where that capsule stands: beside the buttons (default) or at the screen's right edge |
| `keep` | boolean | its buttons stay while a pop-up is open: the pop-up's own menu (its pages, periods) goes to its header instead. On a phone a dock at the top stays too, the pop-ups open below it; one at the bottom works as usual |
| `columns` | number | Buttons per row – More buttons make more rows in one rounded panel |
| `indicator` | "pill" \| "light" \| "dot" \| "accent" | the open button: a dark segment (pill, default), a white one (light), one in the accent colour (accent), or a dot |
| `labels` | boolean | the names beside the icons (at the bottom or inline; at the side they are tips) |
| `show_icons` | boolean | with labels: false hides the icons – the names alone (`icons:` is their look, as on every card) |
| `side` | "bottom" \| "top" \| "left" \| "right" \| "inline" | at the screen's bottom (default) or top, a column at its left or right edge, or `inline` (in a panel) |
| `offset` | number | how far from its edge of the screen, in px (default 10 at a side, 8 at the top, 6 at the bottom) |
| `size` | number | how thick it is, px: at the bottom or top its height, at a side its width (default 66, `compact` 54) – buttons, icons and names grow and shrink with it; 36 to 160 |
| `length` | number \| string | how long it is: at the bottom or top its width, at a side its height – px, or a CSS length ("60%" of the screen). The buttons spread over it; those that don't fit scroll. Empty: as long as its buttons. `stretch` and `scroll` win over it |
| `compact` | boolean | smaller buttons; with `labels` the names stand small under the icons |
| `stretch` | boolean | at the screen's top or bottom: as wide as the screen, 16 px from its sides, the buttons sharing the width |
| `align` | string | Centred under the area – A dashboard area's name (e.g. main); empty = the screen |
| `bare` | boolean | Icons only, no glass capsule |
| `scroll` | boolean | The full width – for phones |
| `fade` | boolean \| number | Fade what scrolls under it – The page fades into the wallpaper above the dock |
| `collapse` | number | at the bottom: after this many seconds untouched it shrinks to the picked button alone (its name, its pages) – a tap opens it again |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `status_glass` | material \| "none" | its material; none: the card alone, without a capsule |
| `status_color` | string | the status capsule's colour |
| `pill_glass` | material | the open button's highlight: its material |
| `pill_color` | string | the open button's highlight: its colour |
<!-- /options -->

## Tips

- `scroll: true` – the full width (phones). At the bottom or the top. Buttons that don't fit scroll with or without it.
- `fade: true` – what scrolls under the dock dissolves into the wallpaper. Only at the bottom.
- `collapse: 6` – left alone 6 s, the bottom dock shrinks to the open button (its name and page dots stay); a tap opens it again. A paged panel with `pages_avoid_dock` keeps its cards above the shrunk dock.
- `bare: true` – icons only, no capsule.
- `inline: true` (or `side: inline`, as the editor writes it) – in a panel instead of floating (e.g. in the side column), `columns` per row.
- The buttons that aren't open take their colour from the wallpaper behind each of them – dark over a light part, white over a dark one – and follow it as the page scrolls. A colour of your own: `--glass-dock-icon` in the dashboard's or the theme's styles (`--glass-dock-ink-dark` / `--glass-dock-ink-light` tune the two automatic ones).

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
