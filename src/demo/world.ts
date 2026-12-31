import type { HassEntity } from "../core/types";
import { HISTORY, HOME } from "./home.generated";

/**
 * The demo home: Alex and Sam, six rooms, a heat pump, solar panels with a battery, a
 * washing machine, a robot vacuum and a lawn mower. Every name is made up – the same
 * home runs the web site's live demo and the demo dashboard inside Home Assistant
 * (examples/demo.yaml), so what the docs show is what you get.
 */

/** A state, or a state with its attributes. */
export type DemoState = string | [string, Record<string, any>];

const iso = (minutesFromNow: number) => new Date(Date.now() + minutesFromNow * 60000).toISOString();

/**
 * The alerts list's messages (sensor.glass_notifications, as packages/glass_notifications.yaml
 * keeps them): a stuck vacuum (important – counted on the dock), today's and the past days'.
 * Info ones have left the bar's pill already (`expires`), the list keeps them a week (`until`).
 */
function demoNotes() {
  const now = Date.now() / 1000;
  const ago = (min: number) => now - min * 60;
  // a day back at a time of day (never in the future: today's hour not reached yet → a day earlier)
  const at = (days: number, h: number, m: number) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(h, m, 0, 0);
    return Math.min(d.getTime() / 1000, ago(90 + days));
  };
  const week = now + 7 * 86400;
  const info = (t: number) => ({ time: t, expires: t + 900, until: week });
  return [
    { id: "vacuum_stuck", level: "alert", category: "devices", important: true, icon: "mdi:robot-vacuum-alert", title: "The vacuum is stuck", message: "Error: robot trapped. Current room: living room.", link: "#cleaning", time: ago(6), expires: 0, until: week },
    { id: "dishwasher", level: "info", category: "devices", icon: "mdi:dishwasher", title: "Dishwasher is 62 % through", message: "Eco 50° cycle, about 38 minutes left.", ...info(ago(12)) },
    { id: "parcel", level: "info", category: "security", icon: "mdi:package-variant-closed", title: "Package detected at the front door", message: "Front door camera.", link: "#security", ...info(ago(48)) },
    { id: "evening_peak", level: "info", category: "energy", icon: "mdi:lightning-bolt-outline", title: "Evening peak has started", message: "Power costs more until 21:00. The air conditioner is the biggest draw.", link: "#energy-overview", ...info(ago(140)) },
    { id: "sam_home", level: "info", category: "security", icon: "mdi:door-open", title: "Sam arrived home", message: "Front door unlocked with a code at 16:45.", ...info(at(1, 16, 45)) },
    { id: "filter", level: "warning", category: "devices", icon: "mdi:air-filter", title: "Purifier filter at 14 %", message: "Living room purifier – order a new filter soon.", time: at(1, 15, 10), expires: 0, until: week },
    { id: "solar_morning", level: "info", category: "energy", icon: "mdi:solar-power-variant-outline", title: "Solar covered 71 % of the morning", message: "11.4 kWh made between 7:00 and 13:00.", ...info(at(1, 9, 20)) },
    { id: "garage", level: "info", category: "security", icon: "mdi:garage-alert-variant", title: "Garage left open for 40 minutes", message: "Closed from the app by Alex at 19:02.", ...info(at(2, 18, 20)) },
    { id: "ac_update", level: "info", category: "devices", icon: "mdi:update", title: "Air conditioner updated to 4.2", message: "From 4.1.3, installed automatically.", ...info(at(2, 12, 20)) },
  ];
}

