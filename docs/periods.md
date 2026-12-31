# Day, Week, Month, Year – values that follow the period

On an energy page you pick **Day**, **Week**, **Month** or **Year** (and step back with ‹ ›), and
the numbers, charts and headings show that period: today's kWh, this week's, last month's…

**Building an energy page?** Follow [Energy by day, week, month and year](recipes-advanced.md#energy-by-day-week-month-and-year),
step by step with pictures. This page lists everything that can follow a period, and the settings.

Three parts make it work:

1. **Something that picks the period.** Either a [period bar](cards/period-bar.md) (‹ the period ›,
   Now and the kinds), or a [pop-up's bottom menu](cards/popup.md#the-bottom-menu) set to
   *Periods* – the dock at the bottom then shows Day · Week · Month · Year. Often both: the dock
   picks the kind, the bar steps back and forth.
2. **Cards that follow it.** Each says it follows the period – see the table below.
3. **The same period group on all of them.** The group ties a picker to its cards. Leave it empty
   everywhere (the default group) – or, for two independent pickers on one screen, give each set
   its own name (e.g. `energy`).

| Card | What changes with the period | Set in Studio | YAML |
| --- | --- | --- | --- |
| [Status bar](cards/status-bar.md) | A value: how much a meter went up in the period (or its highest, lowest, average) | Item → *Over a period* → Period: *The period bar's* | `statistic: { period: bar }` |
| [Chart](cards/chart.md) | The whole graph: its span, grouping (hours / days / months) and dates | *Period* → on | `period: true` |
| [Divider](cards/divider.md) | The heading's second line: `{period}` becomes *Today*, *This week*, *March 2026*… | Heading → Second line with `{period}`, *Period group* | `secondary: "… {period}"` |
| [Pop-up header](cards/popup-header.md) | A period bar inside it, centred | Add a period bar to the header | `type: custom:glass-period-bar` |

Works in a [glass pop-up](cards/popup.md) and in a Bubble Card pop-up alike. Only the dock picking
the period (the *Bottom menu*) is the glass pop-up's own – with Bubble Card put a period bar into
the pop-up or its header instead. See [Glass pop-up or Bubble Card's?](cards/popup.md#glass-pop-up-or-bubble-cards)

## What the entities must have

A value *over a period* comes from Home Assistant's **long-term statistics** – the same numbers
HA Energy shows. The entity needs a `state_class`:

- `total_increasing` or `total` – meters that count up (kWh, m³, costs). Use *How much it went up*.
- `measurement` – a value now (power W, price, temperature). Use *highest*, *lowest* or *average*.

Most energy integrations (inverters, smart meters, utility meters, HA Energy's costs) have it.
Check in *Developer tools → Statistics*: the entity must be listed there.

## A fixed period (without a picker)

*Over a period* works without a period bar too: Period *Today*, *This week*, *This month* or
*This year*, and *Periods back* `-1` for yesterday / last week / last month.

```yaml
statistic: { period: month }               # this month so far
statistic: { period: day, offset: -1 }     # yesterday
```

## Automations and templates

Without helpers the picked period is kept in the browser tab – each screen its own. To let
automations and templates know it (or to share it between screens), give the period bar
Home Assistant helpers under *Home Assistant helpers*: an `input_number` for how many periods
back (`offset_entity`) and an `input_select` for the kind (`select_entity`, options Day / Week /
Month / Year). Cards that follow it name the same helpers instead of a group:

```yaml
statistic: { period: bar, offset_entity: input_number.energy_offset, select_entity: input_select.energy_period }
```

## When a value stays empty

- **Not in statistics** – the entity has no `state_class` (see above).
- **Another group** – the picker and the card name different period groups (one empty, one
  `energy`). Use the same on both.
- **Not *The period bar's*** – a fixed period (*Today*…) does not change with the picker.
- **Just switched** – statistics come in the background; the number counts up a moment later.
