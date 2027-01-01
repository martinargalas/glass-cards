# Pop-up

`custom:glass-popup`

A pop-up of its own – no [Bubble Card](https://github.com/Clooos/Bubble-Card) needed. It waits, unseen, in
the dashboard's pop-ups and opens over the page when the address gets its `#hash`: a dock's button, a
room card's tap, a link, `navigate` to `#lights`. Closing it takes the hash away again, so the same
button opens it next time and the dock lights the right button.

It comes up from the bottom edge, in the middle of a tablet or a computer and across the whole width of
a phone, in the same glass window a card's [sidebar](../sidebar.md) opens in.

On a glass dashboard it keeps out of the docks' way, as Bubble Card's pop-ups do there: a dock at the
screen's left or right stays beside it (the pop-up is centred in the room left), and the dock at the
bottom stays over it – the pop-up's bottom edge is the dashboard's, its lower corners rounded (on a phone it takes the whole screen, its content fading out where that dock is).
A tap on a floating dock's button – home, another page, a room – closes it, as does going to another page or back; its own button leaves it open.

![The Climate pop-up over the rooms dashboard](../images/rooms/heating.webp)

## Uses

A dashboard without Bubble Card – the [demo dashboard](../demo.md) uses it for all its pop-ups. Bubble Card's pop-ups keep working as before; use whichever you like, or both.

## Quick start

```yaml
type: custom:glass-popup
hash: "#lights"
name: Lights
icon: mdi:lightbulb-group
cards:
  - type: custom:glass-panel
    cards: [ … ]
```

Put it where the dashboard's pop-ups are – its `overlay`, or the hidden dashboard `overlay_source`
loads them from (see [Layout → Pop-ups](../layout.md#pop-ups)). In
[Dashboard Studio](../studio.md#pop-ups) **New pop-up** makes one.

## Features

### On a phone

A pop-up takes the whole screen, and its [header](popup-header.md#on-a-phone) holds its menu. A [dock at the top](dock.md) with `keep: true` stays over it; the pop-up then opens below that dock.

`phone_fill: true` gives the whole window below the header to one card with `height: 100%` – a calendar goes edge to edge, down under the dock at the bottom.

| Energy | Devices | Climate |
| --- | --- | --- |
| ![Energy on a phone](../images/rooms/phone-energy.webp "phone") | ![Devices on a phone](../images/rooms/phone-devices.webp "phone") | ![Climate on a phone](../images/rooms/phone-heating.webp "phone") |

### How it opens

On a tablet or a computer a pop-up slides up from the bottom. `opening: fade` shows it in its place at once and its cards rise in one by one, as a dashboard page's do.

`scrim` is what happens to the page behind it: `dim` (default), `blur`, `none`, or `frosted` – everything but the pop-up and the docks clouds over into milky glass, dark by night.

```yaml
opening: fade
scrim: frosted
```

When one pop-up opens in place of another, the window's glass stays and only its content changes.

### Its own header

The window has a title bar with the icon, the name and ×. For a glass bar with buttons instead, turn
it off and put a [Pop-up header](popup-header.md) first – its × closes the pop-up:

```yaml
type: custom:glass-popup
hash: "#energy"
header: false
cards:
  - type: custom:glass-popup-header
    name: Energy
    icon: mdi:solar-power-variant
  - …
```

`header_height` sets how tall the title bar – or that header card – is, `close_size` how large its ×:

```yaml
header_height: 64   # px
close_size: 48      # px
```

### The bottom menu

While a pop-up is open, the dashboard's dock at the bottom can show the pop-up's own menu in place of the rooms – within thumb's reach. The rooms come back when it closes. One setting, `bottom_menu`, says what it shows (in Dashboard Studio: the pop-up's **Bottom menu** section):

| `bottom_menu` | The dock shows | Also set |
|---|---|---|
| `off` | nothing of its own – the dock as it is | – |
| `pages` | its `pages` (each with its own cards), switched in place | `pages` |
| `dots` | its `pages` as dots on the pop-up's own button, the rooms stay – a tap on that button again turns to the next page, a dot picks one (a phone, or a dock without its button: the pages by name) | `pages` |
| `periods` | Day, Week, Month, Year – picked for the cards of one period group (a [period bar](period-bar.md), charts, figures – [how they follow it](../periods.md)) | `periods`, `period_group` (optional) |
| `popups` | other pop-ups – a tap opens that one, the open one lit (a theme: heating, schedule, air) | `menu_popups`, the same list in each of them |
| `buttons` | buttons of its own – each runs its `tap_action`, the one whose `active` holds lit (the cameras of a security pop-up) | `menu_buttons` |
| `select` | the choices of a select group as its card offers them – the rooms of [panels](panel.md) with a `room_group`, the picked one lit | `menu_group` (e.g. `devices_room`) |
| `hidden` | no dock at all while it is open – its filters in its header instead | – |

Left out: `pages` when it has pages, else `off`.

```yaml
type: custom:glass-popup
hash: "#energy"
bottom_menu: periods
period_group: energy                     # the period bar's group
periods: [day, week, month, year]        # default
cards:
  - type: custom:glass-popup-header
    cards:
      - type: custom:glass-period-bar
        group: energy
        parts: [now, nav]                 # the kinds are the dock's now
        center: true
```

```yaml
type: custom:glass-popup
hash: "#heating"
bottom_menu: popups
menu_popups:                             # the same in #schedule and #air
  - { name: Heating, hash: "#heating" }
  - { name: Schedule, hash: "#schedule" }
  - { name: Air, hash: "#air" }
```

```yaml
type: custom:glass-popup
hash: "#security"
bottom_menu: buttons
menu_buttons:                            # the camera shown: an input_boolean each
  - name: Entrance
    tap_action: { action: perform-action, perform_action: input_boolean.turn_on, target: { entity_id: input_boolean.camera_entrance } }
    active: { entity: input_boolean.camera_entrance, state: "on" }
  - name: Garden
    tap_action: { action: perform-action, perform_action: input_boolean.turn_on, target: { entity_id: input_boolean.camera_garden } }
    active: { entity: input_boolean.camera_garden, state: "on" }
```

The older `dock: { group, periods }` and `dock: { pages: [...] }` still work; Dashboard Studio writes them as `bottom_menu` with the next change.

### Glass pop-up or Bubble Card's?

Both work on a glass dashboard, and the cards inside them are the same. Some things are the glass
pop-up's own, though – they need its window (`custom:glass-popup`) and do nothing in a Bubble Card
pop-up:

| | Glass pop-up | Bubble Card pop-up |
| --- | :---: | :---: |
| Any cards inside, edited in [Dashboard Studio](../studio.md#pop-ups) | ✓ | ✓ |
| [Pop-up header](popup-header.md) – icon, name, buttons, close | ✓ | ✓ (with `show_header: false`) |
| A [period bar](period-bar.md) in it, and values, charts and headings [following the period](../periods.md) | ✓ | ✓ |
| Opening from a dock button, a link or an action (`#hash`) | ✓ | ✓ |
| [Pages](#options) (`pages`) – one window, several pages of cards | ✓ | – |
| [The bottom menu](#the-bottom-menu) – its pages, Day · Week · Month · Year or other pop-ups in the dock | ✓ | – |
| A card's controls in the header – e.g. the [schedule's](schedule.md) tabs, undo and settings (in Bubble Card's they stay on the card) | ✓ | – |
| `fit: dashboard` – over the dashboard's own box, beside its docks | ✓ | – |
| [`fit: page`](#a-page-of-the-dashboard) – a page of the dashboard instead of a window | ✓ | – |
| Its window's glass, material and colour as the rest of Glass Cards ([materials](../appearance.md)) | ✓ | Bubble Card's own background, blur and opacity |
| In Dashboard Studio: its pages as branches of the tree, the dock's click opening *Bottom menu* | ✓ | – |
| Bubble Card's own extras in its header (its buttons, sub-buttons, sliders) | – | ✓ |

With Bubble Card the period bar still drives the cards – it just sits in the header or in the
pop-up itself instead of the dock. Moving to a glass pop-up: Dashboard Studio's **New pop-up** makes one;
copy the cards into its `cards` ([step by step](../recipes-advanced.md#moving-from-bubble-card)).

### Where Bubble Card's pop-ups can be

Bubble Card has to stay installed. Its pop-ups work in all the places the glass ones do, a separate dashboard included –
you don't have to move anything:

| Where the pop-ups are | Glass pop-up | Bubble Card pop-up |
| --- | :---: | :---: |
| Inside the dashboard (`overlay`) | ✓ | ✓ |
| In a separate dashboard (`overlay_source: { dashboard: … }`), also shared by several | ✓ | ✓ |
| In a separate dashboard kept in YAML files | ✓, shown only | ✓, shown only |
| On another page of the same dashboard (`overlay_source: { view: … }`) | ✓ | ✓, without its *horizontal buttons stack* – each page needs its own |
| **Move inside** in Dashboard Studio (separate dashboard → this one) | ✓ | ✓, its *horizontal buttons stack* too |
| Both kinds side by side | ✓ | ✓ |

**Bubble Card's older format** – a pop-up in a vertical stack, or one followed by its cards in a section – works as well.
Since version 3.2 Bubble Card itself asks you to migrate such pop-ups to its standalone format, and shows that message
over the dashboard. Migrate them in Home Assistant's own editor, where Bubble Card's button for it is: with the pop-ups in
a separate dashboard, do it there, before you click **Move inside**.

### Costs nothing until it opens

A closed pop-up is an empty element: its cards are made when it opens and dropped when it closes, and
only an open one follows the states of the house.

### A page of the dashboard

With `fit: page` a pop-up is kept among the pop-ups and opened by its `#hash`, but its cards are drawn in the
dashboard itself, as one of the pages its dock switches. No window: it scrolls with the page, other pop-ups open
over it, and its tabs can sit [at a dock](tabs.md).

```yaml
overlay:
  - type: custom:glass-dock
    group: page            # the dock's pages
    items:
      - { icon: mdi:home-variant-outline, name: Home, id: home }
      - { icon: mdi:sofa-outline, name: Rooms, link: "#rooms" }
  - type: custom:glass-popup
    hash: "#rooms"
    fit: page
    name: Rooms
    cards: [ … ]
```

It needs a dock with a `group` and a button linking to the pop-up, and a panel holding a card shown for that
group (`visibility` with `condition: select`), where the page goes. Without them it opens as a window over the
dashboard, as `fit: dashboard`. Pop-ups from `overlay_source` always open as a window.

### In Dashboard Studio

Its settings are laid out as a [sidebar's](../sidebar.md): **Settings** – the cards in it, *Window*
(hash, title, icon, title bar), *Pages*, *Bottom menu* (what the dock shows while it is open), *Size*
(its width, or over the dashboard), *Layout* (the gap), *Behaviour*; **Appearance** – the window, its cards and groups, its buttons and chips, each a glass
and a colour (copy / paste their look as anywhere else); **Advanced** – padding, align, justify,
corners. The preview draws it as the dashboard does (over the dashboard's box with `fit: dashboard`),
and a click on one of its cards picks that card. Its bottom menu is lent to the preview's dock: pick a page
there to edit that page's cards, a period to see its charts for it, another pop-up to open it. A click
on the dock itself picks the pop-up with *Bottom menu* (and *Pages*) open – the dock's items are set
there, not in the dashboard's dock.

In the tree a pop-up with pages shows each page as a branch of its own (*Shown* on the one in the
preview): its cards are there all the time, a click on a page – or on a card of it – shows that page.

## Options

| Option | Type | What it does |
| --- | --- | --- |
| `hash` | string | **Required.** What opens it, e.g. `"#lights"` |
| `name` | string | Its title |
| `icon` | string | Its icon, by the title |
| `cards` | list | What is in it, one under another |
| `fit` | string | `width` (default): its `width`, from `top`. `dashboard`: over a glass dashboard's own box on a tablet or computer – beside its docks, within its top, left and right edges, with the corners and the inner edge of the panel filling the dashboard. `screen`: the whole screen, over the dashboard's docks too – a camera, a keypad, a ringing alarm (a phone's is the whole screen either way). `page`: [a page of the dashboard](#a-page-of-the-dashboard), no window. A card with `height: 100%` fills the window in both |
| `width` | length | On a tablet or a computer (`540px`); a phone's whole width |
| `top` | length | Its distance from the screen's top (`0`) |
| `header` | boolean | The title bar (default `true`) |
| `close_button` | boolean | The × in the title bar (default `true`) |
| `header_height` | number | The height of the title bar, or of a pop-up header card in it, px |
| `close_size` | number | The size of its ×, px (`44`; a pop-up header card's: as tall as its bar) |
| `header_sticky` | boolean | The title bar, or a pop-up header card on top, stays while the cards scroll under it (default `true`) |
| `gap` | number | Between its cards, px (`14`: a glass dashboard's between its header and its cards; a `glass-popup-header` on top has no room of its own under it then) |
| `padding` | string | Around its cards, e.g. `0 4px` |
| `align` | string | Its cards across the column: `stretch` (default), `start`, `center`, `end` |
| `justify` | string | Along it: `start` (default), `center`, `end`, `space-between`, `space-evenly` |
| `glass` | string | Its own glass (liquid, frosted, light, solid…); empty: the window's dark or light glass |
| `glass_tint` | object | A colour over its glass: `{ color: [r, g, b], strength: 30 }` |
| `tile_glass` / `tile_tint` | string / object | Its cards' glass and colour (empty: each card as it is) |
| `control_glass` / `control_tint` | string / object | Its cards' buttons, chips, values, switches and − / + |
| `background_opacity` | number | Without `glass`: how much of the window's own colour shows, 0–100 (80 by day, 74 by night). `0` with a blur shows only the page behind it, blurred – Bubble Card's `bg_opacity` |
| `background_blur` | number | Without `glass`: how much it blurs the page behind it, px (30) – Bubble Card's `bg_blur` |
| `scrim` | string | Behind it: `dim` (default), `blur` or `none` |
| `close_outside` | boolean | A tap beside it closes it (default `true`) |
| `auto_close` | number | Closes after this many seconds untouched |
| `radius` | number | Its top corners, px (`30`) |
| `card_radius` | `concentric` \| number | Its cards' corners: `concentric` – the window's corners less the room around the cards; a number – px. Empty: each card's own (the dashboard's `--glass-radius` / `--glass-radius-large`) |
| `pages` | list | Its pages in one window: `{ name, hash?, auto_close?, cards }` – `cards` stay on top of each, the page's own below |
| `bottom_menu` | string | While open, the dock at the bottom shows: `off`, `pages`, `dots`, `periods`, `popups`, `buttons`, `select` or `hidden` (see [The bottom menu](#the-bottom-menu)). Default: `pages` when it has pages, else `off` |
| `periods` | list | `bottom_menu: periods`: the kinds, of `day`, `week`, `month`, `year` (all four) |
| `period_group` | string | `bottom_menu: periods`: the period group its cards follow (the default group) |
| `menu_popups` | list | `bottom_menu: popups`: `{ name, hash }` of each pop-up in the menu |
| `menu_buttons` | list | `bottom_menu: buttons`: `{ name, tap_action, active }` of each button – lit while its `active` condition holds |
| `dock` | object | Older form of the bottom menu: `{ group, periods }` or `{ pages }` – still read |
