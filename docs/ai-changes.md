# Changing a dashboard, for AI assistants

What people say, and what to change. For the first version see the [reference](ai-reference.md); the
[rooms example](../examples/ai-rooms.yaml) is the finished look these changes lead to – copy from it. The windows of the
side dock are in the [windows example](../examples/ai-windows.yaml).

## One change at a time

1. Read the dashboard again: the user may have moved something in Dashboard Studio.
2. Change what was asked, in the smallest place that does it: one card before the panel, the panel before the
   dashboard. Keep every other option as it is, the ones you don't know too.
3. Save, then say in a sentence what changed, in plain words. Name an option only if the user has to find it.
4. *"Like this one"* means the whole look of that card or room: sizes, materials, colours, phone settings.

With a screenshot: say what you see that is wrong before you fix it. Compare size, order, material, colour, cut-off edges.

## What people say

| They say | They mean | Change |
| --- | --- | --- |
| Bigger, the main thing | more columns and rows | `view_layout: { span, row_span }`; a wide first column: the panel's `column_widths: 2.8 1 1 1 1` |
| Everything looks the same, or heavy | no order: cards of one size, small tiles stretched to fill a row | one big card, two middle ones, small tiles one column wide in the last row – see [Rooms to copy](#rooms-to-copy) |
| Put it together, one block | one surface | one `glass-panel` with `glass: frosted`, `tile_glass: home` round everything |
| Calmer, too colourful (the player) | no album colours | `art_background: false`, `controls_glass: flat`, `accent_color: "#1c1c1e"` and for the night `dark: { accent_color: "#f2f2f7" }` |
| More glass, like Apple's | liquid glass | [where it belongs](#where-liquid-glass-belongs) |
| I can't read it | too little contrast | that part `home` or `frosted`; white text only on dark glass |
| Show my real device | a picture | `image` on a large tile or appliance – see [Pictures](#pictures-and-colours) |
| Another colour | when it is on | `color` on the card; `accent` for the whole dashboard, or a [theme](appearance.md#theme-colours) (`palette`, after version 1.12.4) |
| A gradient, a colour behind the card | the card's own background | `card_background`, after version 1.12.4: [Card backgrounds](appearance.md#card-backgrounds) |
| Warmer or cooler glass | the tone of all the glass | `glass_tone: warm` / `cool` on the dashboard, after version 1.12.4 |
| It's cut off / under the dock | rows too high | lower `row_heights`; `pages: true` with `pages_fill: true` or `pages_avoid_dock: true` |
| Put it back, I liked it before | your last change, or a part of it | only what you changed in that step; the rest stays. Note the old values before every change |
| Nicer, prettier, modern | nothing you can name yet | don't rebuild: improve one or two visible things, say which, and offer examples of a more precise wish (*too much white*, *the heating is too big*) |
| Wrong on my phone | the phone's layout | `responsive: { mobile: … }` – nothing else |
| An empty place on my phone | a wide card follows a narrow one | another order on the phone: `view_layout: { order: 3 }` in the `mobile` of **every** card of that grid. Of an odd number of cards one takes both columns |
| Darker at night | the night look | `dark: { … }` on the dashboard, a panel or a card |
| Open it when I tap | a pop-up or a sidebar | `popup_link: "#name"`; details of one device: its [sidebar](sidebar.md) |

## Layouts have names

One card has several layouts, and the user may name one from the documentation (*"the dial"*, *"bars"*) or send a
link to a card's page. Use exactly that layout. If they only describe it, pick from the card's page and say its
name, with a link to the page: it has a picture of each, so they can ask for another.

| Card | `layout` |
| --- | --- |
| [Thermostat](cards/thermostat.md) | `dial` the large ring, `stepper` one low row, `room` a room with its graph, `tile` |
| [Lights](cards/light.md) | `bars` a bar to dim each light (default), `buttons` round ones that only switch |
| [Blind](cards/blind.md) | `bars` side by side (default), `vertical` a tall tile, the blind coming down it |
| [Camera](cards/camera.md) | `side` recordings beside the picture, `stacked` under it |
| [Security](cards/security.md) | `card` the whole panel (default), `header` a slim one for a pop-up's title, `keypad` |

## Where liquid glass belongs

`liquid-gl` is the real lens, drawn by WebGL: it bends what is behind it. It needs something behind it to bend,
and each one costs drawing. So the large areas are quiet and the small parts you touch are liquid.

| Part | Material | Set it? |
| --- | --- | --- |
| The wallpaper's panel, one for the whole room | `frosted` | yes: `glass: frosted` |
| Cards in it | `home` (matte) | yes: `tile_glass: home` on the panel |
| Panels in that panel | `none`; the bar on top `home` | yes – a second blurred panel in a panel looks muddy |
| Docks | liquid glass | no, they are by themselves |
| Switches, the level bar of a large tile, the dial's knob, number and mode pill | liquid glass (WebGL) | no, they are by themselves |
| The stepper's number | `liquid-gl` | **yes: `number_glass: liquid-gl`** – plain text without it |
| Labels and controls over a camera's picture | `liquid-gl` | **yes: `badge_glass`, `player_glass`** |
| The player's buttons | over the cover `liquid-gl`, by itself; on a white card `flat` | `controls_glass: flat` with `art_background: false` |

Don't set a plain `toggle_glass`, `bar_glass` or `handle_glass`: any other material takes the liquid glass away.
On a weak tablet choose `look: light` instead of removing it card by card.

By day `home` and `frosted` carry dark text, `dark` and `dark-liquid` white. By night the materials turn dark by
themselves with `appearance: sun`; only colours you wrote yourself need a night one:

```yaml
accent_color: "#1c1c1e"
dark: { accent_color: "#f2f2f7" }
```

All materials: [Look and feel](appearance.md#materials).

## Sizes that work

A room on a tablet, in one grid with `column_widths: 2.8 1 1 1 1` and `row_heights: 184px 198px 128px` (with
`pages_fill: true` they grow on a taller screen):

```
┌────────────────┬───────────────────────────┐
│                │  player             span 4│ 184
│  thermostat    ├─────────────┬─────────────┤
│  row_span: 2   │  device     │  device     │ 198   span 2 each
├────────────────┼──────┬──────┼─────────────┤
│  weather       │ lamp │ lamp │  camera     │ 128   small tiles, span 2
└────────────────┴──────┴──────┴─────────────┘
```

- `row_span: 2` for `layout: dial`; a thermostat in one row is `layout: stepper`.
- The low last row is for small tiles (no `size: large`), `variant: tile` weather and a camera.
- Every room uses the same grid: only its cards change. Asked for one room first? Give it a panel of its own with
  the new grid, the others follow when the user likes it.
- Cards fill the grid in the order they are written.
- `pages_fill: true` stretches the rows to the screen's bottom. It makes them lower only by Home Assistant's header:
  rows that fit without it stay on one page with it (off: `fit_header: false` on the dashboard). Anything else that doesn't fit goes to a second page. A room with more rows on purpose: put its id in `pages_off` and it scrolls.
- On the phone: `column_widths: 1 1`, `row_heights: ""`, and each wide card its own
  `responsive: { mobile: { view_layout: { span: 2, row_span: 1 } } }`.

### Rooms to copy

The same grid as above, so changing rooms doesn't move the big shapes. Pick by what the room has, not by its name.

```
Lights and two devices (a kitchen)            Tall things (an office)
┌────────────────┬──────────────────────┐     ┌────────────────┬──────────────────────┐
│ stepper        │ player        span 4 │     │ stepper        │ player        span 4 │
├────────────────┼───────────┬──────────┤     ├────────────────┼───────────┬─────┬────┤
│ lights: bars   │ device    │ device   │     │ lights: bars   │ device    │blind│desk│
├────────────────┼─────┬─────┴──────────┤     ├────────────────┤ span 2    │ ↕2  │ ↕2 │
│ weather        │tile │ camera  span 3 │     │ weather or air │ row_span 2│     │    │
└────────────────┴─────┴────────────────┘     └────────────────┴───────────┴─────┴────┘

No player (a bedroom)
┌────────────────┬──────────────────────┐
│ dial           │ lights: bars  span 4 │
│ row_span: 2    ├───────────┬──────────┤
│                │ device    │ device   │
├────────────────┼─────┬─────┼─────┬────┤
│ weather        │tile │tile │tile │tile│
└────────────────┴─────┴─────┴─────┴────┘
```

- Lights that dim or change colour: one `glass-light` with `layout: bars`. **Two of them** fit the 198 px row; a third
  is cut off there and goes to the last row as a small tile (three in one card need 240 px). Lights that only
  switch: small tiles, one column each, half the width of a device.
- Two large devices a screen, one of each [colour](#pictures-and-colours). The third and fourth make a row on the
  room's next page, the same height as on the first (about 200 px), not one device across half the screen; only if the user wants everything on one screen is the third a small tile.
- **The device that matters or looks good is large**: a `glass-appliance`, `size: large`, `span: 2`, with its picture. A
  coffee machine, a robot vacuum, a purifier, an oven, a dishwasher, a washer, a speaker, a computer; first those used
  every day and those with a [picture](#pictures-and-colours). Never shrink one to a small tile while a window or a
  motion sensor beside it takes the room: the sensors go. In a room with one such device it is the room's centre.
- Small tiles for the last row: a lamp, a fan, a window, a door, a plug, a scene.
- Blinds are always `layout: vertical`, one column and two rows (`row_span: 2`), beside a standing desk if there is one.
  The default sliders are cut off in a 190 px row and amber beside the accent.
- A camera belongs to the room it looks at (the front door: the hallway, the garden: the garden) and to Security. It is
  not a filler for the last row of a bedroom or a bathroom.
- No holes: a card that doesn't fill its two rows leaves one below. The whole alarm panel (`glass-security`) is such a
  card, so keep it out of the rooms: the bar on top shows its state and opens the Security window.
- A device over two rows needs a tall picture; without one, put two devices above each other instead.

## Pictures and colours

**Never a picture from the internet on your own:** a room's photo isn't the user's device, it may be someone's work and it can
disappear. No fitting picture below: leave `image` out, the icon looks better than a stranger's bedroom.

Large tiles and appliances take a picture of the device, cut out. These come with Glass Cards; use one only for
that device or one that looks like it, and tell the user which is a stand-in:

| `image: glass:demo/…` | |
| --- | --- |
| `device-sonos-era-100-white.webp`, `device-sonos-arc-ultra-era-300-set.webp`, `device-sonos-roam.webp`, `device-google-nest-mini.webp`, `device-nest-hub-max-store.webp` | speakers, a display |
| `device-dyson-big-quiet.webp`, `device-purifier.webp` | air purifiers |
| `device-roborock-saros10.webp` | a robot vacuum |
| `device-dishwasher.webp`, `device-oven.webp`, `device-la-marzocco-linea-mini.webp` | the kitchen |
| `device-midea-elite-indoor.webp`, `device-viessmann-vitocal-200-s.webp` | an air conditioner, a heat pump |
| `device-mac-mini.webp`, `device-lian-li-q58-white.webp` | computers |

Another device: leave `image` out and the card shows an icon, until the user has [its picture](device-pictures.md).

### Ask about the user's own devices

The user's own coffee machine on the card does more than any setting. So when the first version is done, **ask once**,
naming the devices with a large card and the model Home Assistant knows (the device's manufacturer and model):

> Your oven, dishwasher and vacuum have large cards. Shall I find pictures of your exact models and put them there?
> The oven is a Bosch HBG7341B1. I don't know the vacuum's model, which one is it?

Don't hold up the dashboard for the answer, and don't look for anything before a yes. Then, for each device:

1. **The exact model, in its colour.** Ask when Home Assistant doesn't know it. Look on the maker's own product page
   first: the device alone, from the front, on white or already cut out. Not found: say so and keep the icon, a similar
   model isn't the user's.
2. **Cut it out.** Remove the background if it has one, erase the shadow, trim the empty margins, save a PNG or WebP
   with real transparency, 600 to 1000 px. [What a good picture looks like](device-pictures.md#what-a-good-picture-looks-like).
   Can't you edit pictures? Give the user the link and the page's steps.
3. **Look at the result** on the card's colour (`#7c8cf0`, `#5fb3a6`): no white box, no halo, no checkerboard.
4. **Save it in Home Assistant** as `config/www/devices/<device>.png`, in the card `image: /local/devices/<device>.png`.
   If you can't write there, hand over the files and say where they go. Never link the maker's website in `image`.

The pictures belong to their makers: they are for the user's own dashboard, not for sharing it with others.

**On one screen of a room: at most one device in `#7c8cf0` and one in `#5fb3a6`.** Two coloured devices are the
eye's rest point, a third one of either colour makes a patchwork. A room with more devices has them on its next
page (`pages: true`: a further row, again one of each) or, where the panel scrolls, below the first screen. Tell the
user where they went.

**The side dock wears the accent.** With a dock of rooms at the bottom and one of windows at the side, the open item
at the side is in the dashboard's accent (`indicator: accent`), the picked room at the bottom stays white
(`indicator: light`). So the dock, the switches and the thermostat are one colour. Change `accent` on the
dashboard and all of it follows; never write the accent's colour into the dock.

Two colours are enough: `#7c8cf0` and `#5fb3a6` side by side, the accent for lights and switches (amber only if the user asks: beside these two it stands out). A tile takes its
colour while on; `tile_color: always` keeps it for a machine that is off most of the day.

## The bar on top

A row panel with `glass: home`: short facts on the left, people on the right. An item can change with its state –
write it once per state, each with its own `visible`. For an alarm list the armed states, never "not disarmed": it
would say *Secured* while the alarm rings. *How much power we use* is the house's consumption, not the grid's flow.
The bar takes about 80 px: lower the `row_heights` by as much. The whole bar is in the [rooms example](../examples/ai-rooms.yaml).

## Sidebars

A panel that comes in from the right on a tablet (on a phone it takes the screen) with what didn't fit on the card.
**It holds the device you tapped, nothing else**: the vacuum's card opens the vacuum, never a *Housework* window with
the washer and the bins. So no `popup_link` on a device's card. Make sidebars with the first version, for these cards:

- **The weather tile**: the forecast and the details. In every room that has the tile, the same one.
- **An appliance** (washer, dishwasher, oven, coffee machine, purifier, mower) has one by itself, laid out from its
  `kind`: a tap or its round button opens it. Your part is to fill the card's slots (`program`, `progress`,
  `remaining`, `door`, `filter`…) and to leave out `tap_action`: `more-info` replaces the sidebar with a plain dialog.
  Then look at the device's other entities and add what is missing as rows: `pills` (readings), `charts` (a
  temperature, the power), `switches`, `numbers`, `selects`. A sidebar with two or three pills looks empty:

  ```yaml
  type: custom:glass-appliance
  entity: sensor.oven_operation_state
  view: tile
  kind: oven
  program: sensor.oven_active_program
  progress: sensor.oven_program_progress
  remaining: sensor.oven_remaining_time
  door: binary_sensor.oven_door
  pills:
    - { entity: sensor.oven_target_temperature, name: Set to, icon: mdi:thermometer }
  charts:
    - { entity: sensor.oven_temperature, name: Temperature, hours: 6 }
  ```

  A vacuum has its Clean, Pause and Go home buttons there by itself, don't add `buttons`. Add `pills` for the area cleaned today and the last run, `meters` for its filter, brushes and dust bag (`max` in
  the sensor's own unit: a new filter's hours, or 100 for %). What a slot already holds (`battery`, `remaining`, `door`)
  is shown by itself, don't list it again; with a map of the rooms, `panel: { type: custom:glass-room-map, … }`.
- **A dimmable lamp as a small tile** has its brightness, white and colour there: `tap_opens: panel` when the tap should
  open them instead of switching.
- **An appliance with nothing but a switch** (a coffee machine on a plug): `panel_height: auto`, or the panel is empty.
- **A computer or a server**: `kind: computer`, its load as `charts`, the disk as `meters`.

**A tap on a small tile never opens Home Assistant's own dialog.** It breaks out of the dashboard's look, and a sensor
does it by default, so set every small tile that doesn't switch something:

| Small tile | A tap |
| --- | --- |
| a lamp, a plug, a fan, a scene | switches it: leave `tap_action` out |
| a number (humidity, power, temperature) | its own sidebar with a graph: `charts`, no `tap_action` |
| yes / no (a window, motion, smoke, a door) | nothing: `tap_action: { action: none }` |
| a lock, a gate, a garage door, a valve, a fireplace | its own sidebar with `buttons`, and `show_toggle: false`: a stray tap moves nothing |

```yaml
- type: custom:glass-tile
  entity: sensor.bedroom_humidity
  name: Humidity
  charts:
    - { entity: sensor.bedroom_humidity, name: Humidity, hours: 24 }
  panel_height: auto            # as tall as what is in it
- type: custom:glass-tile
  entity: lock.front_door
  name: Lock
  show_toggle: false
  buttons:
    - name: Unlock
      icon: mdi:lock-open-variant
      close: true
      action: { action: perform-action, perform_action: lock.unlock, target: { entity_id: lock.front_door } }
    - name: Lock
      icon: mdi:lock
      close: true
      action: { action: perform-action, perform_action: lock.lock, target: { entity_id: lock.front_door } }
```

A sidebar belongs to **one device**; a whole topic (security, energy) is a pop-up from the side dock.
Leave `panel_height` out for a lock, a gate or a door: the sidebar then has the screen's whole height, like the weather's. With
`auto` it shrinks to a small box that looks like a window of its own.

The weather tile with its sidebar:

```yaml
type: custom:glass-clock-weather
weather: weather.home
variant: tile
icon_style: realistic
sidebar_opens: tap
sidebar:
  title: Weather
  own: false
  width: 420
  cards:
    - type: custom:glass-clock-weather
      weather: weather.home
      show_clock: false
      show_date: false
      show_condition: true
      icon_style: realistic
      hourly_forecast: 5
      daily_forecast: 5
      details: [humidity, wind, sunrise, sunset]
      details_columns: 2
      dividers: true
      tap_action: { action: none }
```

## Pop-ups in the same style

**Security, Energy and Climate** are the usual windows of the side dock: build each one the home has entities for.
Offer **Devices** and **Alerts** when you hand over, they are in the same example.
Copy them from the [windows example](../examples/ai-windows.yaml). While a window is open it **lends the dock at the
bottom its own menu** (`bottom_menu`), never leave the rooms there:

| Window | The dock at the bottom | What is in it |
| --- | --- | --- |
| Security | the cameras by name (`pages`, one each) | the picture, its recordings and time line, the alarm in the title |
| Energy | Day · Week · Month · Year (`periods`) | four figures, a graph of used and made, the solar ring, where it went |
| Devices | none (`hidden`) | everything in the home, a panel per kind; the kind and the room picked in the title |
| Alerts | the rooms stay | what needs attention: an open window, an unlocked door, a finished machine |
| Climate | Rooms · Air (`pages`) | the heat pump and the air conditioner, a card per room; CO₂, humidity, the purifier |

`fit: dashboard` makes the window as large as the dashboard's panel; `header: false` with a
[`glass-popup-header`](cards/popup-header.md) as its first card gives it a title that can hold buttons. The
panels inside have `glass: none`: the window is the glass. A link like `#security` needs its
pop-up in `overlay`.

- **The title is not only a title**: put the window's controls in it (`cards:` of the `glass-popup-header`) – the alarm's
  modes in Security, ‹ the day › in Energy (`glass-period-bar`, steps back day by day), filters in Devices
  (`glass-tabs`, `style: chips` or `dropdown`), a search over a music library (`search: true`).
- **Another shape on the phone**: a grid of small cards becomes a row to swipe sideways:
  `responsive: { mobile: { layout: row, scroll: true, item_width: 150 } }` on its panel. Good for Devices, lights, scenes.
- **The title on the phone**: `icon_place: apart` drops the window's name. Use it only when the header holds a menu or
  buttons, else the bar stays empty.
- **Every camera of the home** is in Security, one page each. Two at once, one big and one small: two camera cards in a
  grid on one page.
- **Climate**: a `glass-thermostat` with `layout: room` per room, up to five in a row on a tablet. The week's plan is a
  page of its own with a [`glass-schedule`](cards/schedule.md).
- **Energy is about statistics**: everything in it follows the period picked in the dock (`statistic: { period: bar,
  group }`, `period: true` on the chart, see [periods](periods.md)). Use the meters that count up (`total_increasing`),
  not the "today" sensors. No devices to control here: the heat pump and the water heater are cards in Climate, in
  Energy only a bar under *Where it went*. Look whether a negative grid number means buying or selling before you name it.
- The graph needs [apexcharts-card](https://github.com/RomRider/apexcharts-card). If it isn't among the dashboard
  resources, tell the user to install it from HACS; until then leave the graph out.

Recordings need Frigate's integration (its cameras have the attributes `client_id` and `camera_name`): with it always
show them. Without it set `show_events: false` and `show_timeline: false`, and
`aspect_ratio: 2/1` so that the picture and the cameras' switch fit the window.
Cameras need the WebRTC Camera integration for a live picture. If the integration isn't installed the picture says
*Configuration error*: give each camera a `live_card` until it is.

```yaml
cameras:
  - camera: camera.front_door
    name: Entrance
    live_card: { type: picture-entity, entity: camera.front_door, show_name: false, show_state: false, camera_view: auto }
```

## Dashboard Studio and you

The user edits the same dashboard by hand in [Dashboard Studio](studio.md) (`?glass-studio` after its address).

| Quicker by hand | Quicker for you |
| --- | --- |
| dragging a card, its size, a column's width | a new room, a pop-up, a dozen cards alike |
| trying materials and colours on one card | the same change in every room |
| the phone's order of cards | finding the right entities |

- **"I changed it in the Studio"**: read the dashboard, say what is different, keep it.
- Tell the user to save in the Studio before you write, and to reload the page after. If both changed the same
  place, the Studio asks which version to keep.
- To point at a setting, say where it is: *click the card → Appearance → …*.
