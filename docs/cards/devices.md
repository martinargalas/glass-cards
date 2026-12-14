# Devices

`custom:glass-devices`

Every device of the home in one scrolling page, grouped by kind – Lights, Blinds, Cleaning, Appliances, Other – with a heading and a count for each. Chips on top pick one kind, a drop-down one room – or, in a pop-up, the same in its header. A tap on a device opens its sidebar: a light's brightness and colour, a blind's bars, a speaker's player, a robot's map, a lock's buttons, a socket's power graph.

**Good for:** a Devices pop-up behind a dock item – everything the rooms don't show at a glance.

## Quick start

```yaml
type: custom:glass-popup
hash: "#devices"
width: 1280px
bottom_menu: hidden          # no dock at the bottom while it is open
cards:
  - type: custom:glass-popup-header
    name: Devices
    icon: mdi:devices
    cards:                   # the filters in the header: tabs without tabs show what the devices card offers
      - { type: custom:glass-tabs, group: devices, style: chips }
      - { type: custom:glass-tabs, group: devices_room, style: dropdown }
  - type: custom:glass-devices
    filters: outside
    room_filter: outside
    devices:
      - light.floor_lamp
      - cover.office
      - media_player.kitchen_speaker
      - vacuum.mop
      - lawn_mower.mower
      - { entity: sensor.washer_job_state, kind: washer, name: Washing machine }
      - switch.christmas_tree
      - lock.front_door
```

## Tips

- The kind comes from the entity: `light` → Lights, `cover` → Blinds, `vacuum` and `lawn_mower` → Cleaning, anything with a `kind` (washer, dishwasher, coffee…) → Appliances. Speakers (`media_player`) go among the Appliances, sockets (`switch`), locks and gate or garage covers under Other – unless `categories:` lists `sound`, `switches` or `locks`: then each gets its own heading and chip. Set `category:` on a device to move it.
- The room comes from the device's area in Home Assistant; set `room:` on a device to override it. The room chips show once there are two rooms or more. Many rooms: put the filters in the pop-up's header (above) – the rooms as a drop-down.
- Robots and appliances are [appliance](appliance.md) tiles with their whole sidebar – a mower its zones and settings, a vacuum or mop its rooms. Their options (`room_names`, `pause`, `progress`…) go on the device.
- A socket shows what it draws when its device has a power sensor.
- `categories:` sets the order and which kinds show; `size: large` on a category makes its tiles bigger.
- The picked chips are remembered per browser tab (`group`), like [tabs](tabs.md). Tabs with `style: chips` look the same.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `devices` **required** | (string \| DeviceItem)[] | the devices: an entity, or `{ entity, name, icon, room, category, size, … }` – a robot's or an appliance's own options go on it too |
| `categories` | (string \| CategoryConfig)[] | the categories to show and their order: an id (lights, blinds, sound, cleaning, appliances, switches, locks, other) or `{ id, name, icon, size }` – default lights, blinds, cleaning, appliances, other (speakers among the appliances, sockets and locks under other) |
| `filters` | boolean \| "outside" \| "off" | the category chips on top (default shown) – outside: none here, a glass-tabs without tabs of the same group picks (in the pop-up's header) |
| `room_filter` | boolean \| "outside" \| "off" | the room chips (default shown, once there are two rooms) – outside: none here, the pop-up's dock picks (bottom_menu: select, menu_group: <group>_room) |
| `headings` | boolean | a heading with the count over each category (default shown) |
| `label` | "room" \| "none" | what a small tile says under its name: room (default) or none |
| `size` | "small" \| "large" | the tiles' size: small (default) or large |
| `min_width` | number | a tile's least width in px (default 168) – as many columns as fit |
| `tile_height` | number | a tile's height in px (default 150) |
| `sidebar_side` | "left" \| "right" | where a device's sidebar comes from: right (default, as every sidebar) or left |
| `tile` | map of unknown | options for every tile (a glass-tile's: show_state, icon_glass…) |
| `group` | string | the select group of the category picked (the room's: <group>_room) – cards elsewhere can show for it with the visibility condition `select` |

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `filter_glass` | material | Material of the filter – see [Materials](../appearance.md#materials). |
| `filter_color` | string | Colour of the filter (a tint of its material). |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
