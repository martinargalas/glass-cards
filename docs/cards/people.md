# People

`custom:glass-people`

The people of the household as round avatars: a badge for home or away, where they are (the zone's name and icon), and their phone's battery as a ring. The idea follows [custom_card_person_info](https://ui-lovelace-minimalist.github.io/UI/usage/custom_cards/custom_card_person_info/) by [Jordan Janzen](https://github.com/jordandrako), from UI Lovelace Minimalist.

![People](../images/cards/people.webp)

**Good for:** the side column or the top bar.

## Quick start

```yaml
type: custom:glass-people
people:
  - entity: person.alex
    battery: sensor.alex_phone_battery
    battery_state: sensor.alex_phone_battery_state   # shows charging
  - entity: person.sam
    battery: sensor.sam_phone_battery
show_location: away        # always | away | never
```

## Tips

- `battery_style: text` shows the battery as a number instead of a ring.
- `zone_icons: { Work: mdi:briefcase }` – your own icon for a zone.
- `driving: binary_sensor.alex_driving` – a car badge while driving.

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

The sidebar is a panel of one column – its parts one under another. In `sidebar`, `order` sets them
top to bottom (`top` – what the card shows by itself, `switches`, `buttons`, `pills`, `selects`,
`counters`, `charts`, `meters`, `cards`; the rest follow in that order), `gap` the px between them,
`padding`, `align` (stretch | start | center | end), `justify`, and `icon` an icon by its title.

`side: left` brings it in from the left edge (default right – e.g. with the dock on the right). Its look
is set as a panel's levels: `glass` / `glass_tint` the window itself, `tile_glass` / `tile_tint` the cards
in it and the boxes of its groups and graphs, `control_glass` / `control_tint` its buttons, chips, values,
switches and − / + (and the controls of its cards). Glass: liquid | dark-liquid | frosted | light | flat |
solid | home | none; a tint is `{ color: [r, g, b], strength: 0–100 }`.

The gesture counts anywhere on the card and takes it over from the card's own action (a tap on a slider then opens the sidebar – dragging still slides). With `double_tap` the first tap still does what it did.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `people` **required** | PersonConfig[] |  |
| `size` | number | Size (px) |
| `show_name` | boolean | Show name |
| `show_location` | "always" \| "away" \| "never" | Show location |
| `show_battery` | boolean | Show battery |
| `battery_style` | "text" \| "ring" | `text` – icon + % next to the avatar; `ring` – progress ring around the avatar. |
| `gap` | number | Gap (px) |
| `align` | "start" \| "center" \| "end" | Alignment |
| `liquid` | boolean | Liquid glass (WebGL) around each person even inside a panel – over the wallpaper. |

<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
