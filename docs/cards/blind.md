# Blind

`custom:glass-blind`

Anything that opens and closes: its position and its slats' tilt as bars you tap or drag, quick choices under each, a stop button while it moves, and the pause of the room's automation with its time left as a ring.

![An office blind half down, its slats half open](../images/cards/blind.webp)

## Uses

- **Blinds with tilting slats** – the position and the slats, each with its own bar.
- **Rollers, shutters, awnings** – the position only.
- **Gates, garage doors, doors, windows** – open and close, the bar filled while open.
- **A standing desk** – its height, with the heights it stops at.

## Quick start

```yaml
type: custom:glass-blind
entity: cover.office_blind
name: Office
icon: mdi:desk
```

The card reads what the cover is and what it can do – tilt, a position, stop. `kind:` says it yourself, `positions:` and `tilts:` give it your own quick choices.

## Layouts

### Bars

The default: the position and the slats as two bars across the card, the quick choices under each.

![The bars](../images/cards/blind.webp)

### Vertical

`layout: vertical` stands the bars up, for a tall narrow tile (one column, two rows): the position bar fills from the top as the blind comes down, the narrower slats bar from the bottom as open as they are, a round button at the foot of each. Drag either.

| A blind | A desk |
| --- | --- |
| ![The blind upright](../images/blind/vertical.webp) | ![A desk with its saved heights](../images/blind/desk.webp) |

```yaml
type: custom:glass-blind
entity: cover.bedroom_blind
layout: vertical
name: Blinds
```

`show_choices: true` puts the quick positions and tilts under the bars as round buttons. On a low, wide card the title goes to the left of the bars.

![The vertical layout with quick choices](../images/blind/vertical-choices.webp)

## Features

### Kinds

`kind` says what the cover is. Left out (or `auto`), the card goes by the entity: a gate, garage door, door, window or damper (its device class) is a gate; a cover with tilting slats – or with your own `tilts` – a blind; anything else a roller.

| Blind | Roller | Gate |
| --- | --- | --- |
| ![A blind](../images/cards/blind.webp) | ![A roller](../images/blind/roller.webp) | ![A gate, open](../images/blind/gate.webp) |

| | `blind` | `roller` | `gate` |
| --- | --- | --- | --- |
| For | blinds with tilting slats | blinds, rollers, shutters, awnings without tilt | gates, garage doors, doors, windows… |
| The bar fills | as far as it is down | as far as it is down | as far as it is open |
| Coloured (`active_color`) | while down | while down | while open |
| Words | Open · Closed · Partially open · 45 % | the same | the same |
| Quick choices (default) | Up, Down | Up, Down | Close, Open |
| Symbol on the bar | the slats as they hang | the same | the entity's: gate, garage, door, window – open or closed |
| Slats' drawer | yes (`slats`) | – | – |

A cover that can only open and close – no position, as most gates – gets a bar that shows its state and the buttons, not a slider: it is never moved by a slip of the finger.

### Colour and material

`fill_tone` says where the filled part takes its colour: `accent` the dashboard's accent, `down` the card's own `active_color`, `glass` lighter glass without a colour. `fill_color` sets one directly, `bar_color` the empty part. Texts and icons over the bars turn dark or white, whichever reads better (`fill_ink: light` / `dark` to fix it).

`switch_light: none` leaves the round button on the bar unlit while the blind is down, `switch_glow: false` takes away only its glow. `color` gives the card its own colour, a gradient lighter at the top; `buttons_glass` / `buttons_color` the round buttons' material.

### Position and slats

Tap anywhere on a bar or drag it. The button at the start of the position bar goes all the way up or down (a gate: open or closed), or stops the cover while it moves.

Quick choices sit under each bar – by default Up and Down for the position, three tilts for the slats:

```yaml
positions:                          # quick positions (default: up / down)
  - { name: Up, icon: mdi:arrow-up, value: 100 }
  - { name: Down, icon: mdi:arrow-down, value: 0 }
tilts:                              # quick tilts (default: closed / half / open)
  - { name: Min, value: 20 }
  - { name: Mid, value: 50 }
  - { name: Max, value: 80 }
```

A quick choice either sets a value (0–100) or runs a script: `{ name: Mid, script: script.office_tilt_mid }` – handy when your blinds need their own sequence. A tilt without an `icon` shows the slats as that tilt sets them (0 = shut, 100 = flat open). In the Studio the three default tilts are listed under **Slats**, ready to change.

### Marks and magnets

`ticks: true` marks on the bar the quick choices that have a value; `snap: true` pulls the bar onto them as you drag near. A quick position part of the way (a half, say) is a mark by itself, and a bar with marks has the magnets on.

![A bar with a mark at the half](../images/blind/marks.webp)

```yaml
positions:
  - { name: Up, icon: mdi:chevron-up, value: 100 }
  - { name: Half, value: 50 }
  - { name: Down, icon: mdi:chevron-down, value: 0 }
```

