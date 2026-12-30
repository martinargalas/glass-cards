# Look and feel

How the dashboard looks is set on three levels, from broad to fine:

1. the dashboard's **look** – one choice that sets the glass of everything,
2. a level of glass, or one panel – its own **material** and colour,
3. a card's **Appearance** tab – the material, colour, font and icon of each of its parts.

What you leave empty follows the level above. Most dashboards only ever set the look and a wallpaper.

## Looks

In [Dashboard Studio](studio.md), pick the dashboard and open **Appearance → Glass**.

| Look | What it is | Speed |
| --- | --- | --- |
| **Liquid glass** (default) `liquid` | Panels of liquid glass that bend the wallpaper, with bright rims. Cards and buttons inside are matte tiles. | Heaviest – fine on recent phones, tablets and computers |
| **Frosted glass** `frosted` | Panels of blurred glass, blurred live by the browser. | Medium |
| **Apple Home** `apple-home` | Tiles straight on the wallpaper, like the Home app. A side column becomes a dark glass sidebar (on phones: the header and the top bar). | Medium |
| **Light glass** `light` | Looks frosted, but the wallpaper is blurred once in advance. Shows the wallpaper, not what moves behind it. | Fast – older tablets |
| **Solid** `solid` | Opaque slate panels, no blur or transparency. | Fastest – the weakest devices |

| Liquid glass | Frosted glass |
| --- | --- |
| ![The rooms dashboard in Liquid glass](images/appearance/look-liquid.webp) | ![The rooms dashboard in Frosted glass](images/appearance/look-frosted.webp) |
| **Apple Home** | **Light glass** |
| ![The rooms dashboard in Apple Home](images/appearance/look-apple-home.webp) | ![The rooms dashboard in Light glass](images/appearance/look-light.webp) |
| **Solid** | |
| ![The rooms dashboard in Solid](images/appearance/look-solid.webp) | |

```yaml
type: custom:glass-dashboard
look: frosted
```

> **A wall tablet with a weak GPU** (Galaxy Tab A, Fire HD…): start with **Light glass**. Its text is
> white, so give it a wallpaper that isn't too bright.

### Fine-tuning a look

Under the looks are the levels the look has set. Each takes a material and a colour with its strength:

| Level | In YAML | What it is |
| --- | --- | --- |
| **Panels** | `glass`, `glass_tint` | The large glass panels |
| **Cards** | `tile_glass`, `tile_tint` | The cards inside them |
| **Buttons, chips and people** | `control_glass`, `control_tint` | Round buttons, status chips, people |
| **Room bars** | `bar_glass`, `bar_tint` | The bar on a room's photo |

```yaml
look: liquid
tile_glass: frosted
glass_tint: { color: [0, 90, 160], strength: 20 }
```

Change one and the look reads **Custom**; pick a look to reset it. A panel has the same levels of its
own, for itself and the cards in it.

## Materials

A panel, a card and any part of a card can have a material of its own:

![The same tile in every material](images/appearance/materials.webp)

| Material | |
| --- | --- |
| `liquid` | Liquid glass – refracts the wallpaper |
| `dark-liquid` | Dark liquid glass, as the Apple Home sidebar – white text |
| `liquid-gl`, `dark-liquid-gl` | The same two drawn by WebGL on the part itself – the real lens over the wallpaper (over the photo on a room's tile). For buttons, chips and people (`control_glass`) and any part of a card. While a part is lit or picked it shows its colour instead |
| `frosted` | Frosted glass – blurred |
| `light` | Light glass – the pre-blurred wallpaper, no live blur |
| `flat` | No blur – a translucent tint only |
| `solid` | Opaque |
| `home` | Matte light-grey tile, as in Apple Home |
| `dark` | Dark glass, as Apple Home's controls |
| `none` | Nothing – no tile, border or shadow; just the content |

Every material can be tinted with a colour: set the part's `_color` (e.g. `bar_glass: liquid`,
`bar_color: blue`). A colour alone tints the part's default material.

**WebGL or CSS.** A panel, a card's background and a room's bar draw `liquid` and `dark-liquid`
with WebGL – the real refraction. Parts of cards and buttons draw them in CSS (blurred glass with
light rims), which is light on the device; pick `liquid-gl` / `dark-liquid-gl` there for the WebGL
glass. Each part in WebGL costs a little drawing on scroll, so keep it for a few parts.

**Where blur happens.** Only panels blur. Glass cards inside a panel are drawn flat on the
panel's glass – that is what keeps a full dashboard fast. A card gets a tile of its own only
if you give it a material.

## Theme colours

A theme is three colours that go together. Pick the dashboard and open **Appearance → Theme colours**.

![Theme colours in Dashboard Studio](images/appearance/theme.webp)

| Palette | In YAML | Accent | Second | Third |
| --- | --- | --- | --- | --- |
| **Lagoon** | `lagoon` | teal | sea green | periwinkle |
| **Harbour** | `harbour` | harbour blue | pale aqua | sand |
| **Ember** | `ember` | rust | amber | sage |
| **Grove** | `grove` | green | lime | copper |
| **Slate** | `slate` | slate blue | coral | mist |
| **Dune** | `dune` | brown | cream | sea grey |

