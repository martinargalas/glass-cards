# Tabs

`custom:glass-tabs`

A segmented switch – Sun · Rain · Wind – that picks which cards of a panel show. The cards listen with a `visibility` condition, so you can switch any cards, not just glass ones.

![Tabs](../images/cards/tabs.webp)

**Good for:** several views of one panel: cleaning vs. mowing, today vs. week, cameras vs. map.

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

## Styles

`style` picks how the tabs look: `segmented` (default), `chips` – a row of chips, as the Devices
pop-up's categories – or `dropdown`, one button that opens the list (the Devices pop-up's rooms).

| `chips` | `dropdown` |
| --- | --- |
| ![Chips](../images/tabs/chips.webp) | ![Drop-down](../images/tabs/dropdown.webp) |

A tabs card with no `tabs` of its own and a `group` that a panel's `room_group` uses lists the rooms
of that panel's cards – see [Panel](panel.md).

## Tips

- The picked tab is remembered per browser tab, not stored in Home Assistant.
- A [dock](dock.md) with `group:` does the same for whole pages of a dashboard.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `group` **required** | string | Group |
| `default` | string | Picked at first |
| `tabs` | { id: string; name?: string; icon?: string }[] | the tabs – left out: what the group's cards offer (the rooms of panels with a room_group) |
| `style` | "segmented" \| "chips" \| "dropdown" | segmented (default): one track, the picked tab in it; chips: a row of filter chips, the picked one in the accent; dropdown: one chip with the picked name – a tap opens the list |

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `tabs_glass` | material | Material of the tab bar – see [Materials](../appearance.md#materials). |
| `tabs_color` | string | Colour of the tab bar (a tint of its material). |
| `tab_glass` | material | Material of the picked tab – see [Materials](../appearance.md#materials). |
| `tab_color` | string | Colour of the picked tab (a tint of its material). |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