### Slats in the sidebar

`slats: sidebar` keeps the card to one bar: a button at its end opens the slats from the right. Handy for a low card.

![One bar, the slats behind its button](../images/blind/slats-sidebar.webp)

### Size of the bars

The bars are as big as the [appliance's](appliance.md): 48 px. In the bars layout `fill_height: true` (**The bar fills the card**) lets the bar grow with the card, up to 72 px, and `bar_height` sets a height of your own. In the vertical one `bar_width` sets how wide the position bar is.

### While it moves

- The symbol on the bar blinks and the bar says *Opening* or *Closing* with the position on the way.
- A position set on the bar (a tap, a drag or a quick choice) shows faintly on the bar, on the way down and back up; `target_color` gives it a colour. The fill follows the blind there, and the target goes away when the blind stops.
- The quick choices make way for a **stop** button (when the cover can stop).
- A cover that doesn't report *opening* / *closing* counts as moving from a tap until it reaches the position sent.

### The automation's pause

`pause` is the switch that pauses the room's automation (for example [following the sun](../automation-cards.md)); the card shows it next to the name, with its time left as a ring (`pause_duration` in seconds). `hide_pause: true` hides it.

```yaml
pause: switch.office_blind_pause
pause_duration: 3600
```

### A desk

A standing desk's height (`number.desk_height`, cm) on the vertical layout: the bar fills from the bottom as high as the desk stands, the height on it, and `positions` – in the number's own units – are the places it stops at: a short line across the bar each, the bar holds there as you drag past, the name under the card's title while it stands there, and the round button takes it on to the next one.

```yaml
type: custom:glass-blind
entity: number.desk_height
name: Desk
layout: vertical
positions:
  - { name: Sitting, value: 72 }
  - { name: Standing, value: 112 }
```

### Glass icons

The cards bring their own icons for blinds, drawn with three slats so they stay bold at small sizes. They work anywhere an icon does – in this card's quick choices, a room card's buttons, any other card – and are in Home Assistant's icon picker (search *glass*):

| Icon | What |
| --- | --- |
| `glass:blind` | a blind down |
| `glass:blind-half` | half way |
| `glass:blind-open` | pulled up |
| `glass:slats-shut` | slats from the side, shut |
| `glass:slats-half` | half open |
| `glass:slats-open` | flat open |

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `entity` **required** | string | Entity |
| `layout` | "bars" \| "vertical" | bars (default): the position and slats bars side by side under the title; vertical: a tall narrow tile – the position bar and the slats bar standing up, the blind coming down the first |
| `kind` | "auto" \| "blind" \| "roller" \| "gate" \| "desk" | what it is: a blind with tilting slats, a roller (no tilt), a gate / garage door / window; auto = by the entity |
| `name` | string | Name |
| `icon` | string | Icon |
| `pause` | string | the switch that pauses the room's automation |
| `pause_duration` | number | how long the pause lasts, seconds |
| `positions` | Choice[] | the quick positions: name, icon, value (0–100) or script |
| `tilts` | Choice[] | the quick tilts: name, icon, value (0–100) or script |
| `slats` | "full" \| "bar" \| "none" \| "sidebar" | the slats in the drawer (a blind): their bar and quick tilts, the bar only, or no drawer; sidebar – from the right |
| `ticks` | boolean | marks where the quick choices with a value are (default off; on in the bars layout with a quick position part of the way) |
| `snap` | boolean | the marks pull the bar in as you drag near (default: on with marks; a desk always) |
| `show_state` | boolean | the state in words / % anywhere on the card (default shown); layout: vertical – the name |
| `show_name` | boolean | Show the name |
| `switch_light` | "active" \| "none" | the button on the bar in the colour while the blind is down (default), and its glow (default on) |
| `switch_glow` | boolean | Glow |
| `bar_height` | number | Bar height – Empty: as on the appliance cards (48 px) |
| `bar_width` | number | layout: vertical – how wide the standing bar is, px (default: as an appliance's bar is tall, 48; the position's beside the slats' a little wider); a low or narrow card makes it narrower |
| `show_choices` | boolean | layout: vertical – the quick positions and tilts as round buttons under the bars (default off) |
| `hide_pause` | boolean | Hide the pause button |
| `show_positions` | boolean | the quick positions on the bar (default shown); the button on the bar still goes all the way up / down |
| `percent_only` | boolean | the bars' states as numbers only – "45 %", not "Closed" / "Partially open · 45 %" / "Closing" |
| `show_title` | boolean | the title above the bars: the icon, name and state (default shown) – off, and with no pause button either, the card is just its bars |
| `show_icon` | boolean | the blind's button on the position bar (default shown) |
| `show_bar_text` | boolean | the state and percentage on the position bar (default shown) – off, they go under the name; a very narrow tile drops them from the bar itself |
| `color` | string | layout: vertical – the card's own colour, a gradient lighter at the top (default none: the card's glass) |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `tick_color` | string | Marks' colour |
| `fill_tone` | "accent" \| "down" \| "glass" | where the fill has its colour from (without a `fill_color`): the dashboard's accent, `active_color`, or none – lighter glass; unset: orange in the bars, the accent in vertical |
| `fill_height` | boolean | layout: bars – the bar grows with the card, or is this tall (px) |
| `settings_glass` | material | slats: sidebar – the button that opens it |
| `settings_color` | string | Colour of the settings (a tint of its material). |
| `active_color` | string | the blind down / the gate open (bar fill, icon); the pause ring – default orange |
| `pause_color` | string | Colour of the pause (a tint of its material). |
| `pause_glass` | material | the pause button: its material (default Apple Home's dark glass) and a tint over it |
| `pause_button_color` | string | Colour of the pause button (a tint of its material). |
| `positions_glass` | material | the quick choices: the positions on the bar (default none) and the tilts in the drawer (default dark) |
| `tilts_glass` | material | Material of the tilts – see [Materials](../appearance.md#materials). |
| `choices_color` | string | Colour of the choices (a tint of its material). |
| `bar_glass` | material | Material of the bar – see [Materials](../appearance.md#materials). |
| `bar_color` | string | Colour of the bar (a tint of its material). |
| `slats_glass` | material | Material of the slats bar – see [Materials](../appearance.md#materials). |
| `slats_color` | string | Colour of the slats bar (a tint of its material). |
| `tray_glass` | material | Material of the drawer under a bar – see [Materials](../appearance.md#materials). |
| `tray_color` | string | Colour of the drawer under a bar (a tint of its material). |
| `icon_glass` | material | Material of the icon – see [Materials](../appearance.md#materials). |
| `icon_on_glass` | material | Material of the icon while on – see [Materials](../appearance.md#materials). |
| `icon_background` | string | a colour behind the icon instead of its material |
| `fill_color` | string | Colour of the fill (a tint of its material). |
| `target_color` | string | where a position sent is taking it, until it gets there (default: a faint shade; on the way back a veil over the fill) |
| `fill_style` | "fade" \| "solid" \| "glow" \| "none" | full colour (default), fade, solid, glow (bright edge at the value), none |
| `fill_strength` | number | Fill strength (%) |
| `fill_ink` | "auto" \| "light" \| "dark" | the text and icons over the bars' fill: auto (dark or white, whichever reads better on it), light or dark |
| `buttons_glass` | material | layout: vertical – the round buttons at the bars' foot: their material and a tint over it |
| `buttons_color` | string | Colour of the buttons (a tint of its material). |
<!-- /options -->

## Sidebar

The card can open a sidebar of your own – rows of entities (switches, buttons, values, choices,
graphs, gauges) and any card at all (glass, Home Assistant, HACS). Set it in the editor's
**Sidebar** section, and fill it in Dashboard Studio (**Edit the sidebar**) as you edit the
dashboard: click a row to change it, drag to reorder, “+” adds a row or a card.

```yaml
sidebar_opens: hold          # tap | double_tap | hold – none: no sidebar, the card as before
sidebar_title: Living room   # its title (default: the card's name)
sidebar:
  switches: [light.floor_lamp]
  pills: [sensor.living_room_temperature]
  cards:
    - type: custom:glass-air-quality
      entity: sensor.living_room_air_quality
```

Everything else – its layout, the side it comes from, its size and header, its look, a footer, closing by
itself, opening it from another card or a `#link` – is on the [Sidebar](../sidebar.md) page; all of it
goes in `sidebar:`.

The gesture counts anywhere on the card and takes it over from the card's own action (a tap on a slider then opens the sidebar – dragging still slides). With `double_tap` the first tap still does what it did.

## Tips

- Tap the button at the start of the position bar to go all the way up or down (a gate: open or closed) – or to stop it while it moves. With that, `show_positions: false` drops the quick positions from the bar.
- `slats: bar` – the tilt bar without quick choices; `slats: none` – no drawer, though the blind tilts.
- `percent_only: true` – both bars say just the number (*45 %*), no *Closed*, *Partially open* or *Closing*; a cover that only opens and closes keeps its words.
- `show_bar_text: false` – no state or percentage on the position bar; they go under the name. Without the button too (`show_icon: false`), the arrows sit at the bar's two ends.
- A very narrow tile (three in a row on a phone) does that by itself: the state under the name (*29 %*), the bar with the button alone – a tap goes all the way, a drag sets the position – or, without the button, the arrows at its ends.
- `show_name: false` hides only the name (vertical layout), `show_state: false` the state in words and % anywhere on the card.
- `show_title: false` – no icon, name and state above the bars; with `hide_pause: true` (or no `pause`) as well, there's no row at all and the card is just its bars – compact, e.g. in a pop-up with its own heading.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
