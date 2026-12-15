# People

`custom:glass-people`

The people of the household as round avatars: a badge for home or away, where they are (the zone's name and icon), and their phone's battery as a ring. The idea follows [custom_card_person_info](https://ui-lovelace-minimalist.github.io/UI/usage/custom_cards/custom_card_person_info/) by [Jordan Janzen](https://github.com/jordandrako), from UI Lovelace Minimalist.

![Alex at home, Sam at work](../images/cards/people.webp)

## Uses

- **The top bar** – who's home, at a glance.
- **The side column** – with names and where they are.

## Quick start

```yaml
type: custom:glass-people
people:
  - entity: person.alex
    battery: sensor.alex_phone_battery
    battery_state: sensor.alex_phone_battery_state   # shows charging
  - entity: person.sam
    battery: sensor.sam_phone_battery
show_name: true
show_location: always      # always | away | never
```

## Layouts

### With names

`show_name: true` – each avatar with the name and where the person is, in a capsule – the picture at the top.

### Avatars only

The default – just the avatars, small enough for a dashboard's top bar (`size`, `gap`).

![In the rooms dashboard's top bar](../images/people/header.webp)

## Features

### Where and the battery

The badge says home or away, with the zone's icon (`zone_icons` for your own). `show_location` – the zone's name always, only while away, or never. The ring is the phone's battery, green while charging (`battery_state`); `battery_style: text` shows a number instead.

### Colour and material

On a panel the capsules take the panel's colours; `liquid: true` gives each person liquid glass even inside a panel – over the wallpaper.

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

The gesture counts anywhere on the card and takes it over from the card's own action (a tap on a slider then opens the sidebar – dragging still slides). With `double_tap` the first tap still does what it did.

## Tips

- `driving: binary_sensor.alex_driving` – a car badge while driving.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
