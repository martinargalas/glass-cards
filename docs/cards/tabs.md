# Tabs

`custom:glass-tabs`

A segmented switch – Forecast · Radar · Wind – that picks which cards of a panel show. The cards listen with a `visibility` condition, so you can switch any cards, not just glass ones.

![Segmented tabs](../images/cards/tabs.webp)

## Uses

- **Several views of one panel** – cleaning or mowing, today or the week, cameras or the map.
- **A pop-up's header** – categories and rooms to pick from.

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

## Features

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
| `default` | string | Picked at first |
| `tabs` | { id: string; name?: string; short_name?: string; icon?: string }[] | the tabs – left out: what the group's cards offer (the rooms of panels with a room_group) |
| `style` | "segmented" \| "chips" \| "dropdown" | segmented (default): one track, the picked tab in it; chips: a row of filter chips, the picked one in the accent; dropdown: one chip with the picked name – a tap opens the list |
| `stretch` | boolean | in a pop-up's header: fills the width left, shared with other tabs set so |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `tabs_glass` | material | Material of the tab bar – see [Materials](../appearance.md#materials). |
| `tabs_color` | string | Colour of the tab bar (a tint of its material). |
| `tab_glass` | material | Material of the picked tab – see [Materials](../appearance.md#materials). |
| `tab_color` | string | Colour of the picked tab (a tint of its material). |
<!-- /options -->

## Tips

- The picked tab is remembered per browser tab, not stored in Home Assistant.
- A [dock](dock.md) with `group:` does the same for whole pages of a dashboard.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
