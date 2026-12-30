# Notifications

`custom:glass-notifications`

Your home's messages in one place: a list of alerts with filters by category, or one pill with the most important message – the others counted (+2), a tap opens them. Two kinds: messages your automations send, and alerts defined in the card that show while their condition holds. What needs a reaction lights the dock's button.

![The alerts list](../images/cards/notifications.webp)

## Uses

- **An alerts pop-up** behind a bell on the dock – everything that happened, filtered by category.
- **A wall tablet's top bar** – the one message that matters now.
- **Alerts from your sensors** – a window left open before rain, a freezer too warm.

## Quick start

```yaml
type: custom:glass-notifications
entity: sensor.glass_notifications     # optional: messages from automations
alerts:
  - id: window_open
    level: warning                     # info | warning | alert
    icon: mdi:window-open-variant
    title: Bedroom window is open
    message: It's going to rain
    condition:
      entity: binary_sensor.bedroom_window
      state: "on"
```

## Layouts

### List

`place: list` – every message in a list of its own, for an alerts pop-up behind a dock button. On top the filters: **All**, **Unread** (newer than when this user last opened it – remembered per user in Home Assistant) and one per category. Each row: a round icon tinted by its level (warning orange, alert red) or its category's colour, the title and text, when (*now*, *30 min ago*, *Yesterday, 18:14*) and ×. A tap on a row with a `link` goes there.

![The list](../images/cards/notifications.webp)

```yaml
type: custom:glass-popup
hash: "#alerts"
name: Alerts
icon: mdi:bell-outline
cards:
  - type: custom:glass-popup-header
    name: Alerts
    icon: mdi:bell-outline
  - type: custom:glass-panel
    glass: home
    cards:
      - type: custom:glass-notifications
        entity: sensor.glass_notifications
        place: list
        categories:                      # optional – the default is these three
          - { id: security, name: Security, icon: mdi:shield-home-outline, link: "#security" }
          - { id: devices, name: Devices, icon: mdi:devices }
          - { id: energy, name: Energy, icon: mdi:lightning-bolt-outline, color: "#e0a43a" }
```

### Tiles

`row_style: tiles` – each row of the list a glass tile of its own; `row_glass` is their material.

![The list as tiles](../images/notifications/tiles.webp)

### Pill

`place: block` takes a full line, `between` the free space beside the cards before it: one pill with the most serious message, the others counted beside it. A tap opens them all under it.

![One message in a pill](../images/notifications/pill.webp)

`place: overlay` lies over its panel only while there's a message, where `overlay_position` says (`top`, `middle`, `bottom`, each also `-left` / `-right` – a shorter pill at that side).

## Features

### A mark on the dock's button

What needs a reaction lights the button that opens the list. In a glass pop-up the card gives the dock's button that opens it a badge by itself – also while the pop-up is closed, with the card's own alerts counted too.

![The bell on the dock with its mark](../images/notifications/dock.webp)

```yaml
badge: important        # important (default) – alerts with Important on, messages sent with important: true; all; none
badge_style: dot        # count (default) – the number; dot – a mark only
badge_glass: frosted    # its material (default: solid red) and colour (badge_color)
```

Only **important** messages count – everything else waits in the list until opened. Tapping one in the list takes it off the count (`script.glass_notify_ack`); it stays in the list until dismissed. A dock button outside a pop-up names the sensor itself:

```yaml
type: custom:glass-dock
side: left
items:
  - icon: mdi:bell-outline
    name: Alerts
    link: "#alerts"
    badge: sensor.glass_notifications
```

### Which message shows

`between`, `block` and `overlay` show one message: the most serious (alert, then warning, then info),
the newest of those first. The others are counted beside it (+2); a tap opens them all.

### Messages from automations

Copy [`packages/glass_notifications.yaml`](../../packages/glass_notifications.yaml) to your
`config/packages/` – it adds the sensor `sensor.glass_notifications` and two scripts. Then, from
any automation:

```yaml
- action: script.glass_notify
  data:
    id: washer_done            # the same id replaces the message
    level: info                # info | warning | alert
    title: Washing is done
    icon: mdi:washing-machine
    ttl: 900                   # seconds; info expires after 15 min by default, the rest stays
```

`script.glass_notify_dismiss` (with the `id`) removes it on every screen. Dismissing an alert
hides it for an hour everywhere.

Messages send their category, and may send a link and `important`:

