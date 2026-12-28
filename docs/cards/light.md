# Lights

`custom:glass-light`

A room's lights on one card. Four layouts: bars you drag to dim, bars of liquid glass, round buttons, or one large glass ring for colour and white temperature. Scenes, presets and whites sit in a drawer or in a sidebar.

![The office's lights: the ceiling, a desk lamp and an LED strip](../images/cards/light.webp)

## Uses

- **A room's lights** – every light of a room on one card, dimmed by a drag.
- **Scenes** – a room's moods as round buttons, with a picture if you like.
- **One light with colour** – the glass ring: colour, white and brightness without opening anything.
- **Bedside lamps** – warm, neutral and cool white a tap away.
- **Switches** – a plug or a relay as a bar that only switches.

## Quick start

```yaml
type: custom:glass-light
name: Living room
lights:
  - entity: light.living_room
    name: Ceiling
  - entity: light.living_room_lamp
    name: Floor lamp
  - switch.bathroom_light            # a switch: on / off only
```

## Layouts

`layout` picks how the lights look.

### Bars

The default: a bar for each light. Tap the bulb to switch it, drag the bar to dim; it fills in the light's own colour.

![The bars](../images/cards/light.webp)

### Glass bars

`layout: glass` – bars of liquid glass with a round switch at one end and a round button at the other. The button opens the light's colours, whites and scenes: in the sidebar on a glass ring (default), or in a drawer under the bar with `details: drawer`.

| Sidebar | Drawer |
| --- | --- |
| ![Glass bars, their settings in the sidebar](../images/light/glass.webp) | ![A glass bar with its drawer open](../images/light/glass-drawer.webp) |

One drawer is open at a time; the drawer of a single light is always open.

```yaml
type: custom:glass-light
layout: glass
details: drawer
lights:
  - light.office_ceiling
  - light.desk_lamp
```

### Glass ring

`layout: ring` – the light on a ring of liquid glass. Drag the lens round it for a colour or a white temperature, or tap anywhere on the ring and the lens goes there. The switch is in the middle, the quick choices and the brightness bar under it.

| Colour | White temperature |
| --- | --- |
| ![The glass ring with colours](../images/light/ring.webp) | ![The glass ring with whites](../images/light/ring-white.webp) |

With several lights their names are over the ring; tap one to set it. A light that only dims gets its brightness on the ring.

```yaml
type: custom:glass-light
layout: ring
name: LED strip
lights: [light.office_led]
```

### Buttons

`layout: buttons` – each light as a round button with its name; a tap switches it.

![The lights as round buttons](../images/light/buttons.webp)

## Features

### Colour and material

A bar fills in the light's own colour – its white or its colour – as far as it is bright; `fill_color` sets one of your own. Every part has its material: `pill_glass` the bar, `icon_glass` / `icon_on_glass` the bulb, `tray_glass` the drawer, `scenes_glass` the scenes, `settings_glass` the settings button.

### The ring

- **What it sets** – `ring: colour`, `temperature` or `brightness`; left out, the first of these the light can do.
- **Where you switch between colour and white** – `modes_at: header` (default), `bar` (in the brightness bar) or `center` (round the switch in the middle).
- **Marks and magnets** – `ticks: true` marks the quick choices on the ring, `snap: true` pulls the lens onto them.
- **Quick choices** – the round colours and whites under the ring; `show_choices: false` hides them.
- **The card's tint** – a soft tint in the accent; `accent: light` takes the light's own colour, `none` leaves it out.

![The ring with the choice of colour and white in the middle](../images/light/ring-center.webp)

On a low card the ring comes first: what doesn't fit under it is left out. A wide card puts it beside the quick choices.

### Quick colours and whites

`colors` and `whites` are the choices offered in the glass ring, the glass bars and the light's sidebar. In the editor: **Quick choices**.

```yaml
colors: ["#ff7a45", "#ffd166", { color: "#7c5cff", name: Evening }]
whites: [2200, 2700, { kelvin: 4000, name: Work }]
```

### Size of the glass bars

The bars are 48 px tall, as on the [appliance](appliance.md). `fill_height: true` (**Bars fill the card**) lets them grow with the card, up to 72 px; `bar_height` sets a height of your own.

`fill_tone` colours the filled part: `warm` (default of the glass bars), `accent`, or `glass` for lighter glass without a colour. `switch_light: light` lights the switch in the light's own colour.

### Names and states

`show_light_name: false` leaves the lights' names out of the bars, `show_state: false` their states and percentages.

### Brightness, white and colour

Drag a bar to dim. A light with colour or white temperature gets a switch at the bar's end between brightness, temperature and colour – the bar then sets that. `levels: [25, 50, 75, 100]` puts quick brightness marks on the bar.

### The drawer

A light's drawer – its scenes, presets, quick temperatures – opens under its bar while it is on, so the card grows when a light goes on. `drawers: always` keeps them open while off too: the card keeps its height, for a fixed place on a tablet. A scene or preset tapped there turns the light on.

![The kitchen's ceiling with its scenes in the drawer](../images/light/drawer.webp)

```yaml
lights:
  - entity: light.kitchen
    name: Ceiling
    levels: [25, 50, 75, 100]
    scenes:
      - { entity: scene.kitchen_relax, name: Relax, image: /local/scenes/relax.png }
      - { entity: scene.kitchen_cooking, name: Cooking, icon: mdi:pot-steam }
```

### The light's sidebar

`drawers: panel` has no drawers: a button on each bar opens the light's whole settings from the side – brightness, colour temperature with warm, neutral and daylight, colour with its swatches, and its scenes. The card stays as small as its bars. `panel_view: ring` shows the light on a glass ring there instead.

![The LED strip's settings in the sidebar](../images/light/panel.webp)

### Whites

`temperatures: true` on a light puts warm, neutral and cool white as chips under its bar, also while it dims and while it is off (a chip tapped lights it in that white) – handy for bedside lamps. The bar then has no temperature mode of its own. `fill_height: true` makes the card as tall as its place.

![Bedside lamps with their whites](../images/light/temperatures.webp)

```yaml
fill_height: true
lights:
  - entity: light.bedside_lamps
    temperatures: true
```

### More kinds of lights

```yaml
lights:
  - entity: switch.bath_1          # one bar for several: on while any is on
    entities: [switch.bath_1, switch.bath_2]
  - entity: light.led_strip
    presets: select.led_strip_preset   # its presets as chips
  - entity: scene.stars_on          # two scenes as one switch
    off_scene: scene.stars_off
```

### Scenes of the room

`scenes:` on the card (not on a light) shows the room's scenes as round buttons above the bars; `image:` gives a scene a picture instead of an icon.

```yaml
scenes:
  - entity: scene.living_room_relax
    name: Relax
    icon: mdi:sofa-outline
  - entity: scene.living_room_movie
    name: Movie
    image: /local/scenes/movie.png
```

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `name` | string | Name |
| `icon` | string | Icon |
| `lights` **required** | (LightItem \| string)[] | the lights: entities, or maps with a name, icon, scenes, levels… |
| `scenes` | (SceneItem \| string)[] | the room's scenes as round buttons over the lights |
| `show_name` | boolean | Show name |
| `show_light_name` | boolean | each light's name in its bar / under its button (default on) |
| `show_state` | boolean | each light's state in its bar – On / Off, the brightness (default on) |
| `layout` | "bars" \| "buttons" \| "ring" \| "glass" | bars (default), glass (bars of liquid glass), ring (colour and white on a glass ring), buttons (round buttons) |
| `details` | "sidebar" \| "drawer" | layout: glass – what the button at a bar's end opens (default: sidebar) |
| `switch_light` | "active" \| "light" \| "none" | layout: glass – the switch of a light that is on: lit in `active_color` (default: a warm yellow), in the light's own colour, or not at all |
| `switch_glow` | boolean | layout: glass – the lit switch glows (default: true) |
| `panel_view` | "all" \| "ring" | drawers: panel – the sidebar with the light on a glass ring instead of all its settings |
| `ring` | "temperature" \| "colour" \| "brightness" | layout: ring – what the ring sets (default: the first of these the light can) |
| `accent` | "accent" \| "light" \| "none" | layout: ring – the colour of the card's soft tint and of the switch when on: the accent (default), the light's own, or none |
| `ticks` | boolean | layout: ring – marks on the ring where the quick choices under it are |
| `modes_at` | "header" \| "bar" \| "center" | layout: ring – where colour / temperature is switched (default: header) |
| `show_choices` | boolean | layout: ring – the quick colours and whites under it (default: true) |
| `snap` | boolean | layout: ring – the lens is pulled onto the quick choices (their marks, when shown) |
| `icon_light` | boolean | layout: ring – the lens lights the switch's glyph (default: true) |
| `colors` | (string \| { color?: string; name?: string })[] | the quick colours offered: CSS colours or { color, name } |
| `whites` | (number \| string \| { kelvin?: number; name?: string })[] | the white temperatures offered: kelvins or { kelvin, name } |
| `bar_height` | number | glass: how tall the bars are, px (default: an appliance's, --glass-room-bar-height) |
| `drawers` | "lit" \| "always" \| "panel" | the drawers under the bars: while the light is on (default), always (the card keeps its height), or panel – none: a button on each bar opens the light's whole settings (brightness, temperature, colour, its scenes) in the side panel |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `active_color` | string | Color when on |
| `ring_glass` | material | Material of the ring – see [Materials](../appearance.md#materials). |
| `ring_color` | string | Colour of the ring (a tint of its material). |
| `knob_glass` | material | Material of the knob – see [Materials](../appearance.md#materials). |
| `knob_color` | string | Colour of the knob (a tint of its material). |
| `tick_color` | string | layout: ring – the marks on the ring and the line in the lens (`auto`: by the colour each is on) |
| `lens_mark_color` | string | Line in the lens |
| `chips_glass` | material | the quick choices not picked: temperatures, presets, the lights' names over the ring |
| `chips_color` | string | Colour of the chips (a tint of its material). |
| `fill_height` | boolean | bars: the card as tall as its place – the last light's drawer grows down to the card's foot; glass: the bars (and the whites under them) grow with the card, up to 72 px |
| `pill_glass` | material | Material of the bar – see [Materials](../appearance.md#materials). |
| `pill_color` | string | Colour of the bar (a tint of its material). |
| `icon_glass` | material | Material of the icon – see [Materials](../appearance.md#materials). |
| `icon_on_glass` | material | Material of the icon while on – see [Materials](../appearance.md#materials). |
| `icon_background` | string | a colour behind the icon instead of its material |
| `modes_glass` | material | Material of the picked mode – see [Materials](../appearance.md#materials). |
| `modes_color` | string | Colour of the picked mode (a tint of its material). |
| `presets_glass` | material | Material of the picked preset – see [Materials](../appearance.md#materials). |
| `presets_color` | string | Colour of the picked preset (a tint of its material). |
| `scenes_glass` | material | Material of the scene buttons – see [Materials](../appearance.md#materials). |
| `scenes_color` | string | Colour of the scene buttons (a tint of its material). |
| `tray_glass` | material | Material of the drawer under a bar – see [Materials](../appearance.md#materials). |
| `tray_color` | string | Colour of the drawer under a bar (a tint of its material). |
| `settings_glass` | material | drawers: panel – the settings button on each bar |
| `settings_color` | string | Colour of the settings (a tint of its material). |
| `fill_source` | "light" \| "accent" | the brightness fill in the bar: the light's own colour (default) or the card's colour when on |
| `fill_color` | string | Colour of the fill (a tint of its material). |
| `fill_tone` | "warm" \| "accent" \| "glass" | layout: glass / ring – the filled part of the brightness bar: a warm light (`active_color`; default of glass), the accent, or no colour, only a lighter glass (default of ring); `fill_color` goes first |
| `fill_style` | "fade" \| "solid" \| "glow" \| "none" | fade (default, stronger on the left), solid, glow (bright edge at the value), none |
| `fill_strength` | number | how strong the fill is, % (default 34) |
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

With `drawers: panel` the card's own sidebar (a light's settings, from its settings button) is the same one: the rows and cards of `sidebar` come under the light's settings. `own: false` in `sidebar` leaves the card's own part out: only the rows and cards are shown.

## Tips

- In a grid row lower than the lights need (a paged room grid, say), the bars move closer together and then get smaller buttons until all of them fit – nothing to set.
- A switch in `lights` is a bar that only switches; `entities` makes one bar for several.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)
