# Tabs

`custom:glass-tabs`

A segmented switch – Forecast · Radar · Wind – that picks which cards of a panel show. The cards listen with a `visibility` condition, so you can switch any cards, not just glass ones.

![Segmented tabs](../images/cards/tabs.webp)

## Uses

- **Several views of one panel** – cleaning or mowing, today or the week, cameras or the map.
- **A pop-up's header** – categories and rooms to pick from.
- **The floors of a house** – a column of numbers, as in a lift.

## Quick start

```yaml
type: custom:glass-panel
cards:
  - type: custom:glass-tabs
    group: garden
    default: map
    tabs:
      - { id: map, name: Zones, icon: mdi:map-marker-radius-outline }
      - { id: camera, name: Camera, icon: mdi:cctv }
  - type: custom:glass-room-map
    entity: lawn_mower.garden_mower
    visibility:
      - { condition: select, group: garden, id: map }
  - type: picture-entity
    entity: camera.garden
    visibility:
      - { condition: select, group: garden, id: camera }
```

## Layouts

`style` picks how the tabs look.

### Segmented

The default – the picture at the top: one capsule, the tab picked lit in it.

### Chips

`style: chips` – a row of chips, as the Devices pop-up's categories.

![Chips](../images/tabs/chips.webp)

### Drop-down

`style: dropdown` – one button that opens the list, as the Devices pop-up's rooms.

![Drop-down, open](../images/tabs/dropdown.webp)

### Vertical

`style: vertical` – a narrow column, as a lift's buttons: a tab is its icon or a short word, a floor its number, the top floor at the top.

## Features

### Names or icons

`show: icons` leaves the names out; a tab without an icon shows its short word. `show: names` always shows them. Without it a row has names and a column icons.

### Floors of the house

A tabs card with no `tabs` of its own and a `group` that a panel's `floor_group` uses lists the floors of that panel's cards, with **All** before them. Floors, their names, order and icons come from Home Assistant (**Settings → Areas, labels & zones**). How the cards find theirs: [Panel → Floors](panel.md#floors).

```yaml
- type: custom:glass-tabs
  group: floor
  style: vertical
```

### At a dock

`dock: left` (or `right`, `top`, `bottom`) shows the tabs at the dashboard's [dock](dock.md) on that edge, in a capsule of their own after its buttons and in its look – only while the card is on the page. The capsule flows out of the dock as a drop and back into it. When there isn't room for all of them they are one button that opens the list.

![The floors under the left dock, All picked](../images/house/rooms.webp)

```yaml
- type: custom:glass-tabs
  group: floor
  dock: left
```

Where a phone has that dock at another edge, the tabs go with it. On a screen without that dock they show in their own place.

### How many are on

`count_on: lights` puts the number of lights that are on after each floor or room; `count_on: devices` counts everything that is on – lights, players, fans, vacuums – but not sensors, locks and blinds. `count_icon` and `count_color` change the icon beside the number. It works for the floors and rooms offered by panels, not for `tabs` you write.

### Rooms from a panel

A tabs card with no `tabs` of its own and a `group` that a panel's `room_group` uses lists the rooms of that panel's cards – see [Panel](panel.md).

### In a pop-up's header

Put it in a [pop-up header's](popup-header.md) `cards:` – chips give way and scroll when the header gets narrow, a drop-down keeps its size. `stretch: true` makes the tabs fill the width left; two drop-downs set so share a phone's header.

### Short names

`short_name` on a tab shows where its name doesn't fit:

```yaml
tabs:
  - { id: all, name: All devices, short_name: Devices }
```

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `group` **required** | string | Group |
| `default` | string | the tab picked until one is tapped (its id) |
| `tabs` | { id: string; name?: string; short_name?: string; icon?: string }[] | the tabs – left out: what the group's cards offer (the rooms or floors of panels with a room_group or a floor_group) |
| `style` | "segmented" \| "chips" \| "dropdown" \| "vertical" | segmented (default): one track, the picked tab in it; chips: a row of filter chips, the picked one in the accent; vertical: a narrow column, a tab its icon or short word (a floor: its number), the top floor at the top; dropdown: one chip with the picked name – a tap opens the list |
| `count_on` | "lights" \| "devices" | after each floor or room its panels offer (floor_group, room_group): how many of its lights – or of all its devices – are on |
| `count_icon` | string | the icon beside that number (default: a bulb, for devices a power sign) and its colour |
| `show` | "names" \| "icons" | what a tab shows: its icon and name, or its icon alone (none: its short word). Empty: names in a row, icons in a column |
| `dock` | DockPlace | left, right, top or bottom: at the dashboard's dock on that edge, in a capsule of its own, instead of in its place |
| `stretch` | boolean | in a pop-up's header: fills the width left, shared with other tabs set so |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `tabs_glass` | material | Material of the tab bar – see [Materials](../appearance.md#materials). |
| `tabs_color` | string | Colour of the tab bar (a tint of its material). |
| `tab_glass` | material | Material of the picked tab – see [Materials](../appearance.md#materials). |
| `tab_color` | string | Colour of the picked tab (a tint of its material). |
| `count_color` | string | Colour of the count (a tint of its material). |
<!-- /options -->

## Tips

- The picked tab is remembered per browser tab, not stored in Home Assistant.
- A [dock](dock.md) with `group:` does the same for whole pages of a dashboard.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