- **Accent** works by itself: docks, switches, bars, a thermostat's mode and the tiles without a colour of their own.
- **Second** and **third** colour only where you pick them. Every colour choice of a card has a **Theme** row with the three:
  a part set to one of them changes with the theme. In YAML they are `accent`, `accent-2` and `accent-3`.
- A colour you set to a fixed one (`blue`, `#ff9f0a`) stays as it is in every theme.

| Lagoon | Ember | Grove |
| --- | --- | --- |
| ![The rooms dashboard in Lagoon](images/appearance/theme-lagoon.webp) | ![The rooms dashboard in Ember](images/appearance/theme-ember.webp) | ![The rooms dashboard in Grove](images/appearance/theme-grove.webp) |

In the pictures the air purifier is set to the second colour and the speaker to the third.

Themes are made for the rooms dashboard. On the classic one the room cards keep their own colours until you
set them to a theme colour. A dashboard without a theme looks as it did before.

```yaml
type: custom:glass-dashboard
palette: ember
```

### Your own theme

Change any of the three colours and the theme becomes **Custom**. It stays among the palettes while you try the others;
click it to have your colours back. There is one: changing a colour again changes it.

**Back to the saved theme** returns the colours and the glass tone you had when you opened the editor. **No theme** uses
Home Assistant's accent.

```yaml
palette: custom
custom_palette: ["#2b4a6f", "#e0a458", "#8cc3cc"]   # accent, second, third
```

### Glass tone

**Glass tone** makes all the glass a little cooler or warmer: **Neutral** (default), **Cool** or **Warm**
(`glass_tone: cool` / `warm`). A card's own glass colour comes first.

## Card backgrounds

A card can have a background of its own – a colour or a gradient. In the card's **Appearance → Card → Card background**
choose **Colour**, **Linear** or **Radial**.

![Cards with a colour, a linear and a radial gradient behind them](images/appearance/backgrounds.webp)

- **Colours**: click the gradient's bar to add one, drag it to move it. Each has its own opacity.
- **Linear** has an angle: 0 upwards, 90 to the right, 180 down.
- **Radial** has a middle – one of nine places, moved from there by `x` and `y` – and a size.
- The background lies over the card's glass, with any [material](#materials). Lower the opacity to let the glass through.
- A tile that fills with its colour while on shows that colour, not the background.
- Colours can be the theme's too: `accent`, `accent-2`, `accent-3`.

```yaml
type: custom:glass-tile
entity: light.floor_lamp
card_background:
  type: linear
  angle: 135
  stops:
    - { color: "#0f6e84", at: 0 }
    - { color: "#7fd4c1", at: 100 }
```

```yaml
card_background:
  type: radial
  position: top-right          # the nine places, middle by default
  size: 80                     # % of the way to the farthest corner
  stops:
    - { color: orange, at: 0, opacity: 90 }
    - { color: orange, at: 100, opacity: 0 }
```

