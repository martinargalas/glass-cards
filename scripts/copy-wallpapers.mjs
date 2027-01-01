// Copies the wallpapers that ship with the cards into dist/ as wallpaper-<name>.jpg – a
// dashboard picks one with `wallpaper: glass:<name>` (core/liquid-gl wallpaperUrl). Flat beside
// the bundle, as HACS downloads only the files right in dist/, no subfolders.
import { copyFileSync, readdirSync, rmSync } from "node:fs";
import { WEATHER_PICTURES } from "./weather-pictures.mjs";

const SHIPPED = [
  "hills-day", "hills-night-blue-soft", "hills-night-amber", "green-hills-day",
  "dunes-day", "dunes-night", "sea-day",
  "steel-waves-day", "steel-waves-night", "grey-waves-day", "grey-waves-night",
  "pastel-waves-day", "pastel-waves-night",
  "room-brown-day", "room-brown-night",
  "house-day", "house-night", "house-phone-day", "house-phone-night", "house-classic-day", "house-classic-night",
];
// the live weather's pictures come from GitHub or Home Assistant (src/core/weather-pictures.ts): not in the installation
const { modern, classic, cameras } = WEATHER_PICTURES;
const away = new Set([...modern.files, ...classic.files, ...cameras.files]);
const from = new URL("../wallpapers/", import.meta.url);
const to = new URL("../dist/", import.meta.url);
// the folders of older builds
for (const old of ["wallpapers", "demo"]) rmSync(new URL(old, to), { recursive: true, force: true });
for (const name of SHIPPED) copyFileSync(new URL(`${name}.jpg`, from), new URL(`wallpaper-${name}.jpg`, to));
console.log(`wallpapers: ${SHIPPED.length} → dist/wallpaper-*.jpg`);

// the demo home's photos (glass:demo/<file> → demo-<file>)
const demoFrom = new URL("../demo-assets/", import.meta.url);
for (const f of cameras.files) rmSync(new URL(`demo-${f}`, to), { force: true });
const files = readdirSync(demoFrom).filter((f) => !away.has(f) && !f.startsWith("."));
for (const f of files) copyFileSync(new URL(f, demoFrom), new URL(`demo-${f}`, to));
console.log(`demo photos: ${files.length} → dist/demo-*`);

// the small pictures of the houses in the editor (glass:house/<house>-preview.webp → house-…)
const houseFrom = new URL("../houses/", import.meta.url);
const houses = readdirSync(houseFrom).filter((f) => f.endsWith(".webp") && !away.has(f));
for (const f of [...modern.files, ...classic.files]) rmSync(new URL(`house-${f}`, to), { force: true });
for (const f of houses) copyFileSync(new URL(f, houseFrom), new URL(`house-${f}`, to));
console.log(`house previews: ${houses.length} → dist/house-*`);

// the Calendar view's photo of each month (calendar-photos/01.webp → calendar-01.webp: glass:calendar/01.webp)
const calFrom = new URL("../calendar-photos/", import.meta.url);
const cals = readdirSync(calFrom).filter((f) => f.endsWith(".webp"));
for (const f of cals) copyFileSync(new URL(f, calFrom), new URL(`calendar-${f}`, to));
console.log(`calendar photos: ${cals.length} → dist/calendar-*`);

// the alarm's sounds (sounds/<name>.mp3 → sound-<name>.mp3): the Glass alarm's default melody
const soundsFrom = new URL("../sounds/", import.meta.url);
const sounds = readdirSync(soundsFrom).filter((f) => f.endsWith(".mp3"));
for (const f of sounds) copyFileSync(new URL(f, soundsFrom), new URL(`sound-${f}`, to));
console.log(`sounds: ${sounds.length} → dist/sound-*`);
