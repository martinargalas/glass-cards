# Room

`custom:glass-room-card`

A room as a tile: its photo or icon, its name, a small status ("23.7 °C · 1 light") and round buttons for its devices. The photo can stay grey while everything in the room is off and turn to colour as soon as something is on; the text over it goes dark or white, whichever stands out.

![The living room as a tile](../images/cards/room-card.webp)

## Uses

- **The main grid of rooms** – every room a tile, its lights and TV a tap away.
- **A phone's room strip** – one low row per room.
- **A room at a glance** – is anything still on?

## Quick start

```yaml
type: custom:glass-room-card
name: Living room
icon: mdi:sofa
layout: image-full                 # the photo edge to edge, buttons on a glass bar
bar_radius: 32                     # the bar with fully round ends
image: /local/rooms/living-room.jpg
image_color: active                # grey until something here is on
info:
  - entity: sensor.living_room_temperature
    precision: 1
entities:
  - entity: light.living_room
    icon: mdi:lightbulb-outline
  - entity: media_player.living_room_tv
    icon: mdi:television
    name: TV
```

## Layouts

### Image full

`layout: image-full` – the photo edge to edge, the name, the status and the buttons on a glass bar over it; `bar: split` puts them on capsules of their own – the picture at the top. `bar_radius` is how round the bar is, in px. A new card starts at 32, fully round ends; without it the bar follows the card's corners, so cards made earlier look the same. With `bar_glass: none` the name and buttons sit on the photo itself; white text gets a soft shade along the photo's bottom edge.

![Image full](../images/room-card/image-full.webp)

### Stacked

`layout: stacked` – the default: the photo (or the icon) above the buttons.

![Stacked](../images/room-card/stacked.webp)

### Image bottom

`layout: image-bottom` – the buttons on top, the photo under them.

![Image bottom](../images/room-card/image-bottom.webp)

### Image left and right

`layout: image-left` / `image-right` – the photo beside the buttons, the name as a header.

| Image left | Image right |
| --- | --- |
| ![Image left](../images/room-card/image-left.webp) | ![Image right](../images/room-card/image-right.webp) |

### Image background

`layout: image-background` – the photo across the top of the tile, the buttons in a row under it – for phones.

![Image background](../images/room-card/image-background.webp)

### Compact

`layout: compact` – a low strip: a round thumbnail, the name, the status, the buttons.

![Compact](../images/room-card/compact.webp)

## Features

### Text over the photo

The name, the status, the values in the corner and the icons on the bar take the colour that stands out on the photo under them: dark on a light one, white on a dark one. The card measures the photo once, counting in how it shows – greyed while off, dimmer at night. `ink: light` or `ink: dark` sets it by hand (*Text and icon colour* in the editor).

```yaml
ink: auto        # auto (default) | light | dark
```

### Photo in colour

