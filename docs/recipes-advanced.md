# Recipes: for the whole house

Bigger builds that need something set up in Home Assistant too: floors, statistics, cameras.

**Before:** [First steps](recipes-easy.md) · [Putting it together](recipes-intermediate.md)

## A house with several floors

A page of room cards, and in the dock a small menu with the floors. Pick one and only its rooms stay.

![The rooms of the house, the floors under the left dock](images/house/rooms.webp)

### 1. Floors in Home Assistant

1. Go to **Settings → Areas, labels & zones**.
2. Create the floors. Their level sets the order, their icon shows in the menu.
3. Put every area on its floor, and check that your lights and sensors have their area.

### 2. The page of rooms

1. Make a page or a pop-up for the rooms – see [A dock button](recipes-easy.md#a-dock-button-pop-up-or-page).
2. Add a panel with the layout **Grid** and three **Columns**.
3. Add a **Room** card for each room. **Fill in from an area** takes its name and devices from Home Assistant.
4. In the panel's **Layout** type `floor` into **Floor filter**.

Each card finds its floor from the area of its entities. For a room with no area, such as a garden, set the floor on the
card itself: `floor: Garden`.

### 3. The menu in the dock

1. You need a dock at that edge first, for example on the left.
2. Add a **Tabs** card above the panel of rooms. Set **Group** to `floor` and leave its **tabs empty**: it takes the floors
   from the rooms.
3. Set **Where it shows** to **At the left dock**.

![The Tabs card with the floors, shown at the left dock](images/recipes/floors.webp)

The floors sit in a capsule under the dock's buttons, and only while the page with the rooms is shown. **Number after a
tab** can add how many lights are on there.

```yaml
- type: custom:glass-tabs
  group: floor
  dock: left
  count_on: lights
- type: custom:glass-panel
  layout: grid
  columns: 3
  floor_group: floor
  cards:
    - { type: custom:glass-room-card, name: Kitchen, entities: [light.kitchen] }
    - { type: custom:glass-room-card, name: Garden, floor: Garden, entities: [light.garden] }
```

### More rooms than fit

Turn on **Pages** in the panel's **Layout** and the rooms are swiped by pages instead of scrolled.

**A floor is missing?** No card in the panel belongs to it. Check the area of the room's lights. More:
[Floors](cards/panel.md#floors) and [Tabs at a dock](cards/tabs.md#at-a-dock).

## Energy by day, week, month and year

Pick **Month**, step back with ‹, and every number, chart and heading shows that month.

![The Energy pop-up](images/rooms/energy.webp)

### How it works

Three parts, tied by one name – the **period group**:

1. **A picker** says which period is shown.
2. **Cards** that follow it ask for the numbers of that period.
3. **Home Assistant** has them ready: it keeps *long-term statistics* for every meter, for years. The cards store nothing.

### 1. Check your entities

Open **Developer tools → Statistics** and look for your meters. Whatever is listed there works, whichever integration it
comes from – an inverter, a smart meter, a plug.

| What you have | What to do |
| --- | --- |
| A meter in **kWh** that only goes up | Nothing, use it |
| Only power in **W** | Create a helper **Integral sensor** from it, with the time unit hours and the metric prefix *k*: it counts kWh |
| A sensor missing in Statistics | It has no `state_class`. An own template sensor needs `state_class: total_increasing`, `device_class: energy` and a unit |
| A meter that restarts every day | Fine as well, with `total_increasing` |

Statistics start on the day the entity gets its class. Older days stay empty.

### 2. Add the picker

1. Create a pop-up *Energy* with a dock button.
2. Pick the pop-up and open **Bottom menu**. For **The dock shows** choose **Periods: Day, Week, Month, Year**.
3. Set the **Period group** to `energy`.
4. For stepping back add a **Period bar** at the top, with the same group.

![The bottom menu set to periods](images/recipes/energy-menu.webp "phone")

### 3. Numbers

1. Add a **Status bar** and set its **Layout** to tiles.
2. Add an item for each meter: used, made, bought.
3. In the item open **Over a period** and set **Period** to **The period bar's**.
4. **Value** stays at **How much it went up**. For a price or a temperature pick the highest, the lowest or the average.
5. Set the **Period group** to `energy`.

![A value over a period](images/recipes/energy-value.webp "phone")

### 4. A chart

1. Install [apexcharts-card](https://github.com/RomRider/apexcharts-card) by RomRider from the Marketplace.
2. Add a **Chart**, turn on **Period** and set the same group.
3. Add your meters as its series, with the statistics type `change`.

Day shows hours, Week and Month days, Year months – by itself.

### The whole thing in YAML

Put your own entities in place of these three:

```yaml
type: custom:glass-popup
hash: "#energy"
name: Energy
bottom_menu: periods
period_group: energy
cards:
  - type: custom:glass-period-bar
    group: energy
  - type: custom:glass-status-bar
    layout: tiles
    columns: 3
    items:
      - name: Used
        entity: sensor.home_consumption          # kWh, only goes up
        statistic: { period: bar, group: energy }
        unit: kWh
        precision: 1
      - name: Made
        entity: sensor.solar_production
        statistic: { period: bar, group: energy }
        unit: kWh
        precision: 1
      - name: Bought
        entity: sensor.grid_import
        statistic: { period: bar, group: energy }
        scale: 0.3                               # the price of 1 kWh
        unit: EUR
        precision: 2
  - type: custom:glass-divider
    name: Used and made
    secondary: "{period} · kWh"
    period: { group: energy }
  - type: custom:glass-chart
    period: true
    group: energy
    card:
      type: custom:apexcharts-card
      series:
        - { entity: sensor.home_consumption, name: Used, type: column, statistics: { type: change } }
        - { entity: sensor.solar_production, name: Solar, type: column, statistics: { type: change } }
```

### When a number stays empty or doesn't change

- **Empty** – the entity isn't in **Developer tools → Statistics**.
- **Doesn't change with the period** – the group differs, or the item has a fixed period such as *Today*.
- **Far too high** – the whole meter is shown: **Over a period** isn't set.

More: [Day, Week, Month, Year](periods.md).

## Cameras with Frigate

The live picture of your cameras, and beside it what [Frigate](https://frigate.video) recorded: a person at the door, a car
in the drive.

![The Security pop-up with four cameras, the settings of the card on the right](images/recipes/cameras.webp)

### What you need

| | What for | |
| --- | --- | --- |
| **WebRTC Camera** (`AlexxIT/WebRTC`) | The live picture | Required |
| **Frigate** 0.14 or newer | Recordings, people and cars it saw | For recordings |
| **Frigate integration** (`blakeblackshear/frigate-hass-integration`) | Brings Frigate into Home Assistant | For recordings |
| **MQTT** | Frigate and Home Assistant talk over it | For recordings |

Without Frigate the card still shows the live picture.

### 1. Live picture

1. Install **WebRTC Camera** from the Marketplace and restart Home Assistant.
2. Add it in **Settings → Devices & services → Add integration**. It brings its own go2rtc server.

### 2. Frigate

1. Have Frigate running, with your cameras in it and recording turned on. Check them in Frigate's own page first.
2. Add the **MQTT** integration in Home Assistant and set the same broker in Frigate.
3. Install the **Frigate integration** from the Marketplace, restart, and add it with the address of your Frigate.
4. Check that you have new entities `camera.<name>`.

### 3. The card

1. Create a pop-up *Security* and add the **Camera** card.
2. Under **Cameras** add the entities **from the Frigate integration**. The card then finds their recordings by itself.
3. In **Parts** turn on the **Time line**, and **All cameras at once** if you have more of them.
4. Tap a recording in the finished dashboard: it plays in place of the live picture.

```yaml
type: custom:glass-camera
show_all: true
show_timeline: true
cameras:
  - { camera: camera.front_door, name: Front door }
  - { camera: camera.garden, name: Garden }
```

**A camera that isn't from Frigate's integration** can be tied to it: `frigate_camera: garden` is its name in Frigate.

### A faster picture, and no passwords

Name the stream in go2rtc's configuration and give the card only that name, as the camera's `url`. The address with the
password then stays out of the dashboard, which everyone who can open it can read.

### When something doesn't show

- **No live picture** – try the camera in WebRTC Camera's own card first. If it isn't there either, the problem is in the
  stream, not in this card.
- **Live works, no recordings** – the entity isn't from the Frigate integration, or Frigate isn't recording.
- **No All · Alerts · Detections** – Frigate older than 0.14.

More: [Camera](cards/camera.md).

## One set of pop-ups for several dashboards

A dashboard for the wall, another for the phone, and both open the same Climate and Energy. Keep the pop-ups in one place
and change them once.

1. Make a dashboard for the pop-ups alone, and hide it from the sidebar.
2. Create the pop-ups in it, or [copy](recipes-easy.md#name-and-copy-cards) those you have.
3. Open the wall's dashboard, pick **Dashboard** and open **Layout → Pop-ups**.
4. Under **Tablet and desktop** choose the dashboard with the pop-ups.
5. For another set on phones turn on **Different pop-ups on mobile**.
6. Do the same in the other dashboards.

![The Pop-ups section of the Dashboard item](images/recipes/popups-source.webp "phone")

Edit a pop-up from any of them: the change is saved to the one dashboard, so it shows in all.

> A pop-up from another dashboard always opens as a window. One that should be
> [a page](recipes-easy.md#a-pop-up-turned-into-a-page) has to be in the dashboard itself.

## A tablet on the wall

What turns a dashboard into a panel that is always on.

1. **Hide Home Assistant's bars.** **Dashboard → Layout → Full screen**. To have it on this tablet only, leave it off and add
   `?fullscreen=on` to the address the tablet opens. The way back is `?fullscreen=off`.
2. **Pick a look it can draw.** For a weaker tablet **Appearance → Glass → Light glass**. If it still stutters, turn off
   animations in **Layout → Motion**.
3. **Let pop-ups close by themselves.** In a pop-up **Behaviour → Closes by itself after**: `60` seconds.
4. **Dim it at night.** **Appearance → Day and night** by the sun, and a dark picture for the night.
5. **Add a clock for quiet hours.** The [Screensaver](cards/screensaver.md) is a card for a view of its own. A kiosk app such
   as Fully Kiosk opens that view when nobody touches the tablet.

A whole layout to start from: [A wall tablet](recipes.md#a-wall-tablet).