One colour is `{ type: color, color: teal, opacity: 60 }`. A night background goes under `dark:`, as anything else in
[Day and night](#day-and-night). Docks, pop-ups, the screensaver and the divider have none.

**Dark or white text.** A text or icon colour set to **By the background** (`auto`) reads the card's background, and on a card
without glass the wallpaper behind it.

## Colours

Colours can be Home Assistant's names (`red`, `light-blue`, `amber`, `primary`…), any CSS
colour (`#ff9f0a`, `rgb(…)`) or `none`.

- **Theme colours** – `accent`, `accent-2` and `accent-3`, the dashboard's [theme](#theme-colours).
  **Accent first** (`accent_first: true`) puts the accent over the cards' own colours too.
- **A card's colour** – what a tile or a thermostat is coloured with. Tiles take it when they are on.
- **Active colour** – a part that is lit or picked: a lit bulb, a heating radiator, the open tab.

## Fonts and icons

In a card's **Appearance**, each text and icon has its own group: the name, the state, the value, the
icon off and the icon on. Set the colour, the size and a text's weight. YAML also takes a font, a
style and the letter spacing:

```yaml
fonts:
  name: { size: 15px, weight: 600 }
  state: { color: secondary }
  time: { font: Inter, style: italic, spacing: 1px }   # a system font, or one from Google Fonts
icons:
  icon: { color: grey }
  icon_on: { color: white }      # the same icon while on
```

A font that isn't on the device is loaded from Google Fonts, so the device needs the internet for it.

**Glass numbers.** The big numbers of the [thermostat](cards/thermostat.md), [air quality](cards/air-quality.md)
and the [screensaver](cards/screensaver.md) can be digits of liquid glass, in a rounded font that comes with the
cards. Their **Number material** (or **Digits material**) switches them to plain text.

**Round buttons** (dashboard → **Appearance → Round buttons**) sets one size for every card's round button:
`round_button_size` (40 px) and `round_button_primary_size` for play / pause (48 px).

## Copying a look

Each group in a card's **Appearance** (the bar, the icon, the buttons, a text…) has two small
buttons in its header: **Copy look** and **Paste look**. Copy the bar of one card, paste it on the
switch of another – in another card, on another dashboard or in another browser tab; the look stays
copied until you copy another.

- A part's look is matched by what each field is, not by its name: its material goes to the other
  part's material, its colour to the colour, sizes to sizes. When the other part has more materials,
  they all get the last one. Texts and icons only go to texts and icons.
- At the top of **Appearance**, **Copy card look** copies the whole card – every material, colour,
  font and icon, never its entities or texts. **Paste look** puts it on a card of the same kind, or on
  what another kind of card has of it. With one part copied, the button is **Paste on every part**:
  one material and colour for the whole card.
- The glass levels of a panel, the dashboard and a sidebar (*This panel*, *Cards inside*, *The
  window*…) have the same two buttons; a part's material and colour paste onto a level and back.
- In [Dashboard Studio](studio.md) the card's **⋮** menu has *Copy card look* and *Paste look* too.

Pasting is one change: in Dashboard Studio **Undo** takes it back.

## Animations

For the whole dashboard, **Layout → Motion** has two switches: **Cards rise into place** (`motion`) for the
entrance, and **Animations** (`animations`) for everything that moves – off, no card, pop-up or sidebar
animates. Off suits a weak tablet, or a calmer screen.

A card that moves – digits rolling, rings growing, a knob sliding, blocks springing – has an
**Animations** group in its Appearance: one switch for all of them (`animations: false` holds the
card still, its CSS transitions too), and under it a switch for each of its own (`animate_…`, see
the card's options). The system's *reduce motion* and Dashboard Studio's **Animations** switch hold
every card still as well; Studio's **Glass** switch draws the preview without the WebGL glass.

```yaml
type: custom:glass-schedule
animations: true
animate_drag: false      # the blocks snap, no spring
```

## Day and night

Dashboard settings → **Appearance → Day and night**:

| | |
| --- | --- |
| **By the sun** | Dark from sunset to sunrise (`sun.sun`) |
| **Follow the HA theme** (default) | Dark when Home Assistant is in dark mode |
| **Always light / Always dark** | |

Any card (and the dashboard) can have a different look at night. In the **Appearance** tab
switch to **At night**: what you change there is used only at night, the rest stays as by
day. In YAML it's the `dark:` key:

```yaml
type: custom:glass-room-card
image_color: active
dark:
  image_color: never      # a calm, grey photo at night
```

The look itself (Liquid glass, Frosted glass…) is the same day and night; at night you change its levels.

**Time tint** gives every glass surface a faint warm tint at sunrise and sunset. It is no longer in the editor and new
dashboards start without it; an older dashboard keeps it until you set `time_tint: false`.

## Wallpapers

Set it in **Appearance → Background**; the night one after switching to **At night**. In YAML it is
the dashboard's `wallpaper`, and the night one under `dark:`:

```yaml
wallpaper: glass:hills-day
dark:
  wallpaper: glass:hills-night-blue-soft
```

A new dashboard starts on the warm room, by day and at night. `glass:<name>` is a wallpaper that comes
with the cards; any image URL works too (`/local/wallpapers/my-day.jpg`). Empty = your Home Assistant theme's background.

| Bundled | Day | Night |
| --- | --- | --- |
| Blue hills | `glass:hills-day` | `glass:hills-night-blue-soft`, `glass:hills-night-amber` |
| Green hills | `glass:green-hills-day` | |
| Dunes | `glass:dunes-day` | `glass:dunes-night` |
| Calm sea | `glass:sea-day` | |
| Steel waves | `glass:steel-waves-day` | `glass:steel-waves-night` |
| Grey waves | `glass:grey-waves-day` | `glass:grey-waves-night` |
| Pastel waves | `glass:pastel-waves-day` | `glass:pastel-waves-night` |
| Warm room | `glass:room-brown-day` | `glass:room-brown-night` |
| House | `glass:house-day`, for a phone `glass:house-phone-day` | `glass:house-night`, `glass:house-phone-night` |

**A house that follows the weather** instead of a picture: **Background → House with weather** – live clouds, rain, snow and
fog, a garden for each season, day and night. How to set it up, and how to use a photo of your own house: [A house that follows the weather](live-weather.md).

A phone can have a picture of its own – `responsive: { mobile: { wallpaper: … } }`, its night one under `dark:` the same way.

The wallpaper is set by the glass dashboard and remembered by the browser, so a reload at night
doesn't flash the day picture. Calm pictures work best: glass refracts what's behind it, and
busy detail makes text harder to read.

## Fine-tuning

**Appearance → For advanced users** has the liquid glass's own sliders, with a live preview, and the
dashboard's `styles`. They adjust the whole system – corner radius, button sizes, the liquid
glass itself:

```yaml
styles:
  radius: 32px                 # corners of panels and tiles
  room_button_size: 46px       # the round buttons on room cards
  corner_shape: squircle       # Apple-style continuous corners (where the browser supports it)
liquid:
  rim_width: 1.25              # the bright edge of liquid glass
```

**Cards that are not glass** (from Home Assistant or the Marketplace) keep their own look; **Appearance →
Cards that are not glass** says how many there are and picks a theme for them in pop-ups.
