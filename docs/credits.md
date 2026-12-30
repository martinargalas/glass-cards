# Credits

Glass Cards are built on other people's work, and the demo and this site use more of it.
What isn't Glass Cards' own is listed here, with the people who made it. A card that needs
or wraps one of these (Bubble Card, apexcharts-card, WebRTC Camera) also names it in its
editor, in the **Credits** tab; the ideas taken from other cards are listed here only.

## Cards by others

### Needed by some glass cards

| Project | Author | Used for |
| --- | --- | --- |
| [Bubble Card](https://github.com/Clooos/Bubble-Card) | [Clooos](https://github.com/Clooos) | **Pop-ups, if you prefer its own** – the classic demo's pop-ups are Bubble Card's. Glass Cards place them, open them from the dock and give them the glass header and look. Glass Cards have [pop-ups of their own](cards/popup.md) too; Bubble Card's stay supported. Install it from the Marketplace. |
| [apexcharts-card](https://github.com/RomRider/apexcharts-card) | [RomRider](https://github.com/RomRider) | **The charts.** The [Chart](cards/chart.md) card wraps apexcharts-card: apexcharts-card draws the chart, the glass card sets its span for the period bar and its look. Install it from the Marketplace. |

### Used in the demo dashboard

The demo is the author's own dashboard, so it also uses what that dashboard uses:

| Project | Author | Used for |
| --- | --- | --- |
| [layout-card](https://github.com/thomasloven/lovelace-layout-card) | [Thomas Lovén](https://github.com/thomasloven) | The layout of the full-screen camera pop-ups. |
| [solar-arc-card](https://github.com/martinargalas/ha-solar-arc-card) | the author of Glass Cards (a separate project) | The solar flow in the energy pop-up. |

## Inspired by

Projects whose idea or design a card follows. Their code is not copied.

| Project | Author | Followed in |
| --- | --- | --- |
| [clock-weather-card](https://github.com/pkissling/clock-weather-card) | [pkissling](https://github.com/pkissling) | [Clock and weather](cards/clock-weather.md): the clock above the forecast with temperature bars. |
| [liquid-glass-js](https://github.com/dashersw/liquid-glass-js) (MIT) | [dashersw](https://github.com/dashersw) | The liquid glass look: the refraction model and its defaults. |
| [Hovira](https://codeandchill.store/templates/hovira) | Code & Chill | The rooms dashboard: one room at a time, its devices as photo tiles, the places from a dock at the side. |
| [honeycomb-menu](https://github.com/Sian-Lee-SA/honeycomb-menu) | [Sian-Lee-SA](https://github.com/Sian-Lee-SA) | [Menus](actions-and-conditions.md#menus) (`action: menu`): related choices that open around a button, e.g. a blind's positions. |
| [atomic-calendar-revive](https://github.com/totaldebug/atomic-calendar-revive) (MIT) | [totaldebug](https://github.com/totaldebug) | [Calendar](cards/calendar.md): the events of several calendars in one list, each in its colour. |
| [custom_card_person_info](https://ui-lovelace-minimalist.github.io/UI/usage/custom_cards/custom_card_person_info/) from [UI Lovelace Minimalist](https://github.com/UI-Lovelace-Minimalist/UI) | [Jordan Janzen](https://github.com/jordandrako) | [People](cards/people.md): a round picture with where the person is and their phone's battery. |

## Data and pictures

| Source | Used for |
| --- | --- |
| [RainViewer](https://www.rainviewer.com/) | Rain radar in the [Radar](cards/radar.md) card. |
| [EUMETSAT](https://www.eumetsat.int/) | Satellite clouds in the Radar card. |
| [Esri](https://www.esri.com/), [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors | Maps under the radar and the aerial picture of the [Room map](cards/room-map.md). |
| [Material Design Icons](https://pictogrammers.com/library/mdi/) by Pictogrammers | Icons, as in Home Assistant. |
| [Unsplash](https://unsplash.com/) and its photographers | The demo home’s room photos. |
| Generated with AI ([ElevenLabs](https://elevenlabs.io/)) | The demo home’s camera views and recordings, and the photos of the house demo and of the [houses with live weather](live-weather.md); the people in them do not exist. |
| [Unsplash](https://unsplash.com/) photographers ([January](https://unsplash.com/photos/HuEkQxWdoVA), [February](https://unsplash.com/photos/NZP1fIhUOpo), [March](https://unsplash.com/photos/HnfksKbdneM), [April](https://unsplash.com/photos/wz5asnjrCDI), [May](https://unsplash.com/photos/zUytXs3fusw), [June](https://unsplash.com/photos/H_KizCd6Zqs), [July](https://unsplash.com/photos/Moa1Z6gB0f4), [August](https://unsplash.com/photos/3dvpwt8QHbQ), [September](https://unsplash.com/photos/qT515JdZNy8), [October](https://unsplash.com/photos/RwHv7LgeC7s), [November](https://unsplash.com/photos/OoRW4V9Zlw4), [December](https://unsplash.com/photos/lIUXu6qR9hM)) | The photo of each month in the [Full calendar](cards/calendar-view.md). |
| [SF Pro Rounded](https://developer.apple.com/fonts/) by Apple (`font-sf-pro-rounded.woff2`), used with permission | The liquid-glass set point of the [Thermostat](cards/thermostat.md) dial and the glass clock of the [Screensaver](cards/screensaver.md). |
| [Roboto Condensed](https://fonts.google.com/specimen/Roboto+Condensed) by Google (`font-roboto-condensed.woff2`), Apache License 2.0 | The flip clock of the [Screensaver](cards/screensaver.md). |
| *Birds* (`sound-birds.mp3`), free to use and share | The calm default melody of the [Alarms](cards/alarms.md) card. |

And [Home Assistant](https://www.home-assistant.io/) itself, which all of this runs on.