/** A person's picture: initials on a soft gradient, no photo of anyone real. */
function avatar(initials: string, from: string, to: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><text x="48" y="60" font-family="system-ui,sans-serif" font-size="38" font-weight="600" fill="white" text-anchor="middle">${initials}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/**
 * What's going on in the demo home right now – a lively evening rather than the quiet
 * moment the snapshot happened to catch (examples/demo.yaml shows these first).
 */
// day (7–19, as the demo's sun) or night: the light outside and the blinds follow it
const hourNow = new Date().getHours();
const daytime = hourNow >= 7 && hourNow < 19;
// the light outside: rising to a sunny afternoon's 60 klx
const lux = daytime ? Math.round(60000 * Math.sin(((hourNow + 0.5 - 7) / 12) * Math.PI)) : 0;
const blindAt = (name: string, position: number, tilt: number): DemoState => [
  position > 0 ? "open" : "closed",
  { friendly_name: name, current_position: position, current_tilt_position: tilt, device_class: "blind", supported_features: 255 },
];

/** A Home Connect dishwasher's programs and how long each runs (min). */
const HC_PROGRAMS: [string, number][] = [
  ["eco_50", 225],
  ["auto_2", 140],
  ["intensiv_70", 155],
  ["quick_45", 29],
  ["glas_40", 110],
  ["night_wash", 225],
  ["pre_rinse", 15],
];
const HC_OPT = (k: string) => `dishcare_dishwasher_program_${k}`;
const HC_DISHWASHER: Record<string, DemoState> = {
  "sensor.dishwasher_operation_state": ["run", { friendly_name: "Dishwasher Operation state", device_class: "enum", icon: "mdi:dishwasher", options: ["inactive", "ready", "delayedstart", "run", "pause", "actionrequired", "finished", "error", "aborting"] }],
  "sensor.dishwasher_program_progress": ["62", { friendly_name: "Dishwasher Program progress", unit_of_measurement: "%" }],
  "sensor.dishwasher_program_finish_time": [iso(84), { friendly_name: "Dishwasher Program finish time", device_class: "timestamp" }],
  "sensor.dishwasher_door": ["closed", { friendly_name: "Dishwasher Door", device_class: "enum", options: ["closed", "locked", "open"] }],
  "select.dishwasher_selected_program": [HC_OPT("eco_50"), { friendly_name: "Dishwasher Selected program", options: HC_PROGRAMS.map(([k]) => HC_OPT(k)) }],
  "select.dishwasher_active_program": [HC_OPT("eco_50"), { friendly_name: "Dishwasher Active program", options: HC_PROGRAMS.map(([k]) => HC_OPT(k)) }],
  "switch.dishwasher_power": ["on", { friendly_name: "Dishwasher Power" }],
  "button.dishwasher_stop_program": ["unknown", { friendly_name: "Dishwasher Stop program" }],
  "button.dishwasher_pause_program": ["unknown", { friendly_name: "Dishwasher Pause program" }],
  "button.dishwasher_resume_program": ["unknown", { friendly_name: "Dishwasher Resume program" }],
  "binary_sensor.dishwasher_remote_start": ["on", { friendly_name: "Dishwasher Remote start" }],
  "switch.dishwasher_vario_speed": ["off", { friendly_name: "Dishwasher Speed+" }],
  "switch.dishwasher_extra_dry": ["on", { friendly_name: "Dishwasher Extra dry" }],
  "switch.dishwasher_half_load": ["off", { friendly_name: "Dishwasher Half load" }],
  "switch.dishwasher_hygiene": ["off", { friendly_name: "Dishwasher Hygiene" }],
};

/** A Home Connect coffee machine's drinks (Siemens EQ / Bosch VeroCafe) and how long each takes (s). */
const HC_DRINKS: [string, number][] = [
  ["beverage_ristretto", 22],
  ["beverage_espresso", 26],
  ["beverage_espresso_doppio", 34],
  ["beverage_coffee", 40],
  ["beverage_cappuccino", 48],
  ["beverage_latte_macchiato", 55],
  ["beverage_caffe_latte", 50],
  ["coffee_world_americano", 45],
  ["coffee_world_flat_white", 48],
  ["beverage_hot_water", 20],
];
const HC_DRINK = (k: string) => `consumer_products_coffee_maker_program_${k}`;
const HC_ENUM = (t: string, v: string) => `consumer_products_coffee_maker_enum_type_${t}_${v}`;
const HC_COFFEE: Record<string, DemoState> = {
  "sensor.coffee_maker_operation_state": ["ready", { friendly_name: "Coffee maker Operation state", device_class: "enum", icon: "mdi:coffee-maker", options: ["inactive", "ready", "run", "actionrequired", "finished", "error", "aborting"] }],
  "sensor.coffee_maker_program_progress": ["unknown", { friendly_name: "Coffee maker Program progress", unit_of_measurement: "%" }],
  "select.coffee_maker_selected_program": [HC_DRINK("beverage_cappuccino"), { friendly_name: "Coffee maker Selected program", options: HC_DRINKS.map(([k]) => HC_DRINK(k)) }],
  "select.coffee_maker_active_program": ["unknown", { friendly_name: "Coffee maker Active program", options: HC_DRINKS.map(([k]) => HC_DRINK(k)) }],
  "switch.coffee_maker_power": ["on", { friendly_name: "Coffee maker Power" }],
  "button.coffee_maker_stop_program": ["unknown", { friendly_name: "Coffee maker Stop program" }],
  "binary_sensor.coffee_maker_remote_start": ["on", { friendly_name: "Coffee maker Remote start" }],
  "select.coffee_maker_bean_amount": [HC_ENUM("bean_amount", "strong"), { friendly_name: "Coffee maker Bean amount", options: ["mild", "normal", "strong", "very_strong", "extra_strong"].map((v) => HC_ENUM("bean_amount", v)) }],
  "select.coffee_maker_coffee_temperature": [HC_ENUM("coffee_temperature", "92_c"), { friendly_name: "Coffee maker Coffee temperature", options: ["90_c", "92_c", "94_c", "96_c"].map((v) => HC_ENUM("coffee_temperature", v)) }],
  "number.coffee_maker_fill_quantity": ["180", { friendly_name: "Coffee maker Fill quantity", unit_of_measurement: "ml", min: 60, max: 400, step: 20, mode: "box" }],
  "sensor.coffee_maker_water_tank_empty": ["off", { friendly_name: "Coffee maker Water tank empty", device_class: "enum", options: ["confirmed", "off", "present"] }],
  "sensor.coffee_maker_drip_tray_full": ["off", { friendly_name: "Coffee maker Drip tray full", device_class: "enum", options: ["confirmed", "off", "present"] }],
  "sensor.coffee_maker_bean_container_empty": ["off", { friendly_name: "Coffee maker Bean container empty", device_class: "enum", options: ["confirmed", "off", "present"] }],
  "sensor.coffee_maker_descaling_in_20_cups": ["present", { friendly_name: "Coffee maker Descaling in 20 cups", device_class: "enum", options: ["confirmed", "off", "present"] }],
  "sensor.coffee_maker_coffee_counter": ["1284", { friendly_name: "Coffee maker Coffees", state_class: "total_increasing" }],
  "sensor.coffee_maker_espresso_counter": ["736", { friendly_name: "Coffee maker Espressos", state_class: "total_increasing" }],
  "sensor.coffee_maker_coffee_and_milk_counter": ["412", { friendly_name: "Coffee maker Coffee & milk", state_class: "total_increasing" }],
};

/** A La Marzocco Linea Mini (the lever machine on the counter), as the integration names it: warm and ready. */
const LM_ESPRESSO: Record<string, DemoState> = {
  "switch.linea_mini": ["on", { friendly_name: "Linea Mini", icon: "mdi:coffee-maker" }],
  "switch.linea_mini_steam_boiler": ["on", { friendly_name: "Linea Mini Steam boiler" }],
  "number.linea_mini_coffee_target_temperature": ["93.5", { friendly_name: "Linea Mini Coffee target temperature", unit_of_measurement: "°C", min: 85, max: 104, step: 0.1 }],
  "select.linea_mini_steam_level": ["2", { friendly_name: "Linea Mini Steam level", options: ["1", "2", "3"] }],
  "select.linea_mini_prebrew_infusion_mode": ["prebrew", { friendly_name: "Linea Mini Prebrew/-infusion mode", options: ["disabled", "prebrew", "preinfusion"] }],
  "binary_sensor.linea_mini_water_tank_empty": ["off", { friendly_name: "Linea Mini Water tank empty", device_class: "problem" }],
  "binary_sensor.linea_mini_brewing_active": ["off", { friendly_name: "Linea Mini Brewing active", device_class: "running" }],
  "binary_sensor.linea_mini_backflush_active": ["off", { friendly_name: "Linea Mini Backflush active", device_class: "running" }],
  "sensor.linea_mini_shot_timer": ["27", { friendly_name: "Linea Mini Shot timer", unit_of_measurement: "s", device_class: "duration" }],
  "sensor.linea_mini_coffee_boiler_ready_time": ["unknown", { friendly_name: "Linea Mini Coffee boiler ready time", device_class: "timestamp" }],
  "sensor.linea_mini_steam_boiler_ready_time": ["unknown", { friendly_name: "Linea Mini Steam boiler ready time", device_class: "timestamp" }],
  "sensor.linea_mini_last_cleaning_time": [iso(-3 * 24 * 60), { friendly_name: "Linea Mini Last cleaning time", device_class: "timestamp" }],
  "sensor.linea_mini_total_coffees_made": ["2318", { friendly_name: "Linea Mini Total coffees made", state_class: "total_increasing" }],
  "sensor.linea_mini_total_flushes_made": ["164", { friendly_name: "Linea Mini Total flushes made", state_class: "total_increasing" }],
  "button.linea_mini_start_backflush": ["unknown", { friendly_name: "Linea Mini Start backflush" }],
};

const LIVE: Record<string, DemoState> = {
  "person.alex": ["home", { friendly_name: "Alex", user_id: "demo-alex", entity_picture: avatar("A", "#7aa7ff", "#5161d6") }],
  "person.sam": ["Work", { friendly_name: "Sam", user_id: "demo-sam", entity_picture: avatar("S", "#ffb37a", "#e0617d") }],
  "zone.work": ["0", { friendly_name: "Work", icon: "mdi:briefcase" }],
  "sensor.alex_phone_battery": ["82", { unit_of_measurement: "%", device_class: "battery" }],
  "sensor.alex_phone_battery_state": "charging",
  "sensor.sam_phone_battery": ["46", { unit_of_measurement: "%", device_class: "battery" }],
  "sensor.sam_phone_battery_state": "discharging",
  "media_player.apple_tv_4k": ["playing", { friendly_name: "Living room TV", media_title: "A nature documentary", app_name: "TV" }],
  "media_player.office": ["playing", { friendly_name: "Kitchen speaker", media_title: "Morning jazz", media_artist: "Radio" }],
  "sensor.washer_machine_state": ["run", { friendly_name: "Washer" }],
  "sensor.washer_job_state": ["rinse", { friendly_name: "Washer job" }],
  "sensor.washer_remaining_time": ["0:42", { friendly_name: "Washer time left" }],
  "sensor.washer_completion_time": [iso(42), { device_class: "timestamp", friendly_name: "Washer done at" }],
  "binary_sensor.washer_power": ["on", { friendly_name: "Washer power" }],
  "binary_sensor.heat_pump_compressor": ["on", { friendly_name: "Compressor" }],
  "sensor.glass_notifications": ["1", { friendly_name: "Notifications", notes: demoNotes() }],
  // the sun in the shading azimuth by day: the office and the kids' room shaded, the balcony open
  "sensor.sun_sensor_luminance": [String(lux), { friendly_name: "Sun sensor luminance", unit_of_measurement: "lx", device_class: "illuminance", state_class: "measurement" }],
  "sensor.blinds_shading_level": [daytime ? "mid" : "open", { friendly_name: "Blinds shading level" }],
  "sensor.blinds_target_tilt": [daytime ? "45" : "100", { friendly_name: "Blinds target tilt", unit_of_measurement: "%" }],
  "cover.office": blindAt("Office", 0, daytime ? 45 : 0),
  "cover.kids_room": blindAt("Kids room", 0, daytime ? 45 : 0),
  "cover.balcony": blindAt("Balcony", 100, 100),
  // a gate that only opens and closes (no position), and can be stopped
  "cover.gate": ["closed", { friendly_name: "Gate", device_class: "gate", supported_features: 1 | 2 | 8 }],
  // the devices pop-up's locks and sockets: a front door lock (with its battery), a garage door, sockets measuring their power
  "lock.front_door": ["locked", { friendly_name: "Front door", supported_features: 1 }],
  "sensor.front_door_battery": ["86", { friendly_name: "Front door battery", unit_of_measurement: "%", device_class: "battery" }],
  "lock.back_door": ["unlocked", { friendly_name: "Back door", supported_features: 0 }],
  "cover.garage_door": ["closed", { friendly_name: "Garage door", device_class: "garage", supported_features: 1 | 2 | 8 }],
  // the garage: the car on its charger
  "switch.car_charger": ["on", { friendly_name: "Car charger", device_class: "outlet", icon: "mdi:ev-station" }],
  "sensor.car_battery": ["78", { friendly_name: "Car battery", unit_of_measurement: "%", device_class: "battery", state_class: "measurement" }],
  "sensor.car_range": ["312", { friendly_name: "Car range", unit_of_measurement: "km", device_class: "distance", state_class: "measurement" }],
  "sensor.car_charger_power": ["1100", { friendly_name: "Car charger power", unit_of_measurement: "W", device_class: "power", state_class: "measurement" }],
  "light.garage": ["on", { friendly_name: "Garage", brightness: 220, color_mode: "brightness", supported_color_modes: ["brightness"] }],
  "light.garage_workbench": ["off", { friendly_name: "Workbench", color_mode: null, supported_color_modes: ["brightness"] }],
  "sensor.garage_temperature": ["16.2", { friendly_name: "Garage temperature", unit_of_measurement: "°C", device_class: "temperature", state_class: "measurement" }],
  "switch.garage_freezer": ["on", { friendly_name: "Garage freezer", device_class: "outlet" }],
  "binary_sensor.garage_motion": ["off", { friendly_name: "Garage motion", device_class: "motion" }],
  // the kids' room: its lamps are off (its photo is grey), a humidifier running
  "light.kids_ceiling": ["off", { friendly_name: "Kids' ceiling", color_mode: null, min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500, supported_color_modes: ["color_temp"] }],
  "light.kids_lamp": ["on", { friendly_name: "Moon lamp", brightness: 115, color_mode: "brightness", supported_color_modes: ["brightness"] }],
  "sensor.kids_humidity": ["48", { friendly_name: "Kids' room humidity", unit_of_measurement: "%", device_class: "humidity", state_class: "measurement" }],
  "switch.kids_humidifier": ["on", { friendly_name: "Humidifier", icon: "mdi:air-humidifier" }],
  // the bathroom: the mirror lit, the fan after a shower
  "light.bathroom_ceiling": ["off", { friendly_name: "Bathroom ceiling", color_mode: null, supported_color_modes: ["brightness"] }],
  "light.bathroom_mirror": ["on", { friendly_name: "Mirror", brightness: 180, color_mode: "color_temp", color_temp_kelvin: 3000, min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500, supported_color_modes: ["color_temp"] }],
  "sensor.bathroom_humidity": ["61", { friendly_name: "Bathroom humidity", unit_of_measurement: "%", device_class: "humidity", state_class: "measurement" }],
  "fan.bathroom_fan": ["on", { friendly_name: "Bathroom fan", percentage: 40, percentage_step: 20, supported_features: 1 }],
  "switch.towel_rail": ["on", { friendly_name: "Towel rail", icon: "mdi:radiator" }],
  "binary_sensor.bathroom_window": ["off", { friendly_name: "Bathroom window", device_class: "window" }],
  "binary_sensor.bathroom_leak": ["off", { friendly_name: "Water leak", device_class: "moisture" }],
  // the entrance and the garden
  "light.porch": ["on", { friendly_name: "Porch", brightness: 140, color_mode: "color_temp", color_temp_kelvin: 2700, min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500, supported_color_modes: ["color_temp"] }],
  "binary_sensor.front_door": ["off", { friendly_name: "Front door", device_class: "door" }],
  "binary_sensor.doorbell": ["off", { friendly_name: "Doorbell" }],
  "calendar.house": ["off", { friendly_name: "House", supported_features: 7 }],
  "light.garden_path": ["off", { friendly_name: "Path lights", color_mode: null, supported_color_modes: ["brightness"] }],
  "sensor.soil_moisture": ["34", { friendly_name: "Soil moisture", unit_of_measurement: "%", device_class: "moisture", state_class: "measurement" }],
  "switch.irrigation": ["off", { friendly_name: "Irrigation", icon: "mdi:sprinkler-variant" }],
  "switch.christmas_tree": ["on", { friendly_name: "Christmas tree", device_class: "outlet" }],
  "sensor.christmas_tree_power": ["18.4", { friendly_name: "Christmas tree power", unit_of_measurement: "W", device_class: "power", state_class: "measurement" }],
  "switch.coffee_grinder": ["off", { friendly_name: "Coffee grinder", device_class: "outlet" }],
  "sensor.coffee_grinder_power": ["0", { friendly_name: "Coffee grinder power", unit_of_measurement: "W", device_class: "power", state_class: "measurement" }],
  "switch.balcony_heater": ["off", { friendly_name: "Balcony heater", device_class: "outlet" }],
  // the weather now: what the forecast (demoForecast) starts with, by day or night
  "weather.home": [new Date().getHours() >= 7 && new Date().getHours() < 19 ? "partlycloudy" : "clear-night", { friendly_name: "Home", temperature: 14.6, temperature_unit: "°C", humidity: 64, pressure: 1016, pressure_unit: "hPa", wind_speed: 14, wind_speed_unit: "km/h", wind_bearing: 240, apparent_temperature: 13.2, cloud_coverage: 45, supported_features: 3 }],
  "sensor.heat_pump_outside_temperature": ["14.8", { unit_of_measurement: "°C", device_class: "temperature", state_class: "measurement", friendly_name: "Outside" }],
  // an air conditioner (the dial thermostat's modes: cooling, heating, the fan alone)
  // the device tiles' demo: an air purifier, a dishwasher mid-cycle, the living room's TV
  "fan.air_purifier": ["on", { friendly_name: "Air purifier", percentage: 60, percentage_step: 10, preset_modes: ["auto", "sleep"], supported_features: 1 }],
  "sensor.air_purifier_airflow": ["180", { friendly_name: "Air purifier airflow", unit_of_measurement: "m³/h", icon: "mdi:weather-windy", state_class: "measurement" }],
  "switch.dishwasher": ["on", { friendly_name: "Dishwasher", icon: "mdi:dishwasher" }],
  "sensor.dishwasher_progress": ["62", { friendly_name: "Dishwasher progress", unit_of_measurement: "%" }],
  "input_boolean.dishwasher_paused": ["off", { friendly_name: "Dishwasher paused" }],
  "sensor.dishwasher_remaining": ["38", { friendly_name: "Dishwasher time left", unit_of_measurement: "min", device_class: "duration" }],
  // a Home Connect dishwasher (Bosch / Siemens) as the integration names it: the tile's home_connect, its program panel
  ...HC_DISHWASHER,
  // a Home Connect coffee machine: drinks, strength, temperature, size, what wants a hand, how many it made
  ...HC_COFFEE,
  // a La Marzocco Linea Mini: heats when switched on, pulls a shot from its panel's demo
  ...LM_ESPRESSO,
  // the kitchen: an oven preheating, the fridge (its door, its and its freezer's temperature), the coffee maker
  "sensor.vacuum_battery": ["100", { unit_of_measurement: "%", device_class: "battery", friendly_name: "Vacuum battery" }],
  "switch.oven": ["on", { friendly_name: "Oven", icon: "mdi:stove" }],
  "sensor.oven_progress": ["35", { friendly_name: "Oven progress", unit_of_measurement: "%" }],
  "input_boolean.oven_paused": ["off", { friendly_name: "Oven paused" }],
  "sensor.oven_remaining": ["26", { friendly_name: "Oven time left", unit_of_measurement: "min", device_class: "duration" }],
  "binary_sensor.fridge_door": ["off", { friendly_name: "Fridge door", device_class: "door" }],
  "sensor.fridge_temperature": ["4", { friendly_name: "Fridge", unit_of_measurement: "°C", device_class: "temperature" }],
  "sensor.freezer_temperature": ["-18", { friendly_name: "Freezer", unit_of_measurement: "°C", device_class: "temperature" }],
  // the living room's lamps: a floor lamp by the armchair, a pair of lamps by the sofa
  // the scenes the lights show: run last in their rooms
  "scene.living_room_relax": iso(-180),
  "scene.hallway_relax": iso(-120),
  "light.floor_lamp": ["on", { friendly_name: "Floor lamp", brightness: 170, color_mode: "color_temp", color_temp_kelvin: 2700, min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500, supported_color_modes: ["color_temp"] }],
  "light.sofa_lamps": ["off", { friendly_name: "Sofa lamps", color_mode: null, supported_color_modes: ["brightness"] }],
  "media_player.living_room_tv": ["on", { friendly_name: "Living room TV", volume_level: 0.18, source: "Netflix", supported_features: 21437 }],
  // the bedroom: a smart display on the nightstand (its alarms; a speaker in media.ts), a TV on the wall, the bedside lamps (one group),
  // a reading lamp, a ceiling fan, a night light and a purifier
  // the first alarm rings in the bedroom (its speaker): named as when, not as the kids' room
  "input_text.glass_alarm_1_name": ["Weekdays", { friendly_name: "Weekdays name", max: 255, min: 0, mode: "text" }],
  "media_player.bedroom_tv": ["on", { friendly_name: "Bedroom TV", volume_level: 0.12, source: "YouTube", supported_features: 21437 }],
  "light.bedside_lamps": ["on", { friendly_name: "Bedside lamps", brightness: 89, color_mode: "color_temp", color_temp_kelvin: 2700, min_color_temp_kelvin: 2000, max_color_temp_kelvin: 6500, supported_color_modes: ["color_temp"] }],
  "light.reading_lamp": ["on", { friendly_name: "Reading lamp", brightness: 160, color_mode: "brightness", supported_color_modes: ["brightness"] }],
  "light.night_light": ["off", { friendly_name: "Night light", color_mode: null, supported_color_modes: ["brightness"] }],
  "light.dining": ["on", { friendly_name: "Dining light", brightness: 150, color_mode: "color_temp", color_temp_kelvin: 2900, min_color_temp_kelvin: 2000, max_color_temp_kelvin: 6500, supported_color_modes: ["color_temp"] }],
  "fan.ceiling_fan": ["off", { friendly_name: "Ceiling fan", percentage: 0, percentage_step: 25, supported_features: 1 }],
  "fan.bedroom_purifier": ["on", { friendly_name: "Bedroom purifier", percentage: 30, percentage_step: 10, preset_modes: ["auto", "sleep"], preset_mode: "sleep", supported_features: 1 | 8 }],
  "sensor.bedroom_purifier_airflow": ["90", { friendly_name: "Bedroom purifier airflow", unit_of_measurement: "m³/h", icon: "mdi:weather-windy" }],
  // the office (Pracovna): a radiator, three lights, the air, a Mac mini server, a gaming PC and a desk
  "climate.office_radiator": [
    "heat",
    {
      friendly_name: "Office",
      hvac_modes: ["off", "heat"],
      hvac_action: "heating",
      current_temperature: 22.4,
      temperature: 22.5,
      min_temp: 5,
      max_temp: 30,
      target_temp_step: 0.5,
      supported_features: 1 | 128 | 256,
    },
  ],
  "light.office_ceiling": ["off", { friendly_name: "Ceiling", color_mode: null, min_color_temp_kelvin: 2700, max_color_temp_kelvin: 6500, supported_color_modes: ["color_temp"] }],
  "light.desk_lamp": ["on", { friendly_name: "Desk lamp", brightness: 210, color_mode: "color_temp", color_temp_kelvin: 4300, min_color_temp_kelvin: 2700, max_color_temp_kelvin: 6500, supported_color_modes: ["color_temp"] }],
  "light.office_led": ["on", { friendly_name: "LED strip", brightness: 120, color_mode: "hs", hs_color: [232, 62], supported_color_modes: ["hs", "color_temp"], min_color_temp_kelvin: 2700, max_color_temp_kelvin: 6500 }],
  "sensor.office_co2": ["1080", { friendly_name: "Office CO₂", unit_of_measurement: "ppm", device_class: "carbon_dioxide", state_class: "measurement" }],
  "sensor.office_humidity": ["46", { friendly_name: "Office humidity", unit_of_measurement: "%", device_class: "humidity", state_class: "measurement" }],
  "sensor.office_voc": ["180", { friendly_name: "Office VOC", unit_of_measurement: "ppb", device_class: "volatile_organic_compounds_parts", state_class: "measurement" }],
  "sensor.living_room_pm2_5": ["9", { friendly_name: "Living room PM2.5", unit_of_measurement: "µg/m³", device_class: "pm25", state_class: "measurement" }],
  "sensor.bedroom_pm2_5": ["21", { friendly_name: "Bedroom PM2.5", unit_of_measurement: "µg/m³", device_class: "pm25", state_class: "measurement" }],
  "binary_sensor.mac_mini": ["on", { friendly_name: "Mac mini", device_class: "connectivity" }],
  "binary_sensor.mac_mini_problem": ["off", { friendly_name: "Mac mini problem", device_class: "problem" }],
  "sensor.mac_mini_health": ["ok", { friendly_name: "Mac mini health", icon: "mdi:heart-pulse" }],
  "sensor.mac_mini_memory": ["61", { friendly_name: "Mac mini memory", unit_of_measurement: "%", icon: "mdi:memory", state_class: "measurement" }],
  "sensor.mac_mini_disk": ["48", { friendly_name: "Mac mini disk", unit_of_measurement: "%", icon: "mdi:harddisk", state_class: "measurement" }],
  "sensor.mac_mini_temperature": ["46", { friendly_name: "Mac mini temperature", unit_of_measurement: "°C", device_class: "temperature", state_class: "measurement" }],
  "sensor.mac_mini_uptime": ["12", { friendly_name: "Mac mini uptime", unit_of_measurement: "d", icon: "mdi:clock-outline" }],
  "sensor.gaming_pc_energy_today": ["1.8", { friendly_name: "PC energy today", unit_of_measurement: "kWh", device_class: "energy", state_class: "total_increasing" }],
  "sensor.gaming_pc_last_on": ["Yesterday 23:40", { friendly_name: "PC last on", icon: "mdi:history" }],
  "sensor.mac_mini_download": ["12.4", { friendly_name: "Mac mini download", unit_of_measurement: "MB/s", device_class: "data_rate", state_class: "measurement" }],
  "sensor.mac_mini_upload": ["3.1", { friendly_name: "Mac mini upload", unit_of_measurement: "MB/s", device_class: "data_rate", state_class: "measurement" }],
  "sensor.gaming_pc_download": ["3.2", { friendly_name: "PC download", unit_of_measurement: "MB/s", device_class: "data_rate", state_class: "measurement" }],
  "sensor.gaming_pc_upload": ["0.6", { friendly_name: "PC upload", unit_of_measurement: "MB/s", device_class: "data_rate", state_class: "measurement" }],
  "sensor.mac_mini_cpu": ["12", { friendly_name: "Mac mini CPU", unit_of_measurement: "%", icon: "mdi:cpu-64-bit", state_class: "measurement" }],
  "sensor.gaming_pc_power": ["128", { friendly_name: "PC power", unit_of_measurement: "W", device_class: "power", state_class: "measurement" }],
  "switch.gaming_pc": ["on", { friendly_name: "Gaming PC", icon: "mdi:desktop-tower" }],
  "binary_sensor.gaming_pc": ["on", { friendly_name: "Gaming PC online", device_class: "connectivity" }],
  "number.desk_height": ["72", { friendly_name: "Desk height", min: 62, max: 127, step: 1, mode: "slider", unit_of_measurement: "cm", icon: "mdi:desk" }],
  "climate.living_room_ac": [
    "cool",
    {
      friendly_name: "Air conditioner",
      hvac_modes: ["off", "cool", "heat", "fan_only", "auto"],
      hvac_action: "cooling",
      current_temperature: 23.5,
      current_humidity: 48,
      temperature: 21,
      min_temp: 16,
      max_temp: 30,
      target_temp_step: 0.5,
      // a Tuya-like split unit: its fan's speeds, its louvres
      fan_modes: ["low", "mid", "high", "auto"],
      fan_mode: "auto",
      swing_modes: ["off", "vertical"],
      swing_mode: "vertical",
      supported_features: 1 | 8 | 32 | 128 | 256,
    },
  ],
  "switch.living_room_ac_sleep": ["off", { friendly_name: "Air conditioner sleep", icon: "mdi:sleep" }],
  "switch.living_room_ac_turbo": ["off", { friendly_name: "Air conditioner turbo", icon: "mdi:rocket-launch-outline" }],
  "switch.living_room_ac_display": ["on", { friendly_name: "Air conditioner display", icon: "mdi:led-on" }],
  "sensor.living_room_ac_power": ["640", { friendly_name: "Air conditioner power", unit_of_measurement: "W", device_class: "power", state_class: "measurement" }],
};

/**
 * The rooms layout's energy: an inverter (power now, lifetime meters), the grid, a battery and
 * each room's meter. Lifetime meters count up thousands of kWh – DAILY says what a day adds, so a
 * period's value ("used this week") is a real-looking number.
 */
const kw = (name: string, v: string, unit = "W") => [v, { friendly_name: name, unit_of_measurement: unit, device_class: unit === "W" ? "power" : "energy", state_class: unit === "W" ? "measurement" : "total_increasing" }] as DemoState;
const ROOMS_ENERGY: Record<string, DemoState> = {
  "sensor.inverter_pv_power": kw("Solar power", "3200"),
  "sensor.inverter_house_consumption": kw("House consumption", "1450"),
  "sensor.inverter_load_l1": kw("Phase 1", "520"),
  "sensor.inverter_load_l2": kw("Phase 2", "410"),
  "sensor.inverter_load_l3": kw("Phase 3", "520"),
  "sensor.home_grid_power": kw("Grid power", "950"),
  "sensor.home_grid_import_power": kw("Grid import", "0"),
  "sensor.home_grid_export_power": kw("Grid export", "950"),
  "sensor.home_battery_power": kw("Battery power", "800"),
  "sensor.home_battery_charge_power": kw("Battery charging", "800"),
  "sensor.home_battery_discharge_power": kw("Battery discharging", "0"),
  "sensor.inverter_total_load": kw("Total load", "27574.7", "kWh"),
  "sensor.inverter_meter_total_energy_import": kw("Energy from the grid", "18441.6", "kWh"),
  "sensor.inverter_meter_total_energy_export": kw("Energy to the grid", "16892.8", "kWh"),
  "sensor.inverter_total_pv_generation": kw("Solar generation", "29596.0", "kWh"),
  "sensor.home_battery_discharged": kw("Battery discharged", "9.2", "kWh"),
  "sensor.home_kitchen_energy": kw("Kitchen energy", "8272.4", "kWh"),
  "sensor.home_living_room_energy": kw("Living room energy", "5120.8", "kWh"),
  "sensor.home_office_energy": kw("Office energy", "3904.1", "kWh"),
  "sensor.home_bedroom_energy": kw("Bedroom energy", "1688.3", "kWh"),
  "timer.kitchen": ["idle", { friendly_name: "Kitchen", duration: "0:10:00", remaining: "0:10:00", editable: true }],
  "timer.eggs": ["idle", { friendly_name: "Eggs", duration: "0:07:00", remaining: "0:07:00", editable: true }],
};
/** What a lifetime meter adds in a day (kWh) – its statistics grow by this, not by its total. */
export const DAILY: Record<string, number> = {
  "sensor.inverter_total_load": 14,
  "sensor.inverter_meter_total_energy_import": 6,
  "sensor.inverter_meter_total_energy_export": 9,
  "sensor.inverter_total_pv_generation": 18,
  "sensor.home_battery_discharged": 4,
  "sensor.home_kitchen_energy": 3.2,
  "sensor.home_living_room_energy": 2.4,
  "sensor.home_office_energy": 1.9,
  "sensor.home_bedroom_energy": 0.8,
};

export const WORLD: Record<string, DemoState> = { ...HOME, ...LIVE, ...ROOMS_ENERGY };
// Relax was run last in these rooms: every lamp it lights is on (else its count would change with a tap on the same scene)
for (const [id, brightness] of [["light.sofa_lamps", 90], ["light.kitchen", 110], ["light.hallway", 110]] as const) {
  const st = WORLD[id];
  if (Array.isArray(st)) WORLD[id] = ["on", { ...st[1], brightness }];
}
// the family calendar a local one (add, change, delete), utilities as Google's (add, delete)
{
  const fam = WORLD["calendar.family"];
  if (Array.isArray(fam)) WORLD["calendar.family"] = [fam[0], { ...fam[1], supported_features: 7 }];
}

type Ctx = {
  set: (id: string, s: DemoState) => void;
  get: (id: string) => HassEntity | undefined;
  data: Record<string, any>;
  /** a change a while later (a coffee being made) */
  later: (ms: number, then: () => void) => void;
};

const lights = (ctx: Ctx, list: [string, number][], kelvin?: number) => {
  for (const [id, b] of list) {
    const white = kelvin && (ctx.get(id)?.attributes.supported_color_modes as string[] | undefined)?.includes("color_temp");
    ctx.set(id, b ? ["on", { brightness: b, ...(white ? { color_mode: "color_temp", color_temp_kelvin: kelvin } : {}) }] : ["off", { brightness: null }]);
  }
};
/** how warm each scene's light is */
const SCENE_KELVIN: Record<string, number> = { relax: 2700, read: 3600, concentrate: 5600, natural_light: 4400, nightlight: 2200 };
const SCENE_LAMPS: Record<string, string[]> = {
  living_room: ["light.living_room", "light.floor_lamp", "light.sofa_lamps"],
  kitchen: ["light.kitchen", "light.dining"],
  hallway: ["light.hallway", "light.porch"],
};
const blind = (room: string, cover: string) => ({
  [`script.open_blinds_${room}`]: (ctx: Ctx) => ctx.set(cover, ["open", { current_position: 100 }]),
  [`script.close_blinds_${room}`]: (ctx: Ctx) => ctx.set(cover, ["closed", { current_position: 0 }]),
  [`script.tilt_blinds_${room}_min`]: (ctx: Ctx) => ctx.set(cover, ["open", { current_tilt_position: 20 }]),
  [`script.tilt_blinds_${room}_mid`]: (ctx: Ctx) => ctx.set(cover, ["open", { current_tilt_position: 50 }]),
  [`script.tilt_blinds_${room}_max`]: (ctx: Ctx) => ctx.set(cover, ["open", { current_tilt_position: 90 }]),
});
const kitchenPreset = (upper: boolean, lower: boolean) => (ctx: Ctx) => {
  ctx.set("binary_sensor.kitchen_lights_upper_on", upper ? "on" : "off");
  ctx.set("binary_sensor.kitchen_lights_lower_on", lower ? "on" : "off");
  ctx.set("binary_sensor.kitchen_lights_all_on", upper && lower ? "on" : "off");
  ctx.set("binary_sensor.kitchen_lights_off_on", !upper && !lower ? "on" : "off");
  ctx.set("binary_sensor.kitchen_lights_any_on", upper || lower ? "on" : "off");
  ctx.set("light.kitchen_led", upper || lower ? ["on", { brightness: 200 }] : "off");
};

/** What scenes, scripts and helpers do in the demo home. */
export const EFFECTS: Record<string, (ctx: Ctx) => void> = {
  // the notifications package's scripts: a message dismissed (or snoozed) on every screen
  "script.glass_notify_dismiss": ({ set, get, data }) => {
    const notes = (get("sensor.glass_notifications")?.attributes.notes as { id: string }[] | undefined) ?? [];
    set("sensor.glass_notifications", ["1", { notes: notes.filter((n) => n.id !== data.id) }]);
  },
  "script.glass_notify_ack": ({ set, get, data }) => {
    const notes = (get("sensor.glass_notifications")?.attributes.notes as { id: string }[] | undefined) ?? [];
    set("sensor.glass_notifications", ["1", { notes: notes.map((n) => (n.id === data.id ? { ...n, important: false } : n)) }]);
  },
  "script.glass_notify": ({ set, get, data }) => {
    const notes = (get("sensor.glass_notifications")?.attributes.notes as { id: string }[] | undefined) ?? [];
    const t = Date.now() / 1000;
    const ttl = Number(data.ttl ?? (data.level === "snooze" ? 3600 : data.level === "info" ? 900 : 0));
    const expires = ttl > 0 ? t + ttl : 0;
    const note = { ...data, time: t, expires, until: data.level === "snooze" ? expires : t + Number(data.keep ?? 604800) };
    set("sensor.glass_notifications", ["1", { notes: [...notes.filter((n) => n.id !== data.id), note] }]);
  },
  // every lamp of the room: the main light, then the ones the cards show
  ...Object.fromEntries(
    Object.entries({
      living_room: { relax: [110, 110, 90], read: [230, 230, 0], concentrate: [255, 255, 200], natural_light: [190, 190, 190], nightlight: [18, 18, 0] },
      kitchen: { relax: [110, 110, 0], read: [230, 230, 0], concentrate: [255, 255, 0], natural_light: [190, 190, 0], nightlight: [18, 0, 0] },
      hallway: { relax: [110, 140, 0], read: [230, 0, 0], concentrate: [255, 255, 0], natural_light: [190, 190, 0], nightlight: [18, 60, 0] },
    }).flatMap(([room, scenes]) =>
      Object.entries(scenes).map(([name, [main, a, b]]) => [`scene.${room}_${name}`, (ctx: Ctx) => lights(ctx, SCENE_LAMPS[room].map((id, n) => [id, [main, a, b][n]]), SCENE_KELVIN[name])]),
    ),
  ),
  ...blind("office", "cover.office"),
  ...blind("kids", "cover.kids_room"),
  ...blind("bedroom", "cover.balcony"),
  // the Home Connect dishwasher: a program started (its active program picked), paused, resumed, stopped
  ...Object.fromEntries(
    HC_PROGRAMS.map(([k, min]) => [
      `select.dishwasher_active_program=${HC_OPT(k)}`,
      (ctx: Ctx) => {
        ctx.set("select.dishwasher_selected_program", HC_OPT(k));
        ctx.set("sensor.dishwasher_operation_state", "run");
        ctx.set("sensor.dishwasher_program_progress", "0");
        ctx.set("sensor.dishwasher_program_finish_time", iso(min));
        ctx.set("sensor.dishwasher_door", "locked");
      },
    ]),
  ),
  // the coffee machine makes the drink picked: a short run, its progress, then ready again
  ...Object.fromEntries(
    HC_DRINKS.map(([k, secs]) => [
      `select.coffee_maker_active_program=${HC_DRINK(k)}`,
      (ctx: Ctx) => {
        const set = (state: string, pct: string) => (ctx.set("sensor.coffee_maker_operation_state", state), ctx.set("sensor.coffee_maker_program_progress", pct));
        set("run", "0");
        const counter = /milk|cappuccino|latte|flat_white/.test(k) ? "coffee_and_milk_counter" : /espresso|ristretto/.test(k) ? "espresso_counter" : /coffee|americano/.test(k) ? "coffee_counter" : "";
        for (let i = 1; i <= 4; i++) ctx.later((secs * 1000 * i) / 5, () => ctx.get("sensor.coffee_maker_operation_state")?.state === "run" && set("run", String(i * 20)));
        ctx.later(secs * 1000, () => {
          if (ctx.get("sensor.coffee_maker_operation_state")?.state !== "run") return;
          set("ready", "unknown");
          ctx.set("select.coffee_maker_active_program", "unknown");
          if (counter) ctx.set(`sensor.coffee_maker_${counter}`, String(Number(ctx.get(`sensor.coffee_maker_${counter}`)?.state) + 1));
        });
      },
    ]),
  ),
  // the espresso machine switched on: its boilers hot in a minute and a half (the demo's quick morning)
  "switch.linea_mini=on": (ctx) => {
    ctx.set("sensor.linea_mini_coffee_boiler_ready_time", iso(1.5));
    ctx.set("sensor.linea_mini_steam_boiler_ready_time", iso(2));
    ctx.later(90000, () => ctx.set("sensor.linea_mini_coffee_boiler_ready_time", "unknown"));
    ctx.later(120000, () => ctx.set("sensor.linea_mini_steam_boiler_ready_time", "unknown"));
  },
  "switch.linea_mini=off": (ctx) => {
    ctx.set("sensor.linea_mini_coffee_boiler_ready_time", "unknown");
    ctx.set("sensor.linea_mini_steam_boiler_ready_time", "unknown");
  },
  "button.press": (ctx) => {
    const id = String(ctx.data.entity_id ?? "");
    const set = (s: string) => ctx.set("sensor.dishwasher_operation_state", s);
    if (id === "button.linea_mini_start_backflush") {
      ctx.set("binary_sensor.linea_mini_backflush_active", "on");
      ctx.later(20000, () => {
        ctx.set("binary_sensor.linea_mini_backflush_active", "off");
        ctx.set("sensor.linea_mini_last_cleaning_time", iso(0));
        ctx.set("sensor.linea_mini_total_flushes_made", String(Number(ctx.get("sensor.linea_mini_total_flushes_made")?.state) + 1));
      });
      return;
    }
    if (id === "button.dishwasher_pause_program") set("pause");
    else if (id === "button.dishwasher_resume_program") set("run");
    else if (id === "button.coffee_maker_stop_program") {
      ctx.set("sensor.coffee_maker_operation_state", "ready");
      ctx.set("sensor.coffee_maker_program_progress", "unknown");
      ctx.set("select.coffee_maker_active_program", "unknown");
    } else if (id === "button.dishwasher_stop_program") {
      set("ready");
      ctx.set("select.dishwasher_active_program", "unknown");
      ctx.set("sensor.dishwasher_program_progress", "unknown");
      ctx.set("sensor.dishwasher_program_finish_time", "unknown");
      ctx.set("sensor.dishwasher_door", "closed");
    }
  },
  "select.kitchen_led_preset=Lights off": kitchenPreset(false, false),
  "select.kitchen_led_preset=Upper light": kitchenPreset(true, false),
  "select.kitchen_led_preset=Lower light": kitchenPreset(false, true),
  "select.kitchen_led_preset=All lights": kitchenPreset(true, true),
  "script.kids_radio_button_toggle": (ctx) => ctx.set("input_boolean.kids_radio", ctx.get("input_boolean.kids_radio")?.state === "on" ? "off" : "on"),
  "script.kids_bedtime": (ctx) => {
    const v = ctx.data.volba ?? ctx.data.choice;
    const on = v === "both" ? true : v === "off" ? false : !(ctx.get("input_boolean.kids_radio")?.state === "on" || ctx.get("input_boolean.star_projector")?.state === "on");
    ctx.set("input_boolean.kids_radio", on ? "on" : "off");
    ctx.set("input_boolean.star_projector", on ? "on" : "off");
  },
  "script.bathroom_lights_toggle": (ctx) => {
    const ids = ["switch.switch", "switch.switch_switch1", "switch.switch_switch2"];
    const on = !ids.some((id) => ctx.get(id)?.state === "on");
    for (const id of ids) ctx.set(id, on ? "on" : "off");
  },
  "script.vacuum_and_mop": (ctx) => {
    ctx.set("vacuum.vacuum", "cleaning");
    ctx.set("vacuum.mop", "cleaning");
  },
  "script.mower_pause": (ctx) => ctx.set("lawn_mower.mower", "paused"),
  "script.mower_unpause": (ctx) => ctx.set("lawn_mower.mower", "mowing"),
};

/* ── Made-up history, forecast and calendar ─────────────────────────────── */

/** A repeatable pseudo-random number for a name and a step, so a reload draws the same lines. */
function noise(seed: string, i: number) {
  let h = 2166136261;
  for (const ch of `${seed}:${i}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

/**
 * History for the cards' graphs: numbers drift around their current value with the day
 * (warmer in the afternoon), switches go on and off now and then; it ends at the state now.
 */
export function demoHistory(id: string, now: HassEntity, start: number, end: number): { s: string; lu: number }[] {
  const out: { s: string; lu: number }[] = [];
  // a few sensors have their real past (the heating pop-up's graphs): it ends now
  const real = HISTORY[id];
  if (real) {
    const first = real.findIndex(([ago]) => end - ago * 1000 >= start);
    for (const [ago, s] of real.slice(first < 0 ? -1 : Math.max(0, first - 1))) out.push({ s, lu: Math.max(start, end - ago * 1000) / 1000 });
    out.push({ s: now.state, lu: end / 1000 });
    return out;
  }
  const step = 10 * 60000;
  const value = parseFloat(now.state);
  const numeric = Number.isFinite(value);
  const outside = /outdoor|outside/.test(id);
  // a meter (kWh since ever) only grows: back in time it was lower, by a day's worth
  if (numeric && now.attributes.state_class === "total_increasing") {
    // what it adds in each step: solar with the sun, a home's use with its morning and evening
    // peaks – never less than nothing, so a chart of the differences reads like a real day
    const solar = /pv|solar|generation|production|export/.test(id);
    const rate = (t: number, i: number) => {
      const h = new Date(t).getHours() + new Date(t).getMinutes() / 60;
      const shape = solar ? Math.max(0, Math.sin(((h - 6) / 14) * Math.PI)) ** 1.4 : 0.3 + 0.55 * Math.exp(-(((h - 7.5) / 1.3) ** 2)) + 0.9 * Math.exp(-(((h - 19) / 2) ** 2));
      return shape * (0.85 + noise(id, i) * 0.3);
    };
    // a day's worth as a real home: about 22 kWh used, 30 kWh made on a sunny day
    let perDay = 0;
    for (let m = 0; m < 1440; m += 10) perDay += rate(new Date(start).setHours(0, m, 0, 0), 0) / 0.85 / 1.15;
    const k = ((solar ? 30 : 22) / perDay) * (step / 600000);
    const times: number[] = [];
    for (let t = start; t < end; t += step) times.push(t);
    let left = 0;
    const back: number[] = [];
    for (let i = times.length - 1; i >= 0; i--) {
      left += rate(times[i], i) * k;
      back[i] = left;
    }
    times.forEach((t, i) => out.push({ s: Math.max(0, value - back[i]).toFixed(2), lu: t / 1000 }));
    out.push({ s: now.state, lu: end / 1000 });
    return out;
  }
  // a server's CPU: a calm 6–20 %, now and then a job (backups at night, builds by day) up to 60–80 %
  if (id === "sensor.mac_mini_cpu") {
    for (let t = start, i = 0; t < end; t += step, i++) {
      const h = new Date(t).getHours() + new Date(t).getMinutes() / 60;
      const job = (h >= 2 && h < 2.7) || (h >= 10.3 && h < 10.8) || (h >= 15.5 && h < 16) ? 45 + noise(id, i) * 30 : 0;
      out.push({ s: String(Math.round(6 + noise(id, i) * 14 + job)), lu: t / 1000 });
    }
    out.push({ s: now.state, lu: end / 1000 });
    return out;
  }
  // the PC: off most of the day, an evening's gaming (300–420 W), a little desktop work at noon
  if (id === "sensor.gaming_pc_power") {
    for (let t = start, i = 0; t < end; t += step, i++) {
      const h = new Date(t).getHours() + new Date(t).getMinutes() / 60;
      const v = h >= 19.5 && h < 23.6 ? 300 + noise(id, i) * 120 : h >= 12 && h < 13.5 ? 95 + noise(id, i) * 50 : 0;
      out.push({ s: String(Math.round(v)), lu: t / 1000 });
    }
    out.push({ s: now.state, lu: end / 1000 });
    return out;
  }
  // what the house takes: little at night, a morning and an evening peak, the kettle and the washing machine between
  if (id === "sensor.inverter_house_consumption") {
    for (let t = start, i = 0; t < end; t += step, i++) {
      const h = new Date(t).getHours() + new Date(t).getMinutes() / 60;
      const v = 330 + 1300 * Math.exp(-(((h - 7.4) / 1.1) ** 2)) + 700 * Math.exp(-(((h - 13) / 1.6) ** 2)) + 1900 * Math.exp(-(((h - 19) / 1.9) ** 2));
      out.push({ s: String(Math.round(v * (0.85 + noise(id, i) * 0.3))), lu: t / 1000 });
    }
    out.push({ s: now.state, lu: end / 1000 });
    return out;
  }
  // each sensor a day of its own (not one curve for all): its own warmest hour, a second wave, how far it
  // swings, and a room's heating coming on in the morning and the evening at its own times – drifting
  // noise on top; the day ends at the value it has now
  const k = (n: number) => noise(id, -1 - n);
  const peak = 7 + k(0) * 10;
  const wave2 = (k(1) - 0.3) * 0.8;
  const room = !outside && id.includes("temperature");
  const swing = outside ? 3 + k(2) * 2.5 : room ? 0.4 + k(2) * 0.9 : Math.abs(value) * (0.08 + k(2) * 0.14);
  const bumps = room
    ? [
        { at: 5.5 + k(3) * 2.5, w: 0.8 + k(4), a: 0.4 + k(5) * 0.9 },
        { at: 16.5 + k(6) * 3.5, w: 1 + k(7) * 1.5, a: 0.3 + k(8) * 0.8 },
      ]
    : [];
  const shape = (t: number) => {
    const h = new Date(t).getHours() + new Date(t).getMinutes() / 60;
    let y = Math.sin(((h - peak + 6) / 24) * Math.PI * 2) + wave2 * Math.sin(((h - peak * 1.7) / 12) * Math.PI * 2);
    for (const b of bumps) {
      const d = Math.min(Math.abs(h - b.at), 24 - Math.abs(h - b.at));
      y += b.a * Math.exp(-((d / b.w) ** 2));
    }
    return y;
  };
  const atEnd = shape(end);
  let drift = 0;
  for (let t = start, i = 0; t < end; t += step, i++) {
    let s: string;
    if (numeric) {
      drift = drift * 0.85 + (noise(id, i) - 0.5) * 0.35;
      const v = value + (shape(t) - atEnd) * swing + drift * swing;
      s = v.toFixed(1);
    } else s = noise(id, Math.floor(i / 6)) > 0.6 ? "on" : "off";
    out.push({ s, lu: t / 1000 });
  }
  out.push({ s: now.state, lu: end / 1000 });
  return out;
}

/**
 * Long-term statistics (what apexcharts-card asks for energy charts): per period a mean,
 * min, max and a growing sum, like HA's recorder keeps them.
 */
export function demoStatistics(id: string, now: HassEntity, start: number, end: number, period: string) {
  const step = { "5minute": 300000, hour: 3600000, day: 86400000, week: 7 * 86400000, month: 30 * 86400000 }[period] ?? 3600000;
  // a lifetime meter grows by its day's kWh (DAILY); anything else by its value now
  const value = DAILY[id] ?? (Math.abs(parseFloat(now.state)) || 1);
  const out: { start: number; end: number; mean: number; min: number; max: number; sum: number; state: number; change: number }[] = [];
  let sum = 0;
  for (let t = start, i = 0; t < end; t += step, i++) {
    const hour = new Date(t).getHours();
    const day = step < 86400000 ? Math.max(0, Math.sin(((hour - 6) / 24) * Math.PI * 2)) : 1;
    const change = (value / (step < 86400000 ? 24 : 1)) * (0.4 + noise(id, i) * 0.9) * (/pv|generation|export/.test(id) ? day : 1);
    sum += change;
    out.push({ start: t, end: t + step, mean: change, min: change * 0.7, max: change * 1.3, sum, state: sum, change });
  }
  return out;
}

const CONDITIONS = ["partlycloudy", "cloudy", "partlycloudy", "sunny", "rainy", "partlycloudy", "cloudy"];

/** The weather outside as the house behind the cards shows it (core/house WEATHERS): Home Assistant's condition, humidity, clouds, wind. */
const SKY: Record<string, [string, number, number, number]> = {
  clear: ["sunny", 48, 5, 8],
  partly: ["partlycloudy", 64, 45, 14],
  cloudy: ["cloudy", 72, 95, 16],
  rain: ["rainy", 88, 100, 18],
  pouring: ["pouring", 94, 100, 32],
  storm: ["lightning-rainy", 90, 100, 38],
  snow: ["snowy", 90, 100, 10],
  sleet: ["snowy-rainy", 93, 100, 16],
  fog: ["fog", 98, 100, 4],
};
/** The demo's own mild day; the forecast is made for it. */
const MILD = 14.6;
const NOW_MM: Record<string, number> = { rainy: 1.2, pouring: 6, "lightning-rainy": 4.5, snowy: 1, "snowy-rainy": 1.4 };
/** what the house shows now; undefined = no house, the demo's own weather */
let outside: { condition: string; temperature: number } | undefined;

/** The states of the demo's weather under that house; `weather` undefined: as the demo starts. */
export function demoWeather(weather: string | undefined, dark: boolean, garden?: string): Record<string, DemoState> {
  const sky = weather ? SKY[weather] : undefined;
  const ids = ["weather.home", "sensor.heat_pump_outside_temperature"];
  if (!sky) {
    outside = undefined;
    return Object.fromEntries(ids.map((id) => [id, WORLD[id]]));
  }
  const [state, humidity, cloud_coverage, wind_speed] = sky;
  const condition = state === "sunny" && dark ? "clear-night" : state;
  // the sun over the summer garden is warm
  const summer = garden === "summer" && !dark ? ({ clear: 26.1, partly: 24.2 } as Record<string, number>)[weather!] : undefined;
  const temperature = weather === "snow" ? -1.4 : weather === "sleet" || garden === "snow" ? 1.2 : (summer ?? MILD);
  outside = { condition, temperature };
  return {
    [ids[0]]: [condition, { temperature, apparent_temperature: Math.round((temperature - wind_speed / 10) * 10) / 10, humidity, cloud_coverage, wind_speed }],
    [ids[1]]: [(temperature + 0.2).toFixed(1), {}],
  };
}

/** The forecast weather/subscribe_forecast hands the clock & weather card: it starts with the weather there is now. */
export function demoForecast(type: string) {
  const rows = mildForecast(type);
  if (!outside) return rows;
  const { condition, temperature } = outside;
  const cold = temperature < MILD;
  // the mild day's afternoon is warmer than its now: a hot one adds less to it, and little to its nights and wet hours
  const shift = cold ? temperature - MILD : (temperature - MILD) * 0.7;
  const mm = NOW_MM[condition] ?? 0;
  const moved = (t: number, part = 1) => Math.round((t + shift * (cold ? 1 : part)) * 10) / 10;
  return rows.map((r, i) => {
    const now = type === "daily" ? i === 0 : i < 3;
    const own = now ? condition : r.condition;
    return {
      ...r,
      // the day's own row is a day, the hours after dusk are not sunny
      condition: type === "daily" ? own.replace("clear-night", "sunny") : own === "sunny" && r.condition === "clear-night" ? "clear-night" : cold && own === "rainy" ? "snowy" : own,
      temperature: moved(r.temperature, /sunny|partly/.test(own) ? 1 : 0.5),
      ...("templow" in r ? { templow: moved(r.templow as number, 0.5) } : {}),
      ...(now ? { precipitation: type === "daily" ? mm * 4 : mm, precipitation_probability: mm ? 90 : 5 } : {}),
    };
  });
}

function mildForecast(type: string) {
  const now = new Date();
  if (type === "daily") {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
      const hi = 15 + Math.round(noise("hi", i) * 6);
      return {
        datetime: d.toISOString(),
        condition: CONDITIONS[i % CONDITIONS.length],
        temperature: hi,
        templow: hi - 6 - Math.round(noise("lo", i) * 3),
        precipitation: CONDITIONS[i % CONDITIONS.length] === "rainy" ? 4.2 : 0,
        precipitation_probability: CONDITIONS[i % CONDITIONS.length] === "rainy" ? 70 : Math.round(noise("pp", i) * 20),
      };
    });
  }
  const base = new Date(now);
  base.setMinutes(0, 0, 0);
  return Array.from({ length: 24 }, (_, i) => {
    const t = new Date(base.getTime() + (i + 1) * 3600000);
    const h = t.getHours();
    const rain = i >= 3 && i <= 5;
    return {
      datetime: t.toISOString(),
      condition: rain ? "rainy" : h >= 20 || h < 6 ? "clear-night" : i < 3 ? "partlycloudy" : "cloudy",
      temperature: Math.round((14 + 4 * Math.sin(((h - 9) / 24) * Math.PI * 2)) * 10) / 10,
      precipitation: rain ? 0.8 : 0,
      precipitation_probability: rain ? 65 : 10,
    };
  });
}

interface CalEv {
  summary: string;
  start: { date?: string; dateTime?: string };
  end: { date?: string; dateTime?: string };
  location?: string;
  description?: string;
  uid: string;
  rrule?: string;
  recurrence_id?: string;
}

/* what a visitor did to the demo's calendars (the calendar view adds, changes and deletes):
   kept until the page reloads */
const CAL_ADDED: Record<string, CalEv[]> = {};
/** deleted: an event's uid, or uid|recurrence_id for one day of a repeating one */
const CAL_GONE = new Set<string>();
/** changed: the same keys, the event as it is now */
const CAL_CHANGED = new Map<string, Partial<CalEv>>();
/** a repeating event's days from this time on deleted (or moved to a new series) */
const CAL_UNTIL = new Map<string, number>();
let calSeq = 0;

const p2 = (n: number) => String(n).padStart(2, "0");
const ymdOf = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const localDay = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const timeOf = (w: { date?: string; dateTime?: string }) => (w.dateTime ? Date.parse(w.dateTime) : localDay(w.date!).getTime());
/** a repeating event's day, as Home Assistant names it: 20261122 or 20261122T173000 */
const ridOf = (d: Date, allDay: boolean) => ymdOf(d).replace(/-/g, "") + (allDay ? "" : `T${p2(d.getHours())}${p2(d.getMinutes())}00`);
const ridTime = (r: string) => new Date(+r.slice(0, 4), +r.slice(4, 6) - 1, +r.slice(6, 8), +(r.slice(9, 11) || 0), +(r.slice(11, 13) || 0)).getTime();

/** a repeating event's days in the window (daily, weekly, monthly, yearly) */
function expand(e: CalEv, from: number, to: number): CalEv[] {
  const freq = /FREQ=(\w+)/.exec(e.rrule ?? "")?.[1];
  if (!freq) return [e];
  const allDay = !e.start.dateTime;
  const s0 = new Date(timeOf(e.start));
  const len = timeOf(e.end) - s0.getTime();
  const days = Math.round(len / 86400000);
  const until = CAL_UNTIL.get(e.uid) ?? Infinity;
  const out: CalEv[] = [];
  for (let i = 0; i < 800; i++) {
    const d = new Date(s0);
    if (freq === "DAILY") d.setDate(d.getDate() + i);
    else if (freq === "WEEKLY") d.setDate(d.getDate() + 7 * i);
    else if (freq === "MONTHLY") d.setMonth(d.getMonth() + i);
    else d.setFullYear(d.getFullYear() + i);
    const t = d.getTime();
    if (t >= to || t >= until) break;
    const end = allDay ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + days) : new Date(t + len);
    if (end.getTime() <= from) continue;
    out.push({
      ...e,
      start: allDay ? { date: ymdOf(d) } : { dateTime: d.toISOString() },
      end: allDay ? { date: ymdOf(end) } : { dateTime: end.toISOString() },
      recurrence_id: ridOf(d, allDay),
    });
  }
  return out;
}

/** The demo home's logbook: [entity, minutes ago, state, who – a person's or an automation's name]. */
const LOG: [string, number, string, string?][] = [
  ["light.floor_lamp", 9, "on", "Alex"],
  ["binary_sensor.garage_motion", 22, "on"],
  ["cover.office", 41, "closed", "Blinds at sunset"],
  ["person.alex", 64, "home"],
  ["lock.front_door", 65, "unlocked", "Alex"],
  ["light.garden_path", 82, "on", "Lights at sunset"],
  ["climate.living_room_ac", 118, "cool", "Sam"],
  ["switch.car_charger", 147, "on", "Cheap power"],
  ["lock.front_door", 303, "locked", "Last one out"],
  ["person.sam", 305, "Work"],
  ["vacuum.vacuum", 342, "docked"],
  ["vacuum.vacuum", 431, "cleaning", "Robot vacuum"],
  ["light.floor_lamp", 540, "off", "Last one out"],
  ["person.alex", 566, "not_home"],
  ["cover.office", 742, "open", "Good morning"],
  ["alarm_control_panel.home_alarm", 748, "disarmed", "Alex"],
  ["alarm_control_panel.home_alarm", 1230, "armed_night", "Good night"],
  ["light.floor_lamp", 1236, "on", "Sam"],
  ["switch.car_charger", 1290, "off"],
  ["person.sam", 1502, "home"],
  ["lock.front_door", 1503, "unlocked", "Sam"],
  ["climate.living_room_ac", 1610, "off", "Window open"],
  ["binary_sensor.garage_motion", 1655, "on"],
  ["person.sam", 2040, "not_home"],
  ["lock.front_door", 2041, "locked", "Last one out"],
];
/** what the visitor changed in the demo since it opened */
const LOGGED: { id: string; at: number; state: string }[] = [];
export function demoLogged(id: string, state: string) {
  LOGGED.push({ id, at: Date.now() / 1000, state });
  if (LOGGED.length > 200) LOGGED.shift();
}
const PEOPLE = new Map([["Alex", "demo-alex"], ["Sam", "demo-sam"]]);
const opened = Date.now() / 1000;
/** logbook/get_events on the demo's entities */
export function demoLogbook(ids: string[], from: number) {
  const row = (entity_id: string, when: number, state: string, who?: string) => ({
    entity_id,
    when,
    state,
    ...(who && PEOPLE.has(who) ? { context_user_id: PEOPLE.get(who) } : who ? { context_domain: "automation", context_name: who } : {}),
  });
  return [...LOG.map(([id, ago, state, who]) => row(id, opened - ago * 60, state, who)), ...LOGGED.map((l) => row(l.id, l.at, l.state, "Alex"))]
    .filter((r) => ids.includes(r.entity_id) && r.when >= from)
    .sort((a, b) => a.when - b.when);
}

/** Calendar events in the asked window, as HA's calendar API returns them. */
export function demoCalendar(id: string, from: number, to: number) {
  const day = (d: number, h?: number, m = 0) => {
    const t = new Date();
    t.setDate(t.getDate() + d);
    if (h === undefined) return { date: ymdOf(t) };
    t.setHours(h, m, 0, 0);
    return { dateTime: t.toISOString() };
  };
  const base: Omit<CalEv, "uid">[] =
    id === "calendar.house"
      ? [
          { summary: "Robot vacuum", start: day(0, 10, 0), end: day(0, 11, 30), rrule: "FREQ=DAILY;INTERVAL=2" },
          { summary: "Lawn mower", start: day(1, 13, 0), end: day(1, 15, 0), rrule: "FREQ=WEEKLY" },
          { summary: "Cleaner", start: day(2, 13, 0), end: day(2, 16, 0), rrule: "FREQ=WEEKLY" },
          { summary: "Boiler service", start: day(4, 9, 0), end: day(4, 10, 30) },
        ]
      : id === "calendar.utilities"
      ? [
          { summary: "Paper and plastic", start: day(1), end: day(2) },
          { summary: "General waste", start: day(4), end: day(5) },
        ]
      : id === "calendar.holidays"
        ? [{ summary: "Holiday", start: day(5), end: day(6) }]
        : [
          { summary: "Swimming lesson", start: day(0, 17, 30), end: day(0, 18, 30), location: "City pool", rrule: "FREQ=WEEKLY" },
          { summary: "Dinner with Jamie", start: day(0, 19, 30), end: day(0, 22, 0) },
          { summary: "Dentist", start: day(1, 9, 0), end: day(1, 9, 45), location: "Main Street 12" },
          { summary: "Grandma's birthday", start: day(2), end: day(3) },
          { summary: "Car service", start: day(3, 8, 0), end: day(3, 10, 0) },
        ];
  const all = [...base.map((e, i) => ({ ...e, uid: `${id}-${i}` })), ...(CAL_ADDED[id] ?? [])];
  return all
    .flatMap((e) => expand(e, from, to))
    .filter((e) => !CAL_GONE.has(e.uid) && !(e.recurrence_id && CAL_GONE.has(`${e.uid}|${e.recurrence_id}`)))
    .map((e) => ({ ...e, ...(CAL_CHANGED.get(e.recurrence_id ? `${e.uid}|${e.recurrence_id}` : e.uid) ?? {}) }))
    .filter((e) => timeOf(e.start) < to && timeOf(e.end) > from);
}

/** calendar/event/create, update and delete on a demo calendar: kept in the page */
export function demoCalendarWrite(msg: Record<string, unknown>) {
  const id = String(msg.entity_id);
  const uid = String(msg.uid ?? "");
  const rid = msg.recurrence_id ? String(msg.recurrence_id) : undefined;
  const future = msg.recurrence_range === "THISANDFUTURE" && !!rid;
  const ev = (msg.event ?? {}) as Record<string, string | undefined>;
  const when = (v?: string) => (v && v.length > 10 ? { dateTime: new Date(v).toISOString() } : { date: v });
  const conv = (): Omit<CalEv, "uid"> => ({
    summary: ev.summary ?? "",
    start: when(ev.dtstart),
    end: when(ev.dtend),
    location: ev.location,
    description: ev.description,
    rrule: ev.rrule,
  });
  const key = rid ? `${uid}|${rid}` : uid;
  if (msg.type === "calendar/event/create") (CAL_ADDED[id] ??= []).push({ ...conv(), uid: `demo-${++calSeq}` });
  else if (msg.type === "calendar/event/delete") {
    if (future) CAL_UNTIL.set(uid, ridTime(rid!));
    else CAL_GONE.add(key);
  } else if (msg.type === "calendar/event/update") {
    // this day and the ones after it: the old series ends, a new one starts
    if (future) {
      CAL_UNTIL.set(uid, ridTime(rid!));
      (CAL_ADDED[id] ??= []).push({ ...conv(), uid: `demo-${++calSeq}` });
    } else CAL_CHANGED.set(key, { ...conv(), rrule: rid ? undefined : ev.rrule });
  }
  return null;
}
