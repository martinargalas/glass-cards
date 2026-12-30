# Activity

`custom:glass-activity`

What happened at home, day by day: what changed, to what, and who or which automation did it. It reads Home Assistant's own logbook, so there is nothing to set up besides picking the entities.

![Activity](../images/cards/activity.webp)

## Uses

- **An activity pop-up** behind a button on the dock.
- **Who unlocked the door** – with the person or the automation under each line.

## Quick start

```yaml
type: custom:glass-activity
groups:
  - name: Security
    entities:
      - lock.front_door
      - { entity: binary_sensor.garage_motion, name: Garage motion, icon: mdi:motion-sensor }
  - name: Family
    entities: [person.alex, person.sam]
```

## Features

### Filters

Each group is a filter, with **All** before them. In a pop-up with a [glass header](popup-header.md) they show in the header; `controls_in_header: false` keeps them in the card. Without groups list the entities under `entities`.

### What it shows

The last 48 hours (`hours`), the newest first, at most 100 lines (`limit`). It reads the logbook again whenever one of the entities changes. A motion sensor going quiet and an entity dropping out are left out. A tap on a line opens the entity.

The logbook keeps only what Home Assistant's recorder keeps – an entity left out of the recorder or the logbook is not here either.

### Icons

The round icons have no colour. `icon_style: colored` fills those whose entity was on, open or home at that time – with the accent, or the `color` of the group or the entity.

### In a pop-up

```yaml
type: custom:glass-popup
hash: "#activity"
fit: dashboard
header: false
cards:
  - type: custom:glass-popup-header
    name: Activity
    icon: mdi:timeline-clock-outline
  - type: custom:glass-panel
    glass: none
    tile_glass: home
    height: 100%
    padding: 0
    cards:
      - type: custom:glass-activity
        height: 100%
        groups: [ … ]
```

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `groups` | ActivityGroup[] | the filters: each a name and its entities |
| `entities` | (string \| ActivityEntity)[] | entities without a group (they show under All) |
| `hours` | number | how far back, in hours (default 48) |
| `limit` | number | at most this many lines (default 100) |
| `show_filters` | boolean | All and the groups' names on top (default on when there are groups) |
| `show_by` | boolean | who, or which automation, did it (default on) |
| `controls_in_header` | boolean | in a pop-up with a glass header: the filters in the header (default on) |
| `height` | string | the card's height (CSS; 100%: its cell's) – what is longer scrolls in it |
| `icon_style` | "plain" \| "colored" | the round icons: plain – no colour, a thin ring (default) – or colored: filled while on / open / home |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `filters_glass` | material | the filters: material and colour |
| `filters_color` | string | Colour of the filters (a tint of its material). |
| `icon_glass` | material | the round icons: material and colour |
| `icon_color` | string | Icon color |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