`image_color: active` keeps the photo grey until something in the room is on; `image_entities` says which entities count (default: the card's buttons), `image_on` any condition of your own. `image_position` moves the photo's focus, `image_fade` and `image_opacity` how it fades into the tile.

### Photo in the lamps' light

`image_light: true` – the photo takes the light of the room: dimmed lamps darken it, warm ones turn it golden, cold or coloured ones tint it. Change the scene and the photo eases into it, no other pictures needed. The lamps are the lights in `image_entities`, else the card's buttons. By day the photo stays brighter than at night, as the windows light the room too. Works in `image-full` and `compact`.

### Buttons

Every button is an entity with its icon. It lights in `active_color` while on and toggles on a
tap. Make it do more with an action – e.g. a [menu](../actions-and-conditions.md#menus) with the
blind's positions, or `tap_action: { action: navigate, navigation_path: "#lights" }` to open a pop-up.
`rules` colour, animate or badge a button by state (a server that is *unhealthy* pulses orange).

`button_colors` picks where the colours come from: `kind` (default) – lights yellow, the rest blue; `accent` – lights yellow, the rest in the dashboard's accent; `theme` – everything in the theme's three colours: lights, players, the rest. Locks, alarms and sensors stay red, as a warning, and a button's own `active_color` always wins.

With a glass bar, labels under the buttons, badges and bigger buttons (`button_size`) stay inside it: the bar grows with them.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `name` | string | Name |
| `icon` | string | Icon |
| `show_name` | boolean | Show the name |
| `show_icon` | boolean | Classic layouts: the room icon (default on). |
| `entities` | RoomEntityConfig[] | Entities |
| `max_entities` | number | Max. entities |
| `columns` | number | Columns |
| `rows` | number | Rows |
| `layout` | "stacked" \| "image-bottom" \| "image-left" \| "image-right" \| "image-background" \| "image-full" \| "compact" | Layout |
| `status` | "auto" \| "info" \| "none" \| false | image-full / compact: the line under the name – `info` plus what is on (auto), `info` only, or none. |
| `status_below` | boolean | image-full: the status on a second line under the name (narrow tiles, phones) |
| `buttons` | "bar" \| "top-center" \| "top-end" | image-full: the buttons' capsule on the photo's top edge instead of in the bar (narrow tiles, phones) |
| `bar` | "full" \| "split" | image-full / compact: one glass bar across the tile with name, status and buttons (default), or split – a capsule as wide as the name and status, the buttons on a capsule of their own (wide tiles). |
| `bar_radius` | number | image-full: how round the bar's corners are, px (32: its ends are half-circles – what a new card starts with; left out: concentric with the tile, as cards made before it) |
| `button_colors` | ButtonColors | The colours of the buttons that are on: `kind` – lights yellow, warnings (locks, alarm, sensors) red, the rest blue (default); `accent` – the rest in the dashboard's accent; `theme` – lights, players and the rest in the theme's three colours. A colour of the button's own wins. |
| `button_gap` | number | Button gap (empty = even) |
| `image` | string | Image – URL (e.g. /local/rooms/kitchen.jpg) or an image. / camera. entity |
| `image_position` | string | Image position |
| `image_opacity` | number | Opacity |
| `image_fade` | number | How far the photo fades out, 0–100 (default 50). |
| `image_on` | condition | Full image only when (condition) |
| `image_entities` | string[] | On means – Empty = any of the buttons |
| `image_light` | boolean | image-full / compact: the photo takes the light of the room's lamps – its brightness and warmth follow theirs (a scene shows on it). The lamps are those in `image_entities`, else the card's buttons. |
| `ink` | "auto" \| "light" \| "dark" | text and icons over the photo: auto (default – dark on a light photo, white on a dark one), light, dark |
| `button_align` | "spread" \| "start" \| "center" \| "end" | image-background: spread over the full width (default), or packed left / centred / right. |
| `info` | (ValueOptions & { icon?: string; visible?: condition })[] | Corner values (YAML) |
| `contextual` | RoomEntityConfig[] | image-full / compact: up to two buttons left of the others, only while they are on (or `visible`) – music, a player. |
| `rules` | Rule[] | Rules (YAML) |
| `animation` | string | Animation |
| `tap_action` | action | Tap |
| `hold_action` | action | Hold |
| `double_tap_action` | action | Double tap |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `bar_glass` | "liquid" \| "dark-liquid" \| "frosted" \| "solid" \| "none" | image-full / compact: the bar's material – liquid glass (default), frosted, or none. |
| `bar_tint` | { color: number[] \| string; strength?: number } | image-full / compact: the bar's colour, as glass_tint: { color, strength }. |
| `active_color` | string | One colour for every button that is on (unless the button sets its own) – e.g. amber for a calm grid. |
| `image_color` | "always" \| "active" | Photo in colour |
| `button_size` | number | Button size (px, empty = automatic) |
<!-- /options -->

## Sidebar

The card can open a sidebar of your own – rows of entities (switches, buttons, values, choices,
graphs, gauges) and any card at all (glass, Home Assistant, HACS). Set it in the editor's
**Sidebar** section, and fill it in Dashboard Studio (**Edit the sidebar**) as you edit the
dashboard: click a row to change it, drag to reorder, “+” adds a row or a card.

```yaml
sidebar_opens: hold          # tap | double_tap | hold – none: no sidebar, the card as before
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

The gesture counts anywhere on the card, its buttons included (their own actions then give way to it). It takes the gesture over from the card's own `tap_action` / `hold_action`.

## Tips

- A washing machine button: `washer: true` – lit while it runs, like the [appliance](appliance.md) card.
- `contextual:` – buttons that show only while something is on (a game console while it's running).
- `max_entities` keeps a narrow tile to its most-used buttons.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
