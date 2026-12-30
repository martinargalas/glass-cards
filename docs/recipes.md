# Recipes

Step-by-step guides for what Dashboard Studio can do, from the first panel to a whole house – with a picture of where to
click. Start anywhere: each guide says what it needs.

| [First steps](recipes-easy.md) | |
| --- | --- |
| [How panels work](recipes-easy.md#how-panels-work) | Adding cards, and why a panel goes in a panel |
| [Open a pop-up from a card](recipes-easy.md#open-a-pop-up-from-a-card) | Tap a camera, see the security page |
| [Open a sidebar from a card](recipes-easy.md#open-a-sidebar-from-a-card) | More about one card, at the edge of the screen |
| [A dock button: pop-up or page](recipes-easy.md#a-dock-button-pop-up-or-page) | A dock can switch pages of the dashboard too |
| [Connect a calendar](recipes-easy.md#connect-a-calendar) | Google, local, holidays |
| [Add an event](recipes-easy.md#add-an-event) | And why the + is sometimes missing |
| [Name and copy cards](recipes-easy.md#name-and-copy-cards) | Between dashboards, and from dock to dock |
| [Pick theme colours](recipes-easy.md#pick-theme-colours) | Three colours for the whole dashboard |

| [Putting it together](recipes-intermediate.md) | |
| --- | --- |
| [A pop-up with scenes](recipes-intermediate.md#a-pop-up-with-scenes) | A row of moods for each room |
| [A different design for phone and tablet](recipes-intermediate.md#a-different-design-for-phone-and-tablet) | One dashboard, two layouts |
| [Filters in a pop-up's header](recipes-intermediate.md#filters-in-a-pop-ups-header) | By kind of device and by room |
| [A ring of choices](recipes-intermediate.md#a-ring-of-choices) | The radial menu of a room card's button |
| [An alarm clock](recipes-intermediate.md#an-alarm-clock) | The helpers it makes, and how to clean them up |
| [What the Dashboard item sets](recipes-intermediate.md#what-the-dashboard-item-sets) | Every section, and in which order |
| [See more of the picture](#see-more-of-the-picture) | Panels that fold away by their edge |
| [Messages from an automation](recipes-intermediate.md#messages-from-an-automation) | The bell in the dock |

| [For the whole house](recipes-advanced.md) | |
| --- | --- |
| [A house with several floors](recipes-advanced.md#a-house-with-several-floors) | Rooms by floor, the menu in the dock |
| [Energy by day, week, month and year](recipes-advanced.md#energy-by-day-week-month-and-year) | With meters of your own |
| [Cameras with Frigate](recipes-advanced.md#cameras-with-frigate) | What to install and how to join it |
| [One set of pop-ups for several dashboards](recipes-advanced.md#one-set-of-pop-ups-for-several-dashboards) | Change them once |
| [A tablet on the wall](recipes-advanced.md#a-tablet-on-the-wall) | Full screen, a look it can draw, the night |

The rest of this page are short, complete examples to copy. Each one works in the [demo](demo.md) – put
`demo: true` on the dashboard to try it before swapping in your entities.

## A rooms dashboard

For a home with many devices – the [demo's](demo.md) **By room** layout. One room at a time,
picked from a dock at the bottom; the places (devices, climate, energy, security) open as
[glass pop-ups](cards/popup.md) from a dock at the side.

```yaml
type: custom:glass-dashboard
preset: single               # the main area only
look: apple-home
accent: teal
overlay:
  - type: custom:glass-dock  # the places, at the side
    side: left
    items:
      - { icon: mdi:home-variant-outline, name: Home, home: true }
      - { icon: mdi:devices, name: Devices, link: "#devices" }
      - { icon: mdi:home-thermometer-outline, name: Climate, link: "#heating" }
  - type: custom:glass-dock  # the rooms, at the bottom
    group: room
    labels: true
    show_icons: false
    items:
      - { name: Living room, id: living }
      - { name: Bedroom, id: bedroom }
main:
  - type: custom:glass-panel
    visibility: [{ condition: select, group: room, id: living }]
    cards:
      - type: custom:glass-tile
        entity: light.floor_lamp
      # … the living room's devices
  - type: custom:glass-panel
    visibility: [{ condition: select, group: room, id: bedroom }]
    cards: []
```

The pop-ups: [Pop-up](cards/popup.md). The devices as photo tiles: [Tile](cards/tile.md) and
[Appliance](cards/appliance.md).

## A wall tablet

A side column with the essentials, the rooms in the middle, a dock for the rest. Kiosk apps
(Fully Kiosk, WallPanel) hide Home Assistant's own bars; the dashboard measures the space
above itself, so nothing is cut off.

```yaml
type: custom:glass-dashboard
preset: sidebar
look: light                  # nearly free on weak tablets; liquid on a strong one
appearance: sun
wallpaper: glass:hills-day
dark:
  wallpaper: glass:hills-night-blue-soft
left:
  - type: custom:glass-panel
    cards:
      - type: custom:glass-date-header
        greeting: true
      - type: custom:glass-clock-weather
        weather: weather.home
        hourly_forecast: 5
      - type: custom:glass-calendar
        fit: true
        calendars:
          - entity: calendar.family
main:
  - type: custom:glass-panel
    layout: grid
    columns: 3
    cards: []                # your room cards
overlay:
  - type: custom:glass-dock
    group: page
    items:
      - { icon: mdi:home-outline, id: home }
      - { icon: mdi:lightbulb-group-outline, id: lights }
```

## A phone dashboard

On a phone you want to know what's on and switch it off – not a shrunken tablet. Give the
dashboard a `responsive.mobile` block:

```yaml
responsive:
  mobile:
    left: null                       # no side column
    main:
      - type: custom:glass-panel
        glass: none
        layout: row
        cards:
          - type: custom:glass-clock-weather
            weather: weather.home
            show_clock: false
            hourly_forecast: 0
            daily_forecast: 0
            now_style: line
            view_layout: { grow: 1 }
          - type: custom:glass-people
            people: [{ entity: person.alex }, { entity: person.sam }]
            show_location: never
      - type: custom:glass-panel     # rooms as a swipeable strip
        glass: none
        layout: row
        scroll: true
        item_width: 46vw
        height: 220px
        cards: []                    # your room cards
      - type: custom:glass-now       # what's on, with an off button each
        title: Running now
```

## Energy with charts

A [period bar](cards/period-bar.md) and [charts](cards/chart.md) that follow it. Needs
apexcharts-card.

```yaml
type: custom:glass-panel
cards:
  - type: custom:glass-period-bar
    periods: [day, week, month, year]
  - type: custom:glass-divider
    name: Production and use
    icon: mdi:home-lightning-bolt-outline
    line: false
  - type: custom:glass-chart
    period: true
    color: "#ff9f0a"
    card:
      type: custom:apexcharts-card
      series:
        - entity: sensor.solar_energy
          name: Solar
          type: column
          statistics: { type: change }
        - entity: sensor.grid_energy
          name: Grid
          type: column
          statistics: { type: change }
```

## A quiet night

At night the dashboard on the wall shouldn't light up the room. On the dashboard:

```yaml
appearance: sun
dark:
  wallpaper: glass:hills-night-blue-soft
```

…and on room cards whose photos are too bright:

```yaml
dark:
  image_color: never         # grey photos at night, even with a light on
```

## See more of the picture

A photo of the house is the wallpaper and the cards cover half of it. Let them fold away: drag the panel's edge, column by
column, and a round button brings it back.

![The panel folded away, the button that brings it back at the right](images/dashboard/fold-away.webp)

1. Open the dashboard in [Dashboard Studio](studio.md) and pick **Dashboard** at the top of the structure.
2. **Layout → Folding panels**: turn on **Fold panels away by their edge**.
3. **Material of the button that brings it back** – leave it as the panel, or pick your own.
4. A panel that should stay put: pick it and turn off **Folds away by its edge** in its **Layout**.
5. Save. On the tablet, put a finger on the panel's left or right edge and drag it over the cards.

```yaml
type: custom:glass-dashboard
wallpaper: /local/house.jpg
fold_panels: true
```

How the columns are counted and what is remembered: [Folding panels](cards/dashboard.md#folding-panels).

## Blinds that follow the sun

A whole page with the automation switch, the sun over the compass and the season's slat
tilts: [Blinds that follow the sun](automation-cards.md).
