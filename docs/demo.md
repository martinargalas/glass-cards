# The demo dashboard

The fastest way to see what Glass Cards and Dashboard Studio can do: the author's own dashboard –
the same layout, photos and pop-ups – running on a made-up home. Alex and Sam, nine rooms, a heat
pump, solar panels with a battery, a washing machine, a robot vacuum, a mop and a lawn mower.

**Try it first in your browser:** the [live demo](https://glass.argalas.org/#demo) runs all three layouts
on the made-up home – **House**, **Rooms** and **Classic** one under another, tablet or phone, day or night.

**It doesn't touch your home.** Every card on it runs on invented devices. Switch the lights,
close the blinds, start the vacuum – it all happens in the demo only. Nothing is sent to your
devices and no entities are added to Home Assistant.

## Three layouts

The same made-up home comes laid out three ways – pick one, or add more:

| | **Rooms** | **House** | **Classic** |
| --- | --- | --- | --- |
| | ![The rooms demo](images/tablet-rooms.webp) | ![The house demo](images/house/small.webp) | ![The classic demo](images/tablet-day.webp) |
| In the sidebar | **Glass demo – Rooms** | **Glass demo – House** | **Glass demo – Classic** |
| The page | one room at a time, its devices in pictures | a photo of the house, the most used cards beside it | all the rooms, a photo of each, the time and weather beside them |
| Rooms | the dock at the bottom picks the room | a page of its own: **Rooms** in the dock at the top | room cards on the page |
| Pop-ups open from | a dock at the side: Energy, Alerts, Devices, Climate, Security | a dock at the side: Alerts, Activity, Calendar, Security, Scenes, Music | a dock at the bottom |
| Pages | three: Home, Number (big figures), Climate | Home, Rooms, Devices, Climate, Energy | one |
| Day and night | by the sun – its own night wallpaper | by the sun – the house by day and at night, or [with the weather outside](live-weather.md) | by the sun |
| Feels like | a device dashboard: speakers, purifiers, the coffee machine, the heat pump in pictures | a picture on the wall with the controls at hand | a wall panel with photos of the rooms |

Which one suits your home: [A new dashboard](studio.md#a-new-dashboard).

### House

**Glass demo – House** – a large photo of the house, by day and at night, and the home's most used cards on one calm surface beside it.

- **Home, Rooms, Devices, Climate, Energy** are in a dock at the top; what isn't there – Alerts, Activity, Calendar, Security, Scenes and Music – at the side; who is home is in the right corner. The weekly schedule and the air are tabs of Climate. Activity, Calendar, Security, Scenes and Music are its own pop-ups, the others the rooms demo's.
- **Security** shows four cameras at once, with the recordings of all of them beside; a tap on one shows it alone.
- **Calendar** has its views and calendars in the pop-up's header.
- **Activity** is the [activity card](cards/activity.md): what happened at home and who did it.
- **Rooms** – nine [room cards](cards/room-card.md) of one size, a photo of each; they fill the screen's height. A photo is in colour while the room's lights are on, grey when they are off, and takes their brightness and warmth. The floors are a capsule under the dock at the side: pick one and only its rooms stay. The buttons of the blinds, the TV, speakers, the lock and the mower open a ring of choices. A tap on a card opens the room: its thermostat, lights, blinds, player and appliances.
- **A clock** in white round digits stands on the photo, with the alarm and the solar power above the player.
- **More of the house** – turn on [Folding panels](cards/dashboard.md#folding-panels) and drag the cards away by their edge.
- **On a phone** the photo is at the top, the cards under it. The main menu is at the bottom; Activity, Calendar, Security, Scenes and Music are at the top.
- **Live weather and your own house** – pick **House with weather** under *Appearance → Background*: the weather outside over one of two houses, or over yours, [step by step](live-weather.md). A plain photo works too: *Background → Picture*, the night one after switching to **At night**. A phone can have its own: `responsive: { mobile: { wallpaper: /local/house-phone.jpg } }`.

| Rooms | On a phone |
| --- | --- |
| ![The House demo's rooms, the floors at the left](images/house/rooms.webp) | ![The House demo on a phone](images/house/phone.webp "phone") |

They are different approaches, so they live side by side as dashboards of their own – changing one
never touches the others.

## Add it

1. Open Dashboard Studio: add `?glass-studio` to the address of any Home Assistant page, e.g.
   `http://homeassistant.local:8123/lovelace/0?glass-studio`.
2. Click **New dashboard** in the top bar and pick a layout by its picture – **Day** / **Night** shows it at that time.

It appears in the sidebar and opens in Dashboard Studio. Each layout is one dashboard, with its pop-ups inside. Later
**Open it** under a picture just opens that layout – your changes are kept.

After an install, the bell gets a notification **Glass Cards are installed** with
**Install the demo dashboard →** – it adds **Glass demo – Rooms**; the other two are under **New dashboard** ([Install → Your first Glass dashboard](install.md#your-first-glass-dashboard)).
An administrator without a demo who opens Dashboard Studio is offered the rooms layout above the
preview (**Show it** / **Not now** – *Not now* asks again with a newer demo).

> You need to be an administrator to add a dashboard.

### A demo from version 1.12 or older

Up to version 1.12 the demos kept their pop-ups in a second dashboard, hidden from the sidebar (**Glass demo – pop-ups**,
**Glass demo – rooms – pop-ups**). Now they are inside the demo. What happens to yours:

- **You didn't change the demo:** the update brings the pop-ups inside and gives it its new name – **Glass demo** is now
  **Glass demo – Classic**, **Glass demo – rooms** is **Glass demo – Rooms**. A name you gave it stays. Dashboard Studio then
  offers to delete the old pop-ups dashboard, if no other dashboard uses it.
- **You changed it:** nothing changes by itself, not even the name. Dashboard Studio offers **Move them inside**: the
  pop-ups, with your changes, move into the demo. Until you do that, keep the pop-ups dashboard.

Dashboard Studio leaves such a dashboard out of its list. Open it anyway, and you get the dashboard that uses it, with its
pop-ups in the structure. The same goes for [pop-ups of your own in a separate dashboard](layout.md#pop-ups).

**What it adds to your Home Assistant's files:** nothing beyond the Glass Cards download itself.
The demo's pictures – the rooms, cameras, wallpapers and the small device pictures of the rooms
layout (about 60 kB for all of them) – come with Glass Cards, beside the bundle; nothing is copied
elsewhere.

### Cards the demo uses besides the glass ones

The dashboard and its pop-ups need only Glass Cards – the pop-ups are [glass pop-ups](cards/popup.md).
A few things inside them use other cards – install them from the Marketplace for the full demo;
without them those parts show an error card:

| Card | By | In the demo |
| --- | --- | --- |
| [apexcharts-card](https://github.com/RomRider/apexcharts-card) | [RomRider](https://github.com/RomRider) | The energy charts |
| [layout-card](https://github.com/thomasloven/lovelace-layout-card) | [Thomas Lovén](https://github.com/thomasloven) | The full-screen camera pop-ups; the rooms layout's pages |
| [solar-arc-card](https://github.com/martinargalas/ha-solar-arc-card) | the author of Glass Cards | The sun and solar production in the energy pop-up |

All the others' work Glass Cards build on: [Credits](credits.md).

![The lights pop-up over the dashboard](images/popup-lights.webp)

## What to try

**On the dashboard**

- The **dock** at the bottom opens the pop-ups: lights, blinds, weather, energy, heating,
  security, cleaning and more. They slide over the dashboard; ✕ or the back button closes them.
- Tap the light bulbs on the room cards. The photos turn from grey to colour when something is on.
- In **Lights**, pick a scene – the room's lights follow.
- Drag a blind's bar, or the brightness bar of a light.
- In **Security**, arm the alarm with the [Security](cards/security.md) card and watch the countdown;
  the [Camera](cards/camera.md) beside it plays the cameras and their recordings – tap one, pinch to zoom,
  swipe to the next.
- In **More**, the [Alarms](cards/alarms.md) card lists the alarm clocks, and **Ring an alarm** makes one ring:
  [Alarm ringing](cards/alarm-ring.md) comes up over the dashboard – Snooze it, or slide to stop.
- **Running now** lists everything that is on (on a phone, under the rooms). Switch one off from there.
- Open it on your phone: the same dashboard rearranges itself for the small screen, and the
  pop-ups have a phone layout of their own.

| Phone | Phone, a pop-up |
| --- | --- |
| ![](images/phone-day.webp) | ![](images/phone-lights.webp) |

**In the rooms layout**

- The **dock at the side** opens the pop-ups: energy, alerts, devices, climate and security.
  The **dock at the bottom** picks the room – the page shows its devices.
- Tap a device picture – a speaker, the purifier, the coffee machine: its panel slides out
  with everything it can do. The picture turns from grey to colour when it's on.
- Drag across a small lamp's tile to set its brightness – it lights up when you let go.
- **Devices** lists every device by category: the chips at the top pick the category, the
  drop-down the room.

| Devices | Energy |
| --- | --- |
| ![The Devices pop-up](images/rooms/devices.webp) | ![The Energy pop-up](images/rooms/energy.webp) |

- **Number** shows the home in big figures; **Climate** the heat pump, the rooms' temperatures
  and the air.
- In **Heating**, the bottom menu switches between the rooms, the weekly **Schedule** and the
  **Air** – the pop-up's own pages.
- In **Energy**, pick **Day**, **Week**, **Month** or **Year** in the dock at the bottom: the
  figures and charts follow the period ([how it works](periods.md)).
- Start a **timer** in the kitchen – it counts down and rings off by itself.
- On a phone the rooms are at the top and the pop-ups at the bottom. Tap the player's cover for the whole player.

| A room | Energy | Schedule |
| --- | --- | --- |
| ![The living room on a phone](images/rooms/phone-home.webp "phone") | ![The Energy pop-up on a phone](images/rooms/phone-energy.webp "phone") | ![The weekly schedule on a phone](images/schedule/phone.webp "phone") |

**In the House layout**

- **Rooms** in the dock at the top opens the nine room cards; pick a floor in the capsule at the left.
- Drag the left edge of the cards to the right: they [fold away](cards/dashboard.md#folding-panels), the clock and the player
  step aside and you see the whole house. The round button brings them back.
- Tap the weather tile: the forecast and the rain radar open in a sidebar.
- **Climate** has the weekly schedule and the air as its tabs, **Security** four cameras with their recordings.

**In Dashboard Studio**

- Switch the preview between **phone** and **tablet**, and between devices (iPhone, iPad, Galaxy Tab…).
- Click any card in the preview to see its settings on the right.
- Drag a room card to another place – in the preview or in the structure on the left.
- Open the dashboard's **Appearance** and try another look: *liquid*, *frosted*, *light*, *solid*.
- Use the day / night button above the preview to see the night look.
- Click **YAML** (the `{ }` button) to see the configuration change as you edit.

## Use it as a starting point

Every card on the demo is a regular glass card – only `demo: true` on the dashboard makes it
run on the made-up home.

**The whole demo as your dashboard**, step by step: [A demo made your own](recipes-advanced.md#a-demo-made-your-own).

**Only some of its cards:**

1. Copy a card (⌘C / Ctrl+C in Dashboard Studio) and paste it into your dashboard (⌘V / Ctrl+V).
2. Replace the entity ids with yours (`light.living_room` → your light) – in the card's settings
   every entity field has a picker.

## A new version of the demo

New versions of Glass Cards often bring a new demo, with the newest cards on it. **A demo you changed is never written over** – not the classic one, not the rooms one, not the house one. Each layout gets its own updates – the rooms one is **Glass demo – Rooms – newest** and **Glass demo – Rooms – mine** below, the others the same with **– House** and **– Classic**. What happens to yours depends on whether you changed it:

- **You didn't change it:** it's brought up to date the next time an administrator opens it. The old one is kept in the browser, and **Undo the last save** in Dashboard Studio puts it back.
- **You changed it:** it stays exactly as it is. Dashboard Studio shows *A new demo dashboard is available* with what's new, and offers:
  - **Open the newest demo**: adds a second demo beside yours, **Glass demo – Classic – newest**. From then on it's the one that gets the new demos.
  - **Replace mine**: your demo becomes the newest one. Your version is kept in the browser for **Undo the last save**.
  - **Not now**: it asks again with the next new demo.

**Glass demo – Classic – newest** belongs to the cards: the next new demo is written over it. If you changed it, Dashboard Studio asks first and offers **Keep mine as my own**: your version is copied to **Glass demo – Classic – mine** (it never gets updates), and the newest demo takes its place. In Dashboard Studio, **Delete this demo** removes it – your own dashboards aren't touched.

## Remove it

In Dashboard Studio, **Delete this demo** on the demo you have open. Or by hand in
**Settings → Dashboards**: delete the one with its name. A demo from version 1.12 or older may also have a dashboard
with **– pop-ups** in its name – delete that one too, if no other dashboard of yours uses it.
That's all there is to it.
