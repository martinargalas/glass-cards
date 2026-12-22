# Period bar

`custom:glass-period-bar`

One bar of liquid glass for moving through time in charts: ‹ › step back and forth, “now” jumps to the current period, and a drop-down picks day, week, month or year. Charts, status bar values and headings follow it – how to set them up: [Day, Week, Month, Year](../periods.md).

![Period bar](../images/cards/period-bar.webp)

## Uses

An energy page with [charts](chart.md).

## Quick start

```yaml
type: custom:glass-period-bar
periods: [day, week, month, year]
```

Without helpers the bar keeps the period itself (per browser tab) and [charts](chart.md) with `period: true` follow it. Want automations or templates to follow the period too? Use Home Assistant helpers:

```yaml
offset_entity: input_number.chart_offset        # 0 = now, −1 = the one before…
select_entity: input_select.chart_period        # options named Day / Month / Year
current_entity: input_boolean.chart_now         # optional: on with "now"
```

## Features

### In a pop-up's header

- `parts` sets the order too: `[kind, nav, now]` puts the kinds first, at the start, the rest at the end.
- `segmented: true` shows the kinds side by side in a track of their own; the lit one moves to another as a cell divides (as the dock's highlight).
- `center: true` puts ‹ the period › in the middle of the [pop-up header](popup-header.md) it sits in (else its own middle), "now" and the kinds at the right end.
- `accent: true` – the arrows, the drop-down and the lit kind filled with the dashboard's accent; "now" a ring of it instead – faint while it is now, strong with a glow while another period is shown.

### Back to now from the date

`label_now: true` – a tap on the period between ‹ › goes back to today, this month and so on. It lights while you look at another period, so **Now** can go: `parts: [nav]`.

### On a phone

`nav_ends: true` puts ‹ and › at the two ends of the bar, the period between them. With `label_now: true` a line under it says where you are.

![The period bar in a phone's header](../images/popup-header/phone.webp "phone")

```yaml
type: custom:glass-period-bar
parts: [nav]
label_now: true
responsive:
  mobile: { nav_ends: true }
```

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `periods` | PeriodKind[] | Periods to choose from |
| `label_entity` | string | Period name |
| `current_entity` | string | On while showing now |
| `now_label` | string | Now button text – Default: Now |
| `label_now` | boolean | a tap on the period's name goes back to now (today, this month…); it lights while you look at another |
| `nav_ends` | boolean | ‹ › at the bar's two ends, the period's name between them – for a phone |
| `compact` | boolean | Compact – Smaller controls – on a phone |
| `spread` | boolean | Spread – Now at the left edge, the kind at the right, ‹ the period › between |
| `center` | boolean | Centred in the header – ‹ the period › in the middle of the pop-up header it sits in |
| `parts` | ("now" \| "nav" \| "kind")[] | Parts shown (empty = all) |
| `segmented` | boolean | the kinds side by side, the current one lit, instead of the drop-down (a few of them: day / week / month) |
| `accent` | boolean | "now", the arrows and the kind in the accent colour (the dock's), a touch lighter at the top |
| `animate_kind` | boolean | segmented: the light divides into the kind picked (default on) |
| `animate_menu` | boolean | the drop-down pops in (default on) |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `bar_glass` | material | own materials (core/materials), *_color tints them: the bar, the arrows / drop-down / "now" while current (buttons_*), "now" otherwise (now_*) |
| `bar_color` | string | Colour of the bar (a tint of its material). |
| `buttons_glass` | material | Material of the buttons – see [Materials](../appearance.md#materials). |
| `buttons_color` | string | Colour of the buttons (a tint of its material). |
| `now_glass` | material | Material of the now – see [Materials](../appearance.md#materials). |
| `now_color` | string | Colour of the now (a tint of its material). |
<!-- /options -->

## Tips

- `group: water` – a second, independent bar on the same screen.
- `compact: true` on phones; `parts: [now]` – only some of it (e.g. in a pop-up header).

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
