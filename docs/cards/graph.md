# Graph

`custom:glass-graph`

A few sensors' last hours, one at a time: their names as tabs at the top right, the line and its soft fill in the accent colour, the time under it. A finger (or the pointer) on the graph shows the value at that hour.

![The air in the Climate pop-up](../images/graph/air.webp)

## Uses

- **A room's air** – PM2.5, CO₂, humidity, VOC in one card.
- **Anything measured** – temperatures, a tank's level, power.

## Quick start

```yaml
type: custom:glass-graph
title: Office            # the line under the name (default: the sensor's own name), the value now after it
hours: 24
entities:
  - entity: sensor.office_co2
    name: CO₂
  - sensor.office_humidity
  - sensor.office_voc
```

## Features

### Tabs

Each sensor a tab – a switch's look: its clear glass track, its white knob sliding behind the one shown. Usual sensors get short names on their own (PM2.5, PM10, CO₂, VOC, Humidity, Temperature); `name` sets your own. One sensor: no tabs.

### The value at a time

A finger or the pointer on the graph: a dot on the line, and the value and the time in the line under the name.

![The value at 7:00](../images/graph/value.webp)

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `entities` **required** | (GraphEntity \| string)[] | Entities |
| `hours` | number | Hours |
| `title` | string | Line under the name – Default: the sensor's own name |
| `color` | string | Color |
| `smoothing` | number | Smoothing – 0 – every step as it was … 12 – very calm |
| `animate_tabs` | boolean | the tabs' knob slides to the one picked (default on) |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `tabs_glass` | material | Material of the tab bar – see [Materials](../appearance.md#materials). |
| `tabs_color` | string | Colour of the tab bar (a tint of its material). |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
