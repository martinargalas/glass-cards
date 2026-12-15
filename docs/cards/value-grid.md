# Value grid

`custom:glass-value-grid`

Numbers in a table, each with − and +, a column per mode – summer and winter, or anything else. The current column is highlighted, by the months or by a state.

![Slat tilts for strong and weak sun](../images/cards/value-grid.webp)

## Uses

- **Settings your automations read** – slat tilts by season, temperatures by mode.
- **A season's months** – which months count as summer, set with − / +.

## Quick start

```yaml
type: custom:glass-value-grid
title: Slat tilt
columns:
  - name: Summer
    icon: mdi:white-balance-sunny
  - name: Winter
    icon: mdi:snowflake
rows:
  - name: Low sun
    entities: [input_number.tilt_summer_low, input_number.tilt_winter_low]
  - name: High sun
    entities: [input_number.tilt_summer_high, input_number.tilt_winter_high]
```

Every cell is an `input_number` (or `number`). How to mark the current season, and how an automation uses the values: [Blinds that follow the sun → Value grid](../automation-cards.md#value-grid--seasons-summer--winter-explained).

## Features

### The current column

A column is current by the months (`months_from` / `months_to` – helpers set with − / + over the table, or fixed `from_month` / `to_month`) or by a state (`state`, with `active` the entity). It is highlighted (`active_color`, `current_glass`); the automation reads that column's values.

### Colour and material

`field_glass` – the fields' material, `cell_color` – their colour; `unit` after every number; `show_months: false` hides the months' row.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `columns` | GridColumn[] | Columns |
| `rows` | GridRow[] | Rows |
| `active` | string | Sensor |
| `show_months` | boolean | false: the months' − / + are not shown (the column is still chosen by them) |
| `unit` | string | Unit – e.g. % |
| `title` | string | Title |
| `show_title` | boolean | false: no title line |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `active_color` | string | the current column's cells and a value not sent yet; default the control glass / orange |
| `current_glass` | material | the fields' materials: the current column's (default Apple Home's dark glass) and the others' (default no blur) |
| `field_glass` | material | Material of the field – see [Materials](../appearance.md#materials). |
| `cell_color` | string | a tint over the other fields |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
