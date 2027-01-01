# A house that follows the weather

A photo of a house behind your dashboard, with the weather outside your window: clouds move over the
roof, rain and snow fall, fog hides the far trees, and at night the windows light up. The garden changes
with the time of year and turns white when snow lies. Take one of two ready houses, or a photo of your own.

![The house dashboard while it snows](images/live-weather/dashboard.webp)

- [What you need](#what-you-need)
- [Turn it on](#turn-it-on)
- [Where the pictures come from](#where-the-pictures-come-from)
- [How the weather, the seasons and the night change](#how-the-weather-the-seasons-and-the-night-change)
- [Snow that stays on the ground](#snow-that-stays-on-the-ground)
- [Try every weather now](#try-every-weather-now)
- [Your own house](#your-own-house): [the photo](#1-take-the-photo) · [add it](#2-add-it) · [seasons](#3-choose-the-seasons) · [pictures](#4-make-the-pictures) · [check](#5-check-the-cut-out) · [try it and save](#6-try-it-and-save)
- [Privacy](#privacy)
- [In YAML](#in-yaml)
- [Troubleshooting](#troubleshooting)

| Summer, partly cloudy | Autumn, rain |
| --- | --- |
| ![Summer](images/live-weather/summer.webp) | ![Autumn](images/live-weather/autumn.webp) |
| **Winter without snow, fog** | **Snow lying, snowing** |
| ![Winter without snow](images/live-weather/winter.webp) | ![Snow lying](images/live-weather/snow.webp) |
| **Summer, thunderstorm** | **Snow lying, at night** |
| ![A thunderstorm](images/live-weather/storm.webp) | ![At night](images/live-weather/night.webp) |

## What you need

- **A glass dashboard.** The [House demo](demo.md#house) is laid out for it: the house on the left, the cards on the right.
- **A weather entity** in Home Assistant (`weather.…`). Most homes have one already; if not, add a weather
  integration in **Settings → Devices & services**.
- **A tablet or a computer.** A phone shows the house as a still photo.
- **For your own house:** a photo and an AI image generator. The two ready houses need neither.

## Turn it on

1. Open your dashboard in [Dashboard Studio](studio.md) and click **Dashboard** at the top of the list on the left.
2. On the right pick **Appearance**, stay on **By day**, and open **Background**.
3. Click **House with weather**.
   With a photo of a house already behind the cards, the weather icon above the preview takes you straight here – until you have tried it once.
4. Pick **Modern house** or **Classic house** – or [**Your own photo**](#your-own-house).
   For a ready house, say [where its pictures come from](#where-the-pictures-come-from).
5. **Weather by** – your weather entity. Empty = the first one in Home Assistant.
6. **Garden** – leave **By the date and snow** and the seasons change by themselves.
7. **Snow lying** – a sensor that says snow lies outside. Optional, see [below](#snow-that-stays-on-the-ground).
8. Save.

![Background in Dashboard Studio](images/live-weather/background.webp)

## Where the pictures come from

The two ready houses have a picture of every season in the sun, under clouds and at night. They would double the
installation, so they are not in it: when you pick a house, a window tells you how large they are, and asks.

| | Save to Home Assistant (local) | Show from GitHub (online) |
| --- | --- | --- |
| Downloaded | once, by the Studio | by each device into its browser's cache, once for the pictures it shows |
| Without the internet | works | only the photo of the house |
| Who sees it | nobody | GitHub sees the IP address of the device |

- **Modern house** – 21 pictures, 6.5 MB. **Classic house** – 21 pictures, 8.8 MB. In a demo dashboard also its cameras in the same weather, 37 pictures, 4.5 MB.
- Saved in Home Assistant they take about half as much again, as it doesn't store the WebP format.
- Saved once, they serve every dashboard and every device, and stay through updates of the cards.
- **Changed your mind?** Above the houses it says where the pictures come from; click **Change** and pick the other way.
  From GitHub to Home Assistant they are saved then; from Home Assistant to GitHub the saved ones stay until you click
  **Delete from Home Assistant** in the same window.
- The choice is per dashboard and house.

Until you answer, the house is a still photo and nothing is downloaded.

## How the weather, the seasons and the night change

Nothing to set up here: this is what the house does by itself.

**The weather** follows the state of the weather entity:

| You see | The entity says |
| --- | --- |
| Clear sky | `sunny`, `clear-night`, `windy` |
| Partly cloudy | `partlycloudy` |
| Overcast | `cloudy`, `windy-variant`, `exceptional` |
| Rainy | `rainy` |
| Pouring rain | `pouring`, `hail` |
| Thunderstorm, with lightning | `lightning`, `lightning-rainy` |
| Snowing | `snowy` |
| Sleet | `snowy-rainy` |
| Foggy | `fog` |

When the entity is unavailable, the last weather stays.

**The garden** goes by the month:

| Garden | Northern half of the world | Southern half |
| --- | --- | --- |
| Summer | April – September | October – March |
| Autumn | October, November | April, May |
| Winter without snow | December – March | June – September |
| Snow lying | while it snows, and while the **Snow lying** sensor is on – in any month | the same |

Which half you live in comes from your home's location in Home Assistant. To keep one garden all year, pick it in **Garden**.

**Day and night** switch with the dashboard: **Appearance → Day and night**, by the sun unless you changed it.

## Snow that stays on the ground

A weather entity says that it *is snowing*, not that snow *is lying*. Without a sensor the garden is white
only while it snows, and green or bare again when it stops. With one it stays white until the snow melts.

**Snow lying** takes any `binary_sensor` or `input_boolean` that is on while snow lies. Two ways to get one:

### A switch of your own

1. **Settings → Devices & services → Helpers → Create helper → Toggle**, name it *Snow on the ground*.
2. Pick it in **Snow lying**.
3. Turn it on when snow lies and off when it has melted – by hand or by an automation.

### By itself, from Open-Meteo

[Open-Meteo](https://open-meteo.com/) works out how much snow lies at a place. It is free and needs no account.
This adds a sensor that is on from 2 cm of snow and off again under 1 cm, so it doesn't flicker in between.

1. Add this to `configuration.yaml`. If you have `rest:` or `template:` there already, add only the items under them.

   ```yaml
   rest:
     - resource_template: >-
         https://api.open-meteo.com/v1/forecast?latitude={{ state_attr('zone.home', 'latitude') | round(2) }}&longitude={{ state_attr('zone.home', 'longitude') | round(2) }}&current=snow_depth
       scan_interval: 1800
       timeout: 20
       sensor:
         - name: Snow depth
           unique_id: snow_depth_open_meteo
           value_template: "{{ (value_json.current.snow_depth * 100) | round(1) }}"
           availability: "{{ value_json is defined and value_json.current is defined and value_json.current.snow_depth is number }}"
           unit_of_measurement: cm
           device_class: distance
           state_class: measurement

   template:
     - triggers:
         - trigger: state
           entity_id: sensor.snow_depth
         - trigger: homeassistant
           event: start
       variables:
         depth: "{{ states('sensor.snow_depth') }}"
       binary_sensor:
         - name: Snow on the ground
           unique_id: snow_on_the_ground
           icon: mdi:snowflake
           availability: "{{ is_number(depth) }}"
           state: "{{ depth | float(0) >= 2 or (depth | float(0) >= 1 and this.state == 'on') }}"
   ```

2. **Developer tools → YAML → Check configuration**, then restart Home Assistant.
3. Pick **Snow on the ground** in **Snow lying**.

Every half hour your home's location, rounded to about 1 km, goes to Open-Meteo. The depth is a calculation
for the area, not a measurement in your garden: a day's difference is normal. If you have your own snow
sensor, use that instead.

## Try every weather now

You don't have to wait for a storm:

- **In Dashboard Studio** – the list above the preview (**Weather as now**) shows the house in any weather. Only there; nothing is saved.
- **On the device** – add `?weather=storm&garden=summer` to the dashboard's address. Weather: `clear`, `partly`,
  `cloudy`, `rain`, `pouring`, `storm`, `snow`, `sleet`, `fog`. Garden: `summer`, `autumn`, `bare`, `snow`. Open the address without it and all is as before.

## Your own house

You need **one photo**. With it alone the clouds, rain, snow and fog already move over your house. Each
picture you add makes it more real: an overcast day without shadows, a night with lit windows, autumn, winter, snow.

**The editor doesn't make those pictures.** It writes the prompts for them, made for your photo. You give the
prompt and the photo to the AI image generator you like and bring the result back. The editor then fits it to your photo, cuts
out the sky and measures the distances. The two ready houses were made this way, with the image generator from
[ElevenLabs](https://elevenlabs.io/).

### 1. Take the photo

| | |
| --- | --- |
| **When in the year** | Late spring or summer, trees in full leaf. The photo is always the summer garden; the other seasons are made from it |
| **What light** | A bright day with an evenly grey sky is the easiest: no shadows that would have to be removed from the other pictures. It needs one more picture, **Summer – Sun**: without it the sky stays grey on a clear day. A sunny day with a clear blue sky works too. Avoid scattered clouds, dusk and backlight |
| **Shape** | Landscape, about 3:2. The background is 2560 × 1780; from a wider or taller photo you choose what stays |
| **Size** | As your camera takes it, at least 1600 pixels wide after the crop – better 2560 |
| **From where** | Eye level, far enough back that the whole house is in, with its roof. Hold the camera straight, no ultra-wide lens |
| **Sky** | A piece of open sky above the roof – that is where the clouds move |
| **Place in the picture** | The house on the side your cards don't cover. On the House demo that is the left |
| **Before you press** | Close windows, doors, the garage and the gate. No people, pets or cars; put away bins, hoses and laundry |

Take several from the same spot. A few minutes of tidying save more work than any prompt.

**Is it winter now?** You can start with what you have, but a bare garden will show all summer. Better
use one of the ready houses until spring, or look for a summer photo you already have.

### 2. Add it

1. In **Background** click **Your own photo**. The editor opens over the whole screen, with five steps at the top.
2. **Choose a photo**, or drag it in.
3. **Light on the photo** – **Sun** or **Overcast**, as it is on the photo. The prompts go by it, so set it now: with other pictures added it can't be changed.
4. **Crop**, if it is offered: what stays of a wider or taller photo.
5. **What should not be seen** – write it in your own words, in any language: *dustbins, the neighbour's car, scaffolding*.
   It goes into the prompts. People, animals and passing cars are in them already.

![Step 1, the photo](images/live-weather/editor-photo.webp)

The photo itself is on the dashboard too. If something on it bothers you, have it cleaned first: **Download the
photo**, **Copy the prompt**, give both to your generator, then **Add the clean photo**. Do it before the other
pictures – a new photo deletes those already added.

### 3. Choose the seasons

Tick the gardens you want: **Autumn**, **Winter without snow**, **Snow lying**. Summer is your photo.

- **Roof** – flat or pitched, for the snow on it.
- **What is gone in winter** – garden furniture, olive trees and palms, flower pots, a paddling pool, toys and
  the barbecue. All are ticked, so they disappear from the winter pictures. Untick what stays outside at your place.

![Step 2, the seasons](images/live-weather/editor-seasons.webp)

How many pictures it takes:

| You want | Pictures to make |
| --- | --- |
| Weather over your photo | none (from an overcast photo 1: the sun) |
| Summer by day and at night | 2: overcast, night |
| All four gardens by day | 4: one overcast each |
| All four gardens, day and night | 8: overcast and night of each |
| Everything, also with the sun in each season | 11 |

That is from a sunny photo. From an overcast one you make **Summer – Sun** in place of **Summer – Overcast**, so the count is the same;
with your photo alone, add that one first. Start with the overcast pictures; you can add the rest any time later.

### 4. Make the pictures

Click an empty place. On the right are its three steps:

1. **Download the original** – the picture to start from. It isn't always your photo: the snow, for example, is made
   from the winter without snow, so that every branch stays in its place.
2. **Copy the prompt** – in English, as generators understand it best.
3. In your image generator upload the original as the picture to **edit**, paste the prompt, and choose the same shape and the largest size it offers.
   Download the result and **Add a picture**.

![Step 3, the pictures](images/live-weather/editor-pictures.webp)

Go in this order: **Overcast** first, then **Night** and **Sun** of the same garden, and **Winter without snow** before **Snow lying**. A
place that needs another picture first says so.

Any generator that can edit a picture you give it will do, for example the one from ElevenLabs. One that only makes pictures from text
won't: it would draw a different house. Generators usually charge for each picture – look at the price before you make all of them.

**What the prompts take care of**

- The house, its windows, the trees and the view stay in their places.
- Without the sun there are no sunbeams, sunlit patches or shadows on the walls, roof, lawn and paths.
- In autumn and winter all windows, doors and gates are closed and awnings rolled in.
- In winter nothing is left that frost would kill, and nothing you put away.
- No people, animals, birds, smoke from the chimney or holiday decorations.
- At night the rooms are lit and the trees are only a faint reflection in the glass.

**Look at the result before you add it.** Generators don't always obey. Compare it with the original:

- the same number of windows, in the same places, and the same roof;
- no sunbeams or shadows left on an overcast or a night picture;
- no open window or door in autumn and winter;
- no trees that seem to grow inside a lit room.

If something is wrong, make it again with the same prompt, or tell the generator what to mend.
**Does not fit the photo** under a picture means that the house was moved or redrawn: make another.

> Real photos work as well. If you photograph the house in autumn or in snow from exactly the same spot, add that
> photo instead – the editor says whether it fits.

### 5. Check the cut-out

The first time the editor downloads what it needs to measure the photo (42 MB). Then it finds the sky and the distances by itself. **Correct
only what is wrong.**

![Step 4, the sky found](images/live-weather/editor-check.webp)

**Sky** – what is pink will be clouds. The house and the trees must stay without colour. Switch to **Storm** to
see the cut-out on a dark sky: any light rest of the old sky stands out. Zoom in with **2×** and **4×**.

![The cut-out on a stormy sky](images/live-weather/editor-storm.webp)

| Slider | Move it when |
| --- | --- |
| **Sky between leaves** | the old sky shines among the leaves (right), or leaves are missing (left) |
| **Branches** | thin twigs disappear (right), or look too thick (left) |
| **Light edges** | the roof or the trees have a light line around them (right) |

**As measured** puts them back. What is left in single places, mend with the brush: **Add** paints sky, **Remove** gives the photo back. Each season has its own sliders and corrections.

**Distance** – fog and rain grow thicker with it. If the line doesn't lie where the ground would meet the sky, move **Horizon**.

**Wet paving** – paint the terrace, steps and path, and they shine in the rain. Without it they stay dull.

### 6. Try it and save

Go through the weather, the seasons and the night on your house. **Pictures still missing** says what would look better with another picture.

![Step 5, rain over your own house](images/live-weather/editor-try.webp)

1. **Use on the dashboard** saves the pictures in Home Assistant and puts the house on the dashboard.
2. Save the dashboard in Dashboard Studio.

You can close the editor at any time: the work stays in this browser, so carry on in the same one. To add a season later, click **Edit your house** in **Background**.

## Privacy

- **The pictures of a ready house** come from GitHub only if you say so, or once while the Studio saves them ([more](#where-the-pictures-come-from)).
- **The editor measures the photo in your browser** and sends it nowhere for it. It only downloads the measuring model, from Hugging Face and jsDelivr.
- **An image generator does get your photo.** Before you upload it, cover the house number, number plates and anything else that says where you live, and read how the service uses pictures.
- **In Home Assistant** the pictures have long random addresses. Anyone who knows an address can open that picture, also without signing in.

## In YAML

```yaml
type: custom:glass-dashboard
house:
  scene: modern                              # modern | classic | own (made by the editor)
  pictures: online                           # a ready house: from GitHub; the Studio writes here the saved ones. None = only the photo
  weather: weather.home                      # empty = the first one in Home Assistant
  garden: auto                               # auto | summer | autumn | bare | snow
  snow: binary_sensor.snow_on_the_ground     # on while snow lies
```

The house takes the wallpaper's place. On a phone it is a still photo, by day and at night; a picture of its own goes first:
`responsive: { mobile: { wallpaper: … } }` ([Wallpapers](appearance.md#wallpapers)).

## Troubleshooting

- **The house doesn't move.** Under the houses it says **Only the photo is shown**: pick where the pictures come from. Or the device has no internet, or a saved picture was deleted from Home Assistant.
- **It still doesn't move.** Animations are off on the dashboard, or the device asks for less motion. Without WebGL in the browser the photo stays, too.
- **The garden is green although snow lies.** It has stopped snowing and **Snow lying** is empty, or its sensor is off.
- **The garden is always summer.** A season without its picture shows summer. For your own house add at least the overcast picture of each season; also check that **Garden** says **By the date and snow**.
- **The sky is grey on a clear day.** Your photo is an overcast one and **Summer – Sun** is missing.
- **The season or weather doesn't match outside.** Look at the state of the weather entity in **Developer tools → States**: the house shows what it says.
- **Shadows on the house on a grey day.** The overcast picture of that season is missing, or the generator left them in: make it again.
- **At night the house looks as by day.** That season has no night picture.
- **It is slow on an old tablet.** The drawing gets simpler by itself after a few seconds and stays so on that device. If that isn't enough, use a [picture](appearance.md#wallpapers).
- **The work is gone.** It is kept in one browser: another device, a private window or cleared browser data don't have it. The house saved on the dashboard stays.