```yaml
- action: script.glass_notify
  data:
    id: mower_stuck
    level: alert
    category: devices
    important: true            # counted on the dock's button until tapped in the list or dismissed
    link: "#garden"            # a tap on it in the list opens this pop-up
    icon: mdi:robot-mower-outline
    title: The mower is stuck
```

The list keeps every message a week (`keep`, in seconds) or until dismissed; the bar's pill still
shows info messages only for their `ttl` (15 min).

### Where a message leads

A tap on a message opens its own `link`. Without one it opens the `link` of its category – a security message the Security pop-up.

### The filter in the pop-up's header

`controls_in_header: true` moves the filters from over the list into the pop-up's [glass header](popup-header.md) – on a phone they are a drop-down there. `show_name: false` in the header leaves its icon alone, so they have the room:

```yaml
- { type: custom:glass-popup-header, name: Alerts, icon: mdi:bell-outline, show_name: false }
- { type: custom:glass-notifications, place: list, entity: sensor.glass_notifications, controls_in_header: true }
```

In the editor: **Filters in the pop-up's header** on the list, **Name beside the icon** on the header.

Or pick the filter with a card of your own: give the list a `filter_group` and put [tabs](tabs.md) with the same `group` in the [pop-up header](popup-header.md).

![Alerts on a phone, the filter in the header](../images/rooms/phone-alerts.webp "phone")

```yaml
- type: custom:glass-popup-header
  name: Alerts
  icon: mdi:bell-outline
  cards:
    - { type: custom:glass-tabs, group: alerts-filter, style: dropdown }
- type: custom:glass-notifications
  place: list
  entity: sensor.glass_notifications
  filter_group: alerts-filter
  filters: false            # no filters over the list itself
```

### Alerts from your sensors

**Where the alerts come from** holds both sources: the sensor of messages from automations (with a
note when the package isn't installed yet) and **Alerts from your sensors** – each picks a sensor and
the state it shows in (or a number it goes above or below), its title, icon, level, category, link
and whether it is important. Several sensors at once: the alert's **Condition (YAML)** under *More*.
**Categories** is a list of its own (name, id, icon, colour) – the three defaults until you change one.

### Colour and material

```yaml
row_style: tiles        # lines (default) – lines between the rows; tiles – each row a glass tile
row_glass: liquid-gl    # tiles: their material (WebGL liquid glass by default) and colour (row_color)
icon_glass: frosted     # the round icons: a material of their own (default: a tinted circle), icon_color
```

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `entity` | string | Messages from automations |
| `place` | "between" \| "block" \| "overlay" \| "list" | Placement |
| `overlay_position` | "top" \| "top-left" \| "top-right" \| "middle" \| "middle-left" \| "middle-right" \| "bottom" \| "bottom-left" \| "bottom-right" | overlay: where on its panel – top (default), middle or bottom, across it; -left / -right: narrower, at that side |
| `badge` | "important" \| "all" \| "none" | a dock's button that opens the pop-up this card is in: what its badge counts – important messages (default), all, or none |
| `badge_style` | "count" \| "dot" | the badge: the number (default) or a mark only |
| `size` | number | Size (px) |
| `alerts` | AlertConfig[] | Alerts |
| `snooze` | number | Dismissed alert hidden for |
| `categories` | CategoryConfig[] | list: the categories' names, icons and colours (the filters on top, a message's tint) |
| `filters` | boolean | list: the filters on top (default on) |
| `controls_in_header` | boolean | list: the filters in the glass header of its pop-up instead of over the list (on a phone a drop-down) |
| `filter_group` | string | list: the filter is picked by a Tabs card with this `group` – e.g. a drop-down in the pop-up's header; with `filters: false` the list has none of its own |
| `row_style` | "lines" \| "tiles" | list: its rows – lines between them (default) or each a glass tile of its own (row_glass / row_color) |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `badge_glass` | material | the badge's material and colour (default: red) |
| `badge_color` | string | Badge color |
| `filter_glass` | material | list: the filters' material and colour |
| `filter_color` | string | Colour of the filter (a tint of its material). |
| `icon_tint` | "category" \| "level" \| "none" | list: the round icons' tint – by category and level (default), by level only, or none |
| `row_glass` | material | Material of the row – see [Materials](../appearance.md#materials). |
| `row_color` | string | Colour of the row (a tint of its material). |
| `icon_glass` | material | list: the round icons' material (default: a circle tinted by the level or category) |
| `icon_color` | string | Icon color |
<!-- /options -->

## Tips

- Alerts defined in the card take `category`, `link` and `important` too.
- Dismissing an alert hides it for an hour on every screen; a message's `id` replaces the older one with the same id.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
