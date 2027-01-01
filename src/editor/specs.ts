import type { HomeAssistant } from "../core/types";
import { houseOf } from "../core/house";
import { PALETTES } from "../core/settings";
import { PRESETS, trackList } from "../core/layout";
import { t } from "./i18n";
import { popupMenu } from "../core/popup-menu";
import { getOptions, inFloorOrder } from "../core/select";
import { DOCK_PLACES, docksNow, type DockPlace } from "../core/dock-tabs";
import { DEFAULT_MODES } from "../core/schedule-model";
import { tr } from "../i18n";
import { defaultTilts } from "../core/tilts";
import { MATERIALS } from "../core/materials";
import { knownIntegration, machineOf, sidebarOf, type MachineConfig } from "../core/machines";
import { autoRound, roundJobs, type RoundJob } from "../core/round-job";
import { SIDEBAR_TEMPLATES, fillSidebar, refillSidebar } from "../core/sidebar-template";
import { ACTIVITY_PARTS, SCREENSAVER_PARTS, AIR_QUALITY_PARTS, ALARM_RING_PARTS, ALARMS_PARTS, AUTOMATION_PARTS, CAMERA_PARTS, SECURITY_PARTS, BLIND_PARTS, CALENDAR_PARTS, CALENDAR_VIEW_PARTS, CLOCK_WEATHER_PARTS, DATE_HEADER_PARTS, DIVIDER_PARTS, GRAPH_PARTS, SCHEDULE_PARTS, DOCK_PARTS, GAS_BOILER_PARTS, HEAT_PUMP_PARTS, LIGHT_PARTS, MEDIA_PARTS, NOTIFICATIONS_PARTS, NOW_PARTS, PANEL_PARTS, PEOPLE_PARTS, CHART_PARTS, PERIOD_PARTS, POPUP_HEADER_PARTS, RADAR_PARTS, ROOM_PARTS, STATUS_PARTS, THERMOSTAT_PARTS, TILE_PARTS, TIMER_PARTS } from "../core/card-parts";
import { ANIMATION_FIELD, animationsPart, COLOR_FIELD, CONTROL_GLASS_FIELD, ICON_FIELD, TEXT_FIELD, TINT_FIELD, GLASS_FIELD, YAML, actionFields, POPUP_LINK, expandable, grid, part, select, type CardPlace, type Credit, type EditorSpec, type ListSpec, type Schema, foreignCards, hasDock } from "./editor";

const ALIGN: [string, string][] = [
  ["start", "Left / top"],
  ["center", "Center"],
  ["end", "Right / bottom"],
];

const shortId = (id?: string) => (id ? id.split(".")[1] : "");

const LAYOUT_MODES: [string, string][] = [
  ["auto", "Automatic by width"],
  ["tablet", "Always tablet"],
  ["mobile", "Always mobile"],
];
const APPEARANCES: [string, string][] = [
  ["sun", "By the sun (dark at night)"],
  ["auto", "Follow the HA theme"],
  ["light", "Always light"],
  ["dark", "Always dark"],
];
const LOOK_NAMES: Record<string, string> = { liquid: "Liquid glass", "apple-home": "Apple Home", frosted: "Frosted glass", light: "Light glass", solid: "Solid" };

/** A section's line: how many of its settings are set (a default counts as not set). */
function setCount(c: Record<string, any>, keys: string[], defaults: Record<string, unknown> = {}, extra = 0): string {
  const n = keys.filter((k) => c[k] !== undefined && c[k] !== "").length + Object.entries(defaults).filter(([k, d]) => c[k] !== undefined && c[k] !== d).length + extra;
  return n ? `${n} ${t(n === 1 ? "setting" : "settings")}` : t("Default");
}

/* Other people's work the cards are built on (each card's "Credits" tab; all of it in CREDITS.md). */
const APEXCHARTS: Credit = {
  kind: "wraps",
  name: "apexcharts-card",
  url: "https://github.com/RomRider/apexcharts-card",
  author: "RomRider",
  author_url: "https://github.com/RomRider",
  note: "Draws the chart; this card sets its span for the period and its look.",
};
const BUBBLE: Credit = {
  kind: "wraps",
  name: "Bubble Card",
  url: "https://github.com/Clooos/Bubble-Card",
  author: "Clooos",
  author_url: "https://github.com/Clooos",
  note: "Its pop-ups, for those who prefer them to glass pop-ups: the dashboard places and opens them.",
};
const LIQUID_GLASS_JS: Credit = {
  kind: "inspired",
  name: "liquid-glass-js",
  url: "https://github.com/dashersw/liquid-glass-js",
  author: "dashersw",
  author_url: "https://github.com/dashersw",
  note: "The liquid glass refraction model and its defaults.",
};
const CLOCK_WEATHER_CARD: Credit = {
  kind: "inspired",
  name: "clock-weather-card",
  url: "https://github.com/pkissling/clock-weather-card",
  author: "pkissling",
  author_url: "https://github.com/pkissling",
  note: "The clock above the forecast with temperature bars.",
};

const HONEYCOMB_MENU: Credit = {
  kind: "inspired",
  name: "honeycomb-menu",
  url: "https://github.com/Sian-Lee-SA/honeycomb-menu",
  author: "Sian-Lee-SA",
  author_url: "https://github.com/Sian-Lee-SA",
  note: "The menu that opens from a button (action: menu): related choices around it.",
};
const ATOMIC_CALENDAR: Credit = {
  kind: "inspired",
  name: "atomic-calendar-revive",
  url: "https://github.com/totaldebug/atomic-calendar-revive",
  author: "totaldebug",
  author_url: "https://github.com/totaldebug",
  note: "Upcoming events of several calendars in one list, each calendar in its colour.",
};
const PERSON_INFO_CARD: Credit = {
  kind: "inspired",
  name: "custom_card_person_info (UI Lovelace Minimalist)",
  url: "https://ui-lovelace-minimalist.github.io/UI/usage/custom_cards/custom_card_person_info/",
  author: "Jordan Janzen",
  author_url: "https://github.com/jordandrako",
  note: "A person's round picture with where they are and their phone's battery.",
};

export const dateHeaderSpec: EditorSpec = {
  parts: DATE_HEADER_PARTS,
  defaults: { align: "center" },
  form: [
    select("align", ALIGN),
    { name: "greeting", label: "Greeting instead of the date", helper: "Good morning, afternoon or evening by the time of day", selector: { boolean: {} } },
    {
      name: "holidays",
      label: "Public holidays",
      helper: "A calendar from HA's Holiday integration (Settings → Devices & services → Add → Holiday) for your country; today's holiday shows under the date.",
      selector: { entity: { domain: "calendar" } },
    },
    {
      name: "nameday",
      label: "Name day",
      helper: "A sensor whose state is today's names – from a name day integration (HACS) or a template of your own. Shown as “Name day: …”.",
      selector: { entity: {} },
    },
    grid({ name: "title", selector: { text: {} } }, { name: "join", selector: { text: {} } }),
    expandable("Advanced", [YAML("date_format"), YAML("styles")]),
  ],
  lists: [
    {
      name: "lines",
      title: "Lines under the date",
      label: (l) => l.text ?? shortId(l.entity) ?? "Line",
      create: () => ({ entity: "", text: "{state}" }),
      item: () => [
        { name: "entity", selector: { entity: {} } },
        { name: "text", selector: { text: {} } },
        grid({ name: "icon", selector: { icon: {} } }, { name: "precision", selector: { number: { min: 0, max: 4, mode: "box" } } }),
        YAML("visible"),
      ],
    },
  ],
};

/**
 * A value over a period from Home Assistant's long-term statistics (core/statistics): `statistic`
 * as fields – the period bar's (Day / Week / Month / Year picked there) or a fixed one, how many back,
 * what of it, and which period bar.
 */
const STAT_FIELD = (title = "Over a period"): Schema => ({
  type: "expandable",
  name: "statistic",
  title,
  schema: [
    grid(
      {
        ...select("period", [
          ["bar", "The period bar's (follows Day / Week / Month / Year)"],
          ["day", "Today"],
          ["week", "This week"],
          ["month", "This month"],
          ["year", "This year"],
        ]),
        label: "Period",
        helper: "Instead of its state: from Home Assistant's long-term statistics (a meter with a state class – kWh, costs, water). The period bar's: changes with Day / Week / Month / Year picked there",
      },
      {
        ...select("type", [
          ["change", "How much it went up (default)"],
          ["max", "The highest"],
          ["min", "The lowest"],
          ["mean", "The average"],
        ]),
        label: "Value",
      },
    ),
    grid(
      { name: "offset", label: "Periods back", helper: "A fixed period only: -1 yesterday / last month…", selector: { number: { max: 0, mode: "box" } } },
      { name: "group", label: "Period group", helper: "The period bar's: its group (the same as on the bar). Empty: the default group", selector: { text: {} } },
    ),
  ],
});

export const statusBarSpec: EditorSpec = {
  parts: STATUS_PARTS,
  defaults: { size: 36, gap: 8, wrap: true, align: "start", pack: false, pack_animation: true, layout: "chips", rotate_direction: "up", animations: true, animate_count: true, animate_bars: true },
  // chips with `rotate` (as a dock's status pill was first set up) are the same as the layout of its own
  normalize: (c) => (Number(c.rotate) > 0 && (c.layout ?? "chips") === "chips" ? { ...c, layout: "rotate" } : c),
  adjust: (next, prev) => {
    if (next.layout === "rotate" || prev.layout !== "rotate") return next;
    const { rotate: _s, rotate_direction: _d, ...rest } = next;
    return rest;
  },
  form: (c) => {
    const layout = c.layout ?? "chips";
    const rotate = layout === "rotate";
    const chips = layout === "chips";
    const STAT = STAT_FIELD();
    const itemsTitle: Record<string, string> = { chips: "Chips", rotate: "Items", list: "Rows", pills: "Pills", figures: "Figures", tiles: "Tiles", bars: "Bars" };
    return [
      {
        custom: "section",
        key: "layout",
        title: "Layout",
        open: true,
        schema: [
          {
            ...select("layout", [
              ["chips", "Chips (default)"],
              ["rotate", "One at a time – they take turns"],
              ["list", "List – icon and text"],
              ["pills", "Pills – equal, in a grid"],
              ["figures", "Figures – name over value"],
              ["tiles", "Tiles – key numbers on their colour"],
              ["bars", "Bars – each a share of the largest"],
            ]),
            label: "Layout",
          },
          ...(layout === "list" || layout === "pills" || layout === "figures" || layout === "tiles" ? [{ name: "columns", label: "Columns", selector: { number: { min: 1, max: 6, mode: "box" } } }] : []),
          ...(layout === "figures" ? [{ name: "inline", label: "A row each", helper: "The name left, the value right, a hairline between", selector: { boolean: {} } }] : []),
          ...(layout === "pills" ? [{ name: "detail", label: "Attribute on the right", helper: "e.g. last_changed – times are shown relative", selector: { text: {} } }] : []),
          ...(layout === "bars"
            ? [
                grid(
                  { name: "sort", label: "The largest first", selector: { boolean: {} } },
                  { name: "top", label: "Only the largest", helper: "This many rows; empty: all", selector: { number: { min: 1, max: 20, mode: "box" } } },
                ),
              ]
            : []),
          grid(
            ...(chips || rotate ? [{ name: "size", label: "Size", helper: "The chips' height – text and icon grow with it", selector: { number: { min: 24, max: 64, mode: "box", unit_of_measurement: "px" } } }] : []),
            ...(rotate
              ? [{ ...select("align", ALIGN), label: "Alignment" }]
              : [{ name: "gap", label: "Gap", selector: { number: { min: 0, max: 40, mode: "box", unit_of_measurement: "px" } } }]),
          ),
          ...(rotate
            ? [
                grid(
                  { name: "rotate", label: "Each stays (s)", helper: "Default 4", selector: { number: { min: 1.5, max: 60, step: 0.5, mode: "box", unit_of_measurement: "s" } } },
                  {
                    ...select("rotate_direction", [
                      ["up", "Up"],
                      ["left", "Sideways"],
                    ]),
                    label: "Slides",
                  },
                ),
              ]
            : []),
          ...(chips
            ? [
                grid({ ...select("align", ALIGN), label: "Alignment" }, { name: "wrap", label: "Wrap to more rows", selector: { boolean: {} } }),
                ...(c.wrap !== false ? [{ name: "pack", label: "Fill the rows", helper: "Chips reordered so each row is as full as it can be", selector: { boolean: {} } }] : []),
              ]
            : []),
        ],
      },
      { custom: "section", key: "items", title: itemsTitle[layout] ?? "Chips", open: true, schema: [{ custom: "list", list: "items" }] },
      ...(layout === "bars"
        ? [
            {
              custom: "section",
              key: "other",
              title: "Other",
              secondary: c.other ? c.other.name || "" : "Optional",
              schema: [
                { custom: "hint", text: "A last row: the total less the rows shown – what the rooms don't account for." },
                {
                  type: "expandable",
                  name: "other",
                  title: "Row",
                  expanded: true,
                  schema: [
                    { name: "entity", label: "Total", selector: { entity: {} } },
                    grid({ name: "name", label: "Name", selector: { text: {} } }, { name: "icon", label: "Icon", selector: { icon: {} } }),
                    grid({ name: "unit", label: "Unit", selector: { text: {} } }, { name: "precision", label: "Precision", selector: { number: { min: 0, max: 4, mode: "box" } } }),
                    { ...COLOR_FIELD("color"), label: "Colour" },
                    STAT,
                    YAML("secondary"),
                  ],
                },
              ],
            },
          ]
        : []),
      ...(layout === "figures"
        ? [
            {
              custom: "section",
              key: "graph",
              title: "History line",
              secondary: c.graph?.entity ? "" : "Optional",
              schema: [
                { custom: "hint", text: "A soft line of one entity's history under the figures." },
                {
                  type: "expandable",
                  name: "graph",
                  title: "Line",
                  expanded: true,
                  schema: [
                    { name: "entity", selector: { entity: {} } },
                    grid(
                      { name: "hours", label: "Hours", selector: { number: { min: 1, max: 168, mode: "box", unit_of_measurement: "h" } } },
                      { name: "smoothing", label: "Smoothing", selector: { number: { min: 0, max: 12, mode: "box" } } },
                    ),
                    COLOR_FIELD("color"),
                  ],
                },
              ],
            },
          ]
        : []),
      ...(chips || rotate
        ? []
        : [
            {
              custom: "section",
              key: "ring",
              title: "Ring",
              secondary: c.ring ? c.ring.name || "" : "Optional",
              schema: [
                { custom: "hint", text: "A ring over the items: a share (0–100, or of its maximum), its value and name inside – e.g. how much of the solar power the house used." },
                {
                  type: "expandable",
                  name: "ring",
                  title: "Ring",
                  expanded: true,
                  schema: [
                    { name: "entities", label: "Entities", selector: { entity: { multiple: true } } },
                    grid(
                      select("aggregate", [
                        ["sum", "Sum"],
                        ["min", "Minimum"],
                        ["max", "Maximum"],
                        ["avg", "Average"],
                        ["diff", "Difference"],
                        ["ratio", "Ratio"],
                        ["rest", "Rest"],
                      ]),
                      { name: "name", label: "Name", selector: { text: {} } },
                    ),
                    grid({ name: "max", label: "Full ring", helper: "The value a full ring stands for (100)", selector: { number: { mode: "box" } } }, { ...COLOR_FIELD("color"), label: "Colour" }),
                    grid(
                      { name: "size", label: "Size", selector: { number: { min: 60, max: 240, mode: "box", unit_of_measurement: "px" } } },
                      { name: "lift", label: "Reaches up", helper: "Over what is above it (a heading beside it)", selector: { number: { min: 0, max: 80, mode: "box", unit_of_measurement: "px" } } },
                    ),
                    STAT,
                  ],
                },
              ],
            },
          ]),
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          { ...GLASS_FIELD, group: "Card" },
          { ...TINT_FIELD("glass_tint", "Glass color"), group: "Card" },
          ...(rotate ? [] : [{ ...CONTROL_GLASS_FIELD, group: "Buttons" }]),
          ...(chips ? part("Chips", grid({ ...select("pill_glass", [["", "Control glass (default)"], ...MATERIALS]), label: "Chip material" }, { ...COLOR_FIELD("pill_color"), label: "Chip colour" })) : []),
          ...(rotate ? part("Capsule", grid({ ...select("pill_glass", [["", "None (default)"], ...MATERIALS]), label: "Capsule material" }, { ...COLOR_FIELD("pill_color"), label: "Capsule colour" })) : []),
          ...(layout === "tiles" ? part("Tiles", { ...select("tile_glass", [["", "Frosted (default)"], ...MATERIALS]), label: "Tile material" }) : []),
          ...(layout === "bars" ? part("Bars", { ...select("bar_glass", [["", "Flat (default)"], ...MATERIALS]), label: "Track material" }) : []),
          ...(layout === "pills"
            ? [
                ...part(
                  "Pill",
                  grid({ ...select("pill_glass", [["", "Control glass (default)"], ...MATERIALS]), label: "Pill material" }, { ...COLOR_FIELD("pill_color"), label: "Pill colour" }),
                  { name: "pill_height", label: "Pill height", selector: { number: { min: 32, max: 80, mode: "box", unit_of_measurement: "px" } } },
                ),
                ...part(
                  "Icon",
                  grid(
                    { ...select("icon_glass", [["", "Control glass (default)"], ...MATERIALS]), label: "Icon material when off" },
                    { ...select("icon_on_glass", [["", "Same as when off"], ...MATERIALS]), label: "Icon material when on" },
                  ),
                  { ...COLOR_FIELD("icon_background"), label: "Icon background" },
                ),
              ]
            : []),
          ...animationsPart(
            c,
            ...(chips && c.wrap !== false && c.pack ? [{ name: "pack_animation", label: "Chips glide to their place", selector: { boolean: {} } }] : []),
            ...(chips || rotate ? [] : [{ name: "animate_count", label: "Numbers count up", helper: "When it shows", selector: { boolean: {} } }]),
            ...(layout === "bars" || c.ring ? [{ name: "animate_bars", label: "Bars and ring grow", selector: { boolean: {} } }] : []),
          ),
        ],
      },
      { custom: "section", key: "advanced", title: "Advanced", schema: [YAML("styles")] },
    ];
  },
  lists: [
    {
      name: "items",
      title: "Chips",
      label: (it) => it.text ?? shortId(it.entity) ?? (it.entities ? it.entities.map(shortId).join(" + ") : "Chip"),
      create: () => ({ entity: "" }),
      defaults: { hide_unavailable: true, format: "state" },
      item: (it) => [
        { name: "entity", selector: { entity: {} } },
        { name: "name", label: "Name", helper: "Figures, tiles, bars and pills: over or beside the value", selector: { text: {} } },
        grid(
          { name: "icon", selector: { icon: {} } },
          select("format", [
            ["state", "State (default)"],
            ["number", "Number"],
            ["power", "Power W/kW"],
            ["energy", "Energy Wh/kWh"],
            ["data_rate", "Speed kB/s, MB/s"],
            ["duration", "Duration"],
            ["none", "Icon only"],
          ]),
        ),
        { name: "text", selector: { text: {} } },
        grid(
          { name: "precision", selector: { number: { min: 0, max: 4, mode: "box" } } },
          { name: "unit", selector: { text: {} } },
        ),
        grid(COLOR_FIELD("color"), ANIMATION_FIELD),
        grid({ name: "abs", selector: { boolean: {} } }, { name: "hide_unavailable", selector: { boolean: {} } }),
        expandable("Several entities at once", [
          { name: "entities", selector: { entity: { multiple: true } } },
          select("aggregate", [
            ["sum", "Sum"],
            ["min", "Minimum"],
            ["max", "Maximum"],
            ["avg", "Average"],
          ]),
        ]),
        expandable("Pills, figures, tiles and bars", [
          { name: "dropdown", label: "Tap opens the options", helper: "Pills of a select / input_select", selector: { boolean: {} } },
          { name: "max", label: "Full bar", helper: "Bars: the value a full bar stands for (default: the largest of them)", selector: { number: { mode: "box" } } },
          STAT_FIELD(),
          {
            type: "expandable",
            name: "secondary",
            title: "Second value under it",
            schema: [
              { name: "entity", selector: { entity: {} } },
              grid({ name: "text", selector: { text: {} } }, { name: "unit", selector: { text: {} } }),
              grid({ name: "precision", selector: { number: { min: 0, max: 4, mode: "box" } } }, { name: "scale", label: "Times", helper: "e.g. a price per kWh", selector: { number: { mode: "box", step: 0.01 } } }),
              STAT_FIELD(),
            ],
          },
          YAML("option_names"),
        ]),
        expandable("Actions", actionFields(it)),
        expandable("Visibility and rules", [YAML("visible"), YAML("rules")]),
      ],
    },
  ],
};

export const activitySpec: EditorSpec = {
  parts: ACTIVITY_PARTS,
  defaults: { hours: 48, limit: 100, icon_style: "plain", show_filters: true, show_by: true, controls_in_header: true },
  form: [
    grid(
      { name: "hours", label: "How far back", selector: { number: { min: 1, max: 336, mode: "box", unit_of_measurement: "h" } } },
      { name: "limit", label: "Lines at most", selector: { number: { min: 5, max: 500, mode: "box" } } },
    ),
    grid({ name: "show_filters", label: "Filters", helper: "All and the groups' names", selector: { boolean: {} } }, { name: "show_by", label: "Who did it", selector: { boolean: {} } }),
    { name: "controls_in_header", label: "Filters in the pop-up's header", selector: { boolean: {} } },
    { name: "height", selector: { text: {} } },
    { name: "entities", label: "Entities without a group", selector: { entity: { multiple: true } } },
    expandable("Look", [
      { ...select("icon_style", [["plain", "Plain"], ["colored", "Coloured while on"]]), label: "Icon style" },
      grid({ ...select("filters_glass", [["", "Default"], ...MATERIALS]), label: "Filters" }, { ...COLOR_FIELD("filters_color"), label: "Filters' colour" }),
      grid({ ...select("icon_glass", [["", "Default"], ...MATERIALS]), label: "Round icons" }, { ...COLOR_FIELD("icon_color"), label: "Round icons' colour" }),
    ]),
    expandable("Advanced", [GLASS_FIELD, TINT_FIELD("glass_tint", "Glass color"), YAML("styles")]),
  ],
  lists: [
    {
      name: "groups",
      title: "Groups",
      label: (g) => g.name ?? "Group",
      create: () => ({ name: "Group", entities: [] }),
      item: (g) => [
        grid({ name: "name", selector: { text: {} } }, COLOR_FIELD("color")),
        ...((g.entities ?? []).some((e: unknown) => typeof e !== "string") ? [YAML("entities")] : [{ name: "entities", selector: { entity: { multiple: true } } }]),
      ],
    },
  ],
};

export const peopleSpec: EditorSpec = {
  credits: [PERSON_INFO_CARD],
  parts: PEOPLE_PARTS,
  defaults: { size: 44, gap: 12, show_location: "away", align: "end", show_battery: true, show_name: false, battery_style: "ring" },
  form: [
    grid(
      { name: "size", selector: { number: { min: 28, max: 80, mode: "box", unit_of_measurement: "px" } } },
      { name: "gap", selector: { number: { min: 0, max: 40, mode: "box", unit_of_measurement: "px" } } },
    ),
    grid(
      select("show_location", [
        ["away", "Only when away"],
        ["always", "Always"],
        ["never", "Never"],
      ]),
      select("align", ALIGN),
    ),
    grid({ name: "show_name", selector: { boolean: {} } }, { name: "show_battery", selector: { boolean: {} } }),
    select("battery_style", [
      ["text", "Icon and percent"],
      ["ring", "Ring around the photo"],
    ]),
    expandable("Advanced", [GLASS_FIELD, TINT_FIELD("glass_tint", "Glass color"), CONTROL_GLASS_FIELD, YAML("styles")]),
  ],
  lists: [
    {
      name: "people",
      title: "People",
      label: (p) => p.name ?? shortId(p.entity) ?? "Person",
      create: () => ({ entity: "" }),
      item: (p) => [
        { name: "entity", selector: { entity: { filter: { domain: "person" } } } },
        { name: "name", selector: { text: {} } },
        grid(
          { name: "battery", selector: { entity: { filter: { domain: "sensor" } } } },
          { name: "battery_state", selector: { entity: { filter: { domain: "sensor" } } } },
        ),
        { name: "driving", selector: { entity: { filter: { domain: "binary_sensor" } } } },
        YAML("zone_icons"),
        expandable("Actions", actionFields(p, ["tap_action", "hold_action"])),
      ],
    },
  ],
};

const ROOM_TILE = ["image-full", "compact"];
const ROOM_SIDE = ["image-left", "image-right"];

/** One room button (entity, icon, colours, conditions, actions) – also the contextual ones. */
const roomButton = (e: Record<string, any>): Schema[] => [
        { name: "entity", selector: { entity: {} } },
        grid({ name: "icon", selector: { icon: {} } }, { name: "icon_active", selector: { icon: {} } }),
        grid(COLOR_FIELD("active_color"), ANIMATION_FIELD),
        { name: "active_states", selector: { text: { multiple: true } } },
        { name: "label", selector: { text: {} } },
        grid({ name: "badge", selector: { text: {} } }, COLOR_FIELD("badge_color")),
        YAML("state_icons"),
        YAML("active"),
        YAML("washer"),
        { name: "count", selector: { entity: { multiple: true } } },
        YAML("visible"),
        YAML("rules"),
        expandable("Actions", actionFields(e)),
];

const BTN = "Icon or photo with buttons";
const BAR = "With a glass bar (name, status, buttons)";
const ROOM_LAYOUTS = [
  { group: BTN, value: "stacked", label: "Icon on top", rows: [["p"], ["b"]] },
  { group: BTN, value: "image-bottom", label: "Icon below", rows: [["b"], ["p"]] },
  { group: BTN, value: "image-right", label: "Icon right", rows: [["b", "p"]] },
  { group: BTN, value: "image-left", label: "Icon left", rows: [["p", "b"]] },
  { group: BTN, value: "image-background", label: "Photo, buttons below", rows: [["p"], ["p"], ["b"]] },
  { group: BAR, value: "image-full", label: "Photo with a bar", rows: [["p", "p"], ["p", "p"], ["n", "b"]] },
  { group: BAR, value: "compact", label: "Low strip", rows: [["p", "n", "n", "b"]] },
];

export const roomSpec: EditorSpec = {
  credits: [HONEYCOMB_MENU],
  parts: ROOM_PARTS,
  defaults: { layout: "stacked", show_icon: true, image_opacity: 1, image_fade: 50, image_position: "center", status: "auto", ink: "auto", button_colors: "kind" },
  form: (c) => {
    const layout = c.layout ?? "stacked";
    const tile = ROOM_TILE.includes(layout);
    const side = ROOM_SIDE.includes(layout);
    const bg = layout === "image-background";
    const n = (name: string, min: number, max: number, label: string, unit?: string): Schema => ({
      name,
      label,
      selector: { number: { min, max, mode: "box", ...(unit ? { unit_of_measurement: unit } : {}) } },
    });
    const compact = layout === "compact";
    // what each layout shows when the field is empty
    const maxDefault = compact ? 2 : tile ? 3 : 6;
    const buttons = (c.entities ?? []).length;
    const values = (c.info ?? []).length;
    const tap = c.tap_action?.action;
    return [
      {
        custom: "section",
        key: "room",
        title: "Room",
        open: true,
        schema: [
          grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
          // the tiles with a bar always show the name; the others only when asked
          ...(tile ? [] : [grid({ name: "show_name", label: "Show the name", selector: { boolean: {} } }, ...(c.image && !bg ? [] : [{ name: "show_icon", label: "Show the icon", selector: { boolean: {} } }]))]),
          {
            name: "fill_area",
            label: "Fill in from an area",
            helper: "Takes the area's name, icon and its lights, players, blinds, fans and thermostats as buttons.",
            selector: { area: {} },
          },
        ],
      },
      {
        custom: "section",
        key: "layout",
        title: "Layout",
        secondary: ROOM_LAYOUTS.find((o) => o.value === layout)?.label,
        open: true,
        schema: [
          { custom: "tiles", name: "layout", default: "stacked", options: ROOM_LAYOUTS },
          ...(layout === "image-full"
            ? [
                grid(
                  { ...select("bar", [
                    ["full", "One bar"],
                    ["split", "Name and buttons apart"],
                  ]), label: "Bar" },
                  { ...select("buttons", [
                    ["bar", "In the bar"],
                    ["top-center", "Top, centred"],
                    ["top-end", "Top right"],
                  ]), label: "Buttons" },
                ),
                { name: "status_below", label: "Status under the name", selector: { boolean: {} } },
              ]
            : []),
          ...(bg
            ? [
                { ...select("button_align", [
                  ["spread", "Over the full width"],
                  ["start", "Left"],
                  ["center", "Centred"],
                  ["end", "Right"],
                ]), label: "Buttons" },
              ]
            : []),
          ...(side ? [grid(n("rows", 1, 6, "Rows of buttons"), n("button_gap", 0, 40, "Gap", "px"))] : []),
          ...(!tile && !side && !bg ? [grid(n("columns", 1, 6, "Buttons in a row"), n("button_gap", 0, 40, "Gap", "px"))] : []),
        ],
      },
      {
        custom: "section",
        key: "buttons",
        title: "Buttons",
        secondary: `${buttons} · ${t("at most")} ${c.max_entities ?? maxDefault}`,
        open: true,
        schema: [
          { custom: "list", list: "entities" },
          grid(n("max_entities", 1, 8, `${t("At most")} (${t("empty")} = ${maxDefault})`), n("button_size", 24, 80, "Button size (empty = automatic)", "px")),
          {
            ...select("button_colors", [
              ["kind", "By kind: lights yellow, the rest blue"],
              ["accent", "Lights yellow, the rest in the accent colour"],
              ["theme", "All in the theme's colours"],
            ]),
            label: "Buttons' colours",
            helper: "Locks, alarms and sensors stay red as a warning",
          },
          { name: "active_color", label: "One colour for all when on", helper: "For every button that doesn't set its own.", selector: { ui_color: { include_none: true } } },
          ...(tile ? [{ custom: "hint", text: "Contextual buttons appear left of the others only while they are on – music, a player." }, { custom: "list", list: "contextual" }] : []),
        ],
      },
      {
        custom: "section",
        key: "photo",
        title: "Photo",
        secondary: c.image ? String(c.image).split("/").pop()!.split("?")[0] : "Instead of the icon",
        open: !!c.image,
        schema: [
          { name: "image", label: "Image", helper: "URL (e.g. /local/rooms/kitchen.jpg) or an image. / camera. entity", selector: { text: {} } },
          ...(c.image
            ? [
                {
                  name: "image_position",
                  label: "Position",
                  selector: {
                    select: {
                      mode: "dropdown",
                      custom_value: true,
                      options: [
                        { value: "center", label: "Center" },
                        { value: "top", label: "Top" },
                        { value: "bottom", label: "Bottom" },
                        { value: "left", label: "Left" },
                        { value: "right", label: "Right" },
                      ],
                    },
                  },
                },
                ...(tile
                  ? []
                  : [
                      grid(
                        { name: "image_opacity", label: "Opacity", selector: { number: { min: 0.1, max: 1, step: 0.05, mode: "slider" } } },
                        { name: "image_fade", label: "Fade-out", selector: { number: { min: 0, max: 100, step: 5, mode: "slider", unit_of_measurement: "%" } } },
                      ),
                    ]),
                {
                  name: "image_color",
                  label: "In colour",
                  // the tiles with a bar are grey while the room is off, the others always in colour
                  helper: tile ? "Empty = only while something in the room is on." : "Empty = always.",
                  selector: {
                    select: {
                      mode: "dropdown",
                      options: [
                        { value: "always", label: "Always" },
                        { value: "active", label: "Only while something in the room is on" },
                      ],
                    },
                  },
                },
                ...(c.image_color === "active" || (tile && c.image_color !== "always")
                  ? [{ name: "image_entities", label: "On means", helper: "Empty = any of the buttons", selector: { entity: { multiple: true } } }]
                  : []),
                ...(tile
                  ? [{ name: "image_light", label: "Photo in the lamps' light", helper: "Its brightness and warmth follow the lamps, so a scene shows on it", selector: { boolean: {} } }]
                  : []),
                YAML("image_on"),
                ...(layout === "image-bottom" || layout === "compact"
                  ? []
                  : [
                      {
                        ...select("ink", [
                          ["auto", "Automatic – by the photo"],
                          ["light", "Light"],
                          ["dark", "Dark"],
                        ]),
                        label: "Text and icon colour",
                        helper: tile ? "The name, status and icons on the bar over the photo." : "The name and values over the photo.",
                      },
                    ]),
              ]
            : []),
        ],
      },
      {
        custom: "section",
        key: "status",
        title: tile ? "Status line" : "Values in the corner",
        secondary: values ? `${values} ${t(values === 1 ? "value" : "values")}` : "",
        schema: [
          ...(tile
            ? [
                { ...select("status", [
                  ["auto", "Values and what is on"],
                  ["info", "Values only"],
                  ["none", "Nothing"],
                ]), label: "Shows" },
              ]
            : [{ custom: "hint", text: "Small values in the card's corner, e.g. temperature and humidity." }]),
          { custom: "list", list: "info" },
        ],
      },
      { custom: "section", key: "actions", title: "Actions", secondary: tap ?? "", schema: actionFields(c, ["tap_action", "hold_action", "double_tap_action"]) },
      {
        custom: "section",
        key: "advanced",
        title: "Advanced",
        schema: [
          // the low strip is all bar: its material is the bar's, below
          ...(layout === "compact" ? [] : [GLASS_FIELD, TINT_FIELD("glass_tint", "Glass color")]),
          ...(tile
            ? [
                {
                  helper: "Empty = as set on the panel or the dashboard (liquid glass).",
                  ...select("bar_glass", [
                    ["liquid", "Liquid glass (WebGL)"],
                    ["dark-liquid", "Dark liquid glass (WebGL)"],
                    ["frosted", "Frosted glass"],
                    ["solid", "Smoky, no blur (fastest)"],
                    ["none", "None (text on the photo)"],
                  ]),
                  label: "Bar material",
                },
                TINT_FIELD("bar_tint", "Bar color"),
                ...(layout === "compact" ? [] : [{ name: "bar_radius", label: "Bar roundness", helper: "Empty: follows the card's corners. 24 and more: fully round ends", selector: { number: { min: 0, max: 32, step: 1, mode: "slider", unit_of_measurement: "px" } } }]),
              ]
            : []),
          { ...CONTROL_GLASS_FIELD, label: "Button material" },
          TINT_FIELD("control_tint", "Button color"),
          YAML("rules"),
          YAML("styles"),
        ],
      },
    ];
  },
  adjust: (next, prev, hass) => {
    const out = { ...next };
    const area = out.fill_area;
    delete out.fill_area;
    // a card given the photo-with-a-bar layout starts with round ends; one that has it already keeps its own
    if (out.layout === "image-full" && prev.layout !== "image-full" && out.bar_radius === undefined) out.bar_radius = 32;
    if (area && area !== prev.fill_area && hass) return { ...out, ...roomFromArea(hass, area) };
    return out;
  },
  lists: [
    {
      name: "entities",
      title: "Entity buttons",
      label: (e) => e.name ?? shortId(e.entity) ?? "Entity",
      create: () => ({ entity: "" }),
      item: roomButton,
    },
    {
      name: "contextual",
      title: "Contextual buttons",
      label: (e) => e.name ?? shortId(e.entity) ?? "Entity",
      create: () => ({ entity: "" }),
      item: roomButton,
    },
    {
      name: "info",
      title: "Values",
      label: (i) => i.name ?? shortId(i.entity) ?? i.text ?? "Value",
      create: () => ({ entity: "" }),
      item: () => [
        { name: "entity", selector: { entity: {} } },
        grid({ name: "icon", selector: { icon: {} } }, { name: "attribute", selector: { text: {} } }),
        grid({ name: "unit", selector: { text: {} } }, { name: "precision", selector: { number: { min: 0, max: 4, mode: "box" } } }),
        { name: "text", selector: { text: {} } },
        YAML("visible"),
      ],
    },
  ],
};

/** A room's name, icon and buttons from a Home Assistant area. */
function roomFromArea(hass: any, areaId: string): Record<string, any> {
  const area = hass.areas?.[areaId];
  const out: Record<string, any> = {};
  if (area?.name) out.name = area.name;
  if (area?.icon) out.icon = area.icon;
  const order = ["light", "media_player", "cover", "fan", "climate"];
  const ids = Object.values(hass.entities ?? {})
    .filter((e: any) => !e.hidden && !e.entity_category && (e.area_id ?? hass.devices?.[e.device_id]?.area_id) === areaId)
    .map((e: any) => e.entity_id as string)
    .filter((id) => order.includes(id.split(".")[0]) && hass.states[id])
    .sort((a, b) => order.indexOf(a.split(".")[0]) - order.indexOf(b.split(".")[0]));
  if (ids.length) out.entities = ids.slice(0, 6).map((entity) => ({ entity }));
  return out;
}

export const clockWeatherSpec: EditorSpec = {
  credits: [CLOCK_WEATHER_CARD],
  parts: CLOCK_WEATHER_PARTS,
  defaults: {
    variant: "full",
    show_clock: true,
    show_weather: true,
    show_condition: true,
    show_icon: true,
    show_temperature: true,
    show_seconds: false,
    show_date: false,
    clock_align: "center",
    forecast_type: "hourly",
    forecast_rows: 5,
    show_precipitation: false,
    animated_icons: true,
    icon_style: "flat",
    bar_style: "temperature",
  },
  form: (c) => [
    {
      custom: "section",
      key: "weather",
      title: "Weather",
      open: true,
      schema: [
        { name: "weather", selector: { entity: { filter: { domain: "weather" } } } },
        { name: "temperature_entity", selector: { entity: { filter: { domain: "sensor", device_class: "temperature" } } } },
        {
          ...select("variant", [
            ["full", "Full (clock, weather, forecast)"],
            ["compact", "Compact (icon and temperature)"],
            ["tile", "Tile (big icon, temperature with tonight's low, a caption)"],
          ]),
          label: "Layout",
        },
        ...(c.variant === "tile" ? [{ name: "caption", label: "Caption", helper: "Under the temperature – default: Temperature outside", selector: { text: {} } }] : []),
      ],
    },
    {
      custom: "section",
      key: "show",
      title: "Show",
      schema: [
        grid(
          { name: "show_clock", selector: { boolean: {} } },
          { name: "show_weather", selector: { boolean: {} } },
          { name: "show_icon", selector: { boolean: {} } },
          { name: "show_temperature", selector: { boolean: {} } },
          { name: "show_condition", selector: { boolean: {} } },
        ),
        grid(
          select("now_style", [
            ["block", "Big icon and temperature"],
            ["line", "One line"],
          ]),
          select("now_align", ALIGN),
        ),
        { name: "temperature_decimals", selector: { number: { min: 0, max: 2, mode: "box" } } },
      ],
    },
    {
      custom: "section",
      key: "clock",
      title: "Clock",
      secondary: c.show_clock === false ? "Hidden" : "",
      schema: [
        select("clock_align", ALIGN),
        grid({ name: "show_seconds", selector: { boolean: {} } }, { name: "show_date", selector: { boolean: {} } }),
      ],
    },
    {
      custom: "section",
      key: "forecast",
      title: "Forecast",
      schema: [
        grid(
          { name: "hourly_forecast", selector: { number: { min: 0, max: 24, mode: "box", unit_of_measurement: "h" } } },
          { name: "daily_forecast", selector: { number: { min: 0, max: 10, mode: "box" } } },
        ),
        select("forecast_style", [
          ["bars", "Rows with temperature bars"],
          ["text", "Plain text"],
          ["columns", "Columns"],
        ]),
        { name: "show_precipitation", selector: { boolean: {} } },
        grid({ name: "rain_nowcast", label: "Rain in the next two hours", selector: { boolean: {} } }, { name: "rain_bars", selector: { boolean: {} } }),
      ],
    },
    {
      custom: "section",
      key: "details",
      title: "Details",
      secondary: (c.details ?? []).length ? "" : "None",
      schema: [
        {
          name: "details",
          selector: {
            select: {
              multiple: true,
              options: [
                { value: "humidity", label: "Humidity" },
                { value: "wind_speed", label: "Wind" },
                { value: "pressure", label: "Pressure" },
                { value: "precipitation", label: "Precipitation" },
                { value: "apparent_temperature", label: "Feels like" },
                { value: "uv_index", label: "UV index" },
                { value: "cloud_coverage", label: "Cloud cover" },
                { value: "visibility", label: "Visibility" },
              ],
            },
          },
        },
        { name: "details_columns", selector: { number: { min: 0, max: 4, mode: "box" } } },
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        { ...GLASS_FIELD, group: "Card" },
        ...(c.glass === "none" ? [] : [{ ...TINT_FIELD("glass_tint", "Glass color"), group: "Card" }]),
        ...part(
          "Icon",
          grid(
            select("icon_style", [
              ["flat", "Original"],
              ["realistic", "Realistic (experimental)"],
              ["mdi", "MDI icons"],
            ]),
          ),
          { name: "animated_icons", selector: { boolean: {} } },
        ),
        ...part(
          "Forecast",
          grid(
            {
              ...select("bar_style", [
                ["temperature", "By temperature"],
                ["theme", "Theme colours"],
                ["single", "One colour"],
              ]),
              label: "Temperature bars",
            },
            ...(c.bar_style === "theme" ? [] : [{ ...COLOR_FIELD("bar_color"), label: "Bar colour" }]),
          ),
          ...(c.bar_style === "theme"
            ? [
                grid(
                  { ...COLOR_FIELD("bar_cold_color"), label: "The coldest end", helper: "Default: the theme's second colour" },
                  { ...COLOR_FIELD("bar_warm_color"), label: "The warmest end", helper: "Default: the theme's accent" },
                ),
              ]
            : []),
          grid({ ...COLOR_FIELD("track_color"), label: "Track colour" }, { ...COLOR_FIELD("precip_color"), label: "Precipitation colour" }),
        ),
        ...part("Rain", { ...COLOR_FIELD("rain_color"), label: "Rain bars colour" }),
        ...part(
          "Dividers",
          grid({ name: "dividers", selector: { boolean: {} } }, {
            ...select("divider_style", [
              ["line", "Line (default)"],
              ["fade", "Fading out to the ends"],
            ]),
            label: "Divider look",
          }),
          grid({ ...COLOR_FIELD("divider_color"), label: "Divider colour" }, { name: "divider_size", label: "Divider thickness", selector: { number: { min: 1, max: 6, mode: "box", unit_of_measurement: "px" } } }),
        ),
      ],
    },
    { custom: "section", key: "actions", title: "Actions", schema: actionFields(c, ["tap_action"]) },
    { custom: "section", key: "advanced", title: "Advanced", schema: [YAML("styles")] },
  ],
};

/** A panel's layout settings – only those its layout uses (a grid's columns, a line's wrapping…). */
const PANEL_LAYOUT = (c: Record<string, any>): Schema[] => {
  const layout = c.layout ?? "column";
  return [
    grid({ name: "title", label: "Title", selector: { text: {} } }, { name: "icon", label: "Icon", selector: { icon: {} } }),
    ...(c.title || c.collapsible ? [{ name: "description", label: "Description", helper: "A short line under the title: what the cards below are for", selector: { text: {} } }] : []),
    grid(
      { name: "collapsible", label: "Fold away", helper: "The title a header with an arrow: the cards hidden until it's tapped", selector: { boolean: {} } },
      ...(c.collapsible ? [{ name: "open", label: "Open to start", selector: { boolean: {} } }] : []),
    ),
    ...(c.title ? [{ name: "count", label: "Count", helper: "After the title: how many cards it shows – and how many of them are on", selector: { boolean: {} } }] : []),
    { ...select("scrim", [["", "None (default)"], ["frosted", "Milky glass"]]), label: "Behind it", helper: "For a panel that is a page of the dashboard: the wallpaper clouds over while it is shown, as behind a pop-up" },
    {
      name: "room_group",
      label: "Room filter",
      helper: "A select group, e.g. devices_room: only the cards of the room picked in it (a card's room, else its entity's area) – the panel hidden while none is left. A tabs card of that group without tabs shows the rooms.",
      selector: { text: {} },
    },
    {
      name: "floor_group",
      label: "Floor filter",
      helper: "A select group, e.g. floor: only the cards of the floor picked in it (a card's floor, else its room's or its entities' area's floor in Home Assistant). A tabs card of that group without tabs shows the floors.",
      selector: { text: {} },
    },
    { name: "fold", label: "Folds away by its edge", helper: "On a dashboard with Folding panels on. Off: this panel stays put.", selector: { boolean: {} } },
    { name: "empty", label: "When empty", helper: "A line in its place while none of its cards shows, e.g. No devices here", selector: { text: {} } },
    grid(
      select("layout", [
        ["column", "Column"],
        ["row", "Line"],
        ["grid", "Grid"],
      ]),
      { name: "gap", selector: { number: { min: 0, max: 60, mode: "box", unit_of_measurement: "px" } } },
    ),
    ...(layout === "grid"
      ? [
          // own widths / heights set the count themselves: the plain count only without them
          ...(trackList(c.column_widths).length && trackList(c.row_heights).length
            ? []
            : [
                grid(
                  ...([
                    trackList(c.column_widths).length ? undefined : { name: "columns", selector: { number: { min: 1, max: 8, mode: "box" } } },
                    trackList(c.row_heights).length || c.masonry ? undefined : { name: "rows", selector: { number: { min: 1, max: 8, mode: "box" } } },
                  ].filter(Boolean) as Schema[]),
                ),
              ]),
          // masonry: rows come from the cards' heights – no row settings
          { name: "masonry", selector: { boolean: {} } },
          grid(
            ...([
              { name: "column_widths", label: "Column widths", helper: "e.g. 2 1 (shares), 60% 40% or 300px 1 – sets the number of columns; empty = Columns, all the same", selector: { text: {} } },
              c.masonry ? undefined : { name: "row_heights", label: "Row heights", helper: "as the columns, e.g. 1 2 or 200px 1 – sets the number of rows", selector: { text: {} } },
            ].filter(Boolean) as Schema[]),
          ),
          ...(c.masonry
            ? []
            : [
                grid(
                  { name: "row_height", label: "Row height", helper: "every row this tall, e.g. 234px – empty = Rows / Row heights", selector: { text: {} } },
                  { name: "scroll", label: "Scroll up and down", helper: "rows that don't fit scroll inside the panel", selector: { boolean: {} } },
                ),
                select("equal_rows", [
                  ["", "Automatic (same on tablets, by content on phones)"],
                  ["true", "Every card the same height"],
                  ["false", "Each row as tall as its cards need"],
                ]),
              ]),
          ...(c.masonry
            ? [{ name: "masonry_fill", label: "Stretch the cards to the panel's height", helper: "Each column's cards share the room left below them", selector: { boolean: {} } }]
            : []),
          { name: "min_column_width", selector: { number: { min: 80, max: 800, mode: "box", unit_of_measurement: "px" } } },
        ]
      : []),
    ...(layout === "row"
      ? [{ name: "wrap", selector: { boolean: {} } }, grid({ name: "scroll", selector: { boolean: {} } }, { name: "item_width", selector: { text: {} } }),
          ...(c.scroll
            ? [
                {
                  name: "scroll_bleed",
                  label: "Strip past the sides (px)",
                  selector: { number: { min: 0, max: 60, mode: "box" } },
                },
              ]
            : []),]
      : []),
    {
      name: "height",
      label: "Panel height",
      helper: "Empty = as tall as its cards. A swipe strip's cards get this height; in a column or grid the cards share it – e.g. 320px",
      selector: { text: {} },
    },
    ...(layout === "row"
      ? []
      : [
          {
            name: "pages",
            label: "Pages",
            helper: "As many rows as fit the screen, the rest on the next pages – a tap on the picked room again (or its dots) turns them, a swipe up / down too. Tablets and computers – a phone keeps scrolling.",
            selector: { boolean: {} },
          },
          ...(c.pages
            ? [
                grid(
                  { name: "pages_avoid_dock", label: "Keep clear of the bottom dock", helper: "No card under the dock", selector: { boolean: {} } },
                  { name: "pages_fill", label: "Fill the screen", helper: "Grid: when all fits on one page, its rows grow alike down to the screen's bottom (a bigger screen gets bigger cards)", selector: { boolean: {} } },
                  {
                    ...select("page_dots", [
                      ["", "Dots at the side only without a menu"],
                      ["true", "Always dots at the side"],
                      ["false", "No dots at the side"],
                    ]),
                    label: "Page dots",
                  },
                ),
                ...(() => {
                  // the picks the cards' visibility looks at (the dock's rooms): any of them may keep scrolling
                  const ids = new Set<string>();
                  const walk = (v: any) => {
                    if (!v || typeof v !== "object") return;
                    if (Array.isArray(v)) return v.forEach(walk);
                    if (v.condition === "select" && v.id) ids.add(String(v.id));
                    for (const k of ["and", "or", "not", "conditions"]) walk(v[k]);
                  };
                  for (const card of (c.cards as any[]) ?? []) walk(card?.visibility);
                  for (const id of (c.pages_off as string[]) ?? []) ids.add(id);
                  return [
                    {
                      name: "pages_off",
                      label: "Without pages in",
                      helper: "These rooms keep scrolling as one long page",
                      selector: { select: { multiple: true, custom_value: true, mode: "dropdown", options: [...ids].map((v) => ({ value: v, label: v })) } },
                    },
                  ];
                })(),
              ]
            : []),
        ]),
    grid(
      select("align", [
        ["stretch", "Stretch"],
        ["start", "Start"],
        ["center", "Center"],
        ["end", "End"],
      ]),
      select("justify", [
        ["start", "Start"],
        ["center", "Center"],
        ["end", "End"],
        ["space-between", "Space between"],
        ["space-evenly", "Space evenly"],
      ]),
    ),
    expandable("More", [
      grid({ name: "title", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
      { name: "padding", selector: { text: {} } },
      select("role", [
        ["", "Normal (inside another panel: a tile)"],
        ["panel", "Panel of the look"],
        ["sidebar", "Side column of the look (Apple Home: dark glass)"],
      ]),
      YAML("styles"),
    ]),
  ];
};

export const panelSpec: EditorSpec = {
  parts: PANEL_PARTS,
  // columns: 3 – what a grid without the setting uses, shown in the field
  defaults: { layout: "column", gap: 16, align: "stretch", justify: "start", wrap: false, columns: 3, fold: true },
  // own column widths / row heights: the count follows them
  adjust: (n, p) => {
    const out = { ...n };
    const cw = trackList(out.column_widths);
    const rh = trackList(out.row_heights);
    if (out.column_widths !== p.column_widths && cw.length) out.columns = cw.length;
    if (out.row_heights !== p.row_heights && rh.length) out.rows = rh.length;
    return out;
  },
  form: PANEL_LAYOUT,
  cards: [{ name: "cards", title: "Cards in the panel", hint: "Arranged by the panel layout (column, row or grid)." }],
  tabs: [
    { id: "cards", label: "Cards", icon: "mdi:card-multiple-outline", cards: ["cards"] },
    { id: "layout", label: "Layout", icon: "mdi:view-grid-outline", form: (c) => [...PANEL_LAYOUT(c), { custom: "size" }] },
    {
      id: "look",
      label: "Appearance",
      icon: "mdi:palette-outline",
      dayNight: true,
      sections: [
        { key: "panel-glass", title: "Glass", open: true, blocks: ["levels"] },
        {
          key: "panel-foreign",
          title: "Cards that are not glass",
          blocks: ["foreign"],
          summary: (c) => {
            const n = foreignCards(c);
            return n ? `${n} ${t(n === 1 ? "card" : "cards")}` : t("None");
          },
        },
      ],
    },
  ],
};

export const dashboardSpec: EditorSpec = {
  credits: [BUBBLE, LIQUID_GLASS_JS],
  previewSwitch: true,
  looks: true,
  defaults: {
    glass: "liquid",
    layout: "auto",
    breakpoint: 700,
    gap: 22,
    appearance: "auto",
    motion: true,
    fit_header: true,
    animations: true,
    // shown on the sliders; keys mirror GLASS_DEFAULTS in core/liquid-gl.ts
    liquid: {
      edge_intensity: 0.06,
      rim_intensity: 0.06,
      base_intensity: 0,
      edge_distance: 0.12,
      rim_distance: 0.3,
      base_distance: 0.1,
      corner_boost: 0.03,
      ripple: 0,
      blur: 6,
      tint: 0.3,
      dispersion: 0.45,
      specular: 0.3,
      rim_light: 0.45,
      rim_width: 1.25,
    },
  },
  form: [],
  tabs: [
    {
      id: "layout",
      label: "Layout",
      icon: "mdi:view-dashboard-edit-outline",
      sections: [
        {
          key: "device",
          title: "Devices",
          open: true,
          form: [grid(select("layout", LAYOUT_MODES), { name: "breakpoint", selector: { number: { min: 300, max: 2000, mode: "box", unit_of_measurement: "px" } } })],
          summary: (c) => `${t(LAYOUT_MODES.find(([v]) => v === (c.layout ?? "auto"))![1])} · ${t("mobile below")} ${c.breakpoint ?? 700} px`,
        },
        {
          key: "screen",
          title: "Screen layout",
          open: true,
          blocks: ["layout"],
          summary: (c) => t(c.grid?.areas ? "Custom" : (PRESETS[(c.preset ?? "classic") as keyof typeof PRESETS]?.label ?? c.preset)),
        },
        {
          key: "sizes",
          title: "Sizes and spacing",
          form: [
            grid({ name: "left_width", selector: { text: {} } }, { name: "gap", selector: { number: { min: 0, max: 60, mode: "box", unit_of_measurement: "px" } } }),
            grid(
              { name: "column_widths", label: "Column widths", helper: "Each layout column from the left, e.g. 340px 1 (1 = the rest), 30% 1 or 300px 1 300px – or drag the lines between areas in the preview", selector: { text: {} } },
              { name: "row_heights", label: "Row heights", helper: "Each layout row from the top, e.g. 120px 1 – rows left out keep their own height", selector: { text: {} } },
            ),
            grid({ name: "padding", selector: { text: {} } }, { name: "offset", selector: { text: {} } }),
            { name: "dock_space", selector: { number: { min: 0, max: 200, mode: "box", unit_of_measurement: "px" } } },
          ],
          summary: (c) => setCount(c, ["left_width", "column_widths", "row_heights", "padding", "offset", "dock_space"], { gap: 22 }),
        },
        {
          key: "fullscreen",
          title: "Full screen",
          form: [
            {
              name: "fullscreen",
              label: "Hide Home Assistant's header and sidebar",
              helper: "On every device. Back on one: ?fullscreen=off in the page's address; ?fullscreen=on hides them on one device only",
              selector: { boolean: {} },
            },
            {
              name: "fit_header",
              label: "Fit the cards to Home Assistant's header",
              helper: "With the header shown, the cards get lower by its height, so they stay on one page. Off: they keep their height and what doesn't fit goes to the next page. For panels with Pages and Fill the screen on.",
              selector: { boolean: {} },
            },
          ],
          summary: (c) => t(c.fullscreen ? "On" : "Off"),
        },
        {
          key: "fold",
          title: "Folding panels",
          guide: "fold",
          form: (c) => [
            {
              name: "fold_panels",
              label: "Fold panels away by their edge",
              helper: "Drag a panel's edge to see more of the picture behind it: it catches at each column of cards and past the last one the panel is gone. A round button brings it back. On tablets and computers.",
              selector: { boolean: {} },
            },
            ...(c.fold_panels ? [{ ...select("fold_glass", [["", "As the panel (default)"], ...MATERIALS]), label: "Material of the button that brings it back" }, { custom: "hint", text: "The cards beside the panels can make way for the picture too: pick one and open When the panel is folded away." }] : []),
          ],
          summary: (c) => t(c.fold_panels ? "On" : "Off"),
        },
        {
          key: "motion",
          title: "Motion",
          form: [
            {
              name: "motion",
              label: "Cards rise into place",
              helper: "When the dashboard opens and when a page changes (a dock or tabs picking another one). Off by itself with the system's reduced motion.",
              selector: { boolean: {} },
            },
            {
              name: "animations",
              label: "Animations",
              helper: "Off: nothing on the dashboard moves – no card's own animation, no sliding pop-up or sidebar. For a weak tablet, or a calmer screen.",
              selector: { boolean: {} },
            },
          ],
          summary: (c) => t(c.animations === false ? "Off" : c.motion === false ? "No entrance" : "On"),
        },
        {
          key: "demo",
          title: "Demo home",
          form: [{ name: "demo", label: "Run on the made-up demo home", helper: "Every card here shows invented devices; switching them changes nothing in your home. Off: the cards use your entities.", selector: { boolean: {} } }],
          summary: (c) => t(c.demo ? "On" : "Off"),
        },
        { key: "dock", title: "Bottom bar (dock)", blocks: ["dock"], summary: (c) => t(hasDock(c) ? "On" : "Off") },
        {
          key: "popups",
          title: "Pop-ups",
          blocks: ["popups"],
          summary: (c) =>
            [c.overlay_source?.dashboard ? `${t("from")} ${c.overlay_source.dashboard}` : t("from this dashboard"), c.responsive?.mobile?.overlay_source ? t("other on mobile") : ""]
              .filter(Boolean)
              .join(" · "),
        },
      ],
    },
    {
      id: "look",
      label: "Appearance",
      icon: "mdi:palette-outline",
      dayNight: true,
      sections: [
        {
          key: "night",
          title: "Day and night",
          open: true,
          day: true,
          form: [select("appearance", APPEARANCES)],
          summary: (c) => t(APPEARANCES.find(([v]) => v === (c.appearance ?? "auto"))![1]),
        },
        {
          key: "theme",
          title: "Theme colours",
          open: true,
          form: [
            { custom: "theme" },
            { name: "accent_first", label: "Accent first", helper: "Over the cards' own colours (modes, tiles)", selector: { boolean: {} } },
          ],
          summary: (c) => {
            const p = PALETTES.find(([id]) => id === c.palette)?.[1];
            return t(c.accent || c.palette === "custom" ? "Custom" : (p ?? "None"));
          },
        },
        { key: "background", title: "Background", guide: "weather", open: true, blocks: ["wallpaper"], summary: (c) => (houseOf(c.house) ? t(houseOf(c.house)!.label) : c.wallpaper ? String(c.wallpaper).split("/").pop()! : t("HA theme")) },
        { key: "glass", title: "Glass", open: true, blocks: ["looks", "levels"], summary: (c) => t(LOOK_NAMES[c.look ?? "liquid"] ?? c.look) },
        {
          key: "buttons",
          title: "Round buttons",
          form: [
            grid(
              { name: "round_button_size", label: "Round buttons", helper: "Every card's round button one size (px, default 40)", selector: { number: { min: 24, max: 64, step: 1, mode: "box", unit_of_measurement: "px" } } },
              { name: "round_button_primary_size", label: "Play / pause", helper: "The player's main button (px, default 48)", selector: { number: { min: 24, max: 80, step: 1, mode: "box", unit_of_measurement: "px" } } },
            ),
          ],
          summary: (c) => `${c.round_button_size ?? 40} / ${c.round_button_primary_size ?? 48} px`,
        },
        {
          key: "foreign",
          title: "Cards that are not glass",
          blocks: ["foreign", "popupTheme"],
          summary: (c) => {
            const n = foreignCards(c);
            return n ? `${n} ${t(n === 1 ? "card" : "cards")}` : t("None");
          },
        },
        {
          key: "advanced",
          title: "For advanced users",
          blocks: ["tuning"],
          form: [YAML("styles")],
          summary: (c) => setCount(c, ["styles"], {}, Object.keys(c.liquid ?? {}).length),
        },
      ],
    },
  ],
  tuning: {
    name: "liquid",
    title: "Liquid glass – tuning",
    fields: [
      ["edge_intensity", 0, 0.1, 0.005],
      ["rim_intensity", 0, 0.2, 0.005],
      ["base_intensity", 0, 0.05, 0.005],
      ["edge_distance", 0.05, 0.5, 0.01],
      ["rim_distance", 0.1, 2, 0.05],
      ["base_distance", 0.05, 0.3, 0.01],
      ["corner_boost", 0, 0.1, 0.005],
      ["ripple", 0, 0.5, 0.01],
      ["blur", 1, 15, 0.5],
      ["tint", 0, 1, 0.05],
      ["dispersion", 0, 0.6, 0.01],
      ["specular", 0, 1.5, 0.05],
      ["rim_light", 0, 1, 0.05],
      ["rim_width", 0.5, 6, 0.25],
    ],
  },
  cards: [
    { name: "header", title: "Header (top left)", hint: "Usually the date and name day." },
    { name: "top", title: "Top bar", hint: "Status chips and people next to the header." },
    { name: "left", title: "Left column", hint: "Clock, weather, calendar…" },
    { name: "main", title: "Main area", hint: "Mostly room cards." },
    {
      name: "overlay",
      grouped: true,
      title: "Floating items – navigation and pop-ups",
      hint: "Not part of the layout: the bottom navigation bar and pop-ups opened by a button linking to #name. The Tablet / Mobile badge says where an item is used.",
    },
  ],
};

export const graphSpec: EditorSpec = {
  parts: GRAPH_PARTS,
  defaults: { hours: 24, smoothing: 1, animations: true, animate_tabs: true },
  form: (c) => [
    {
      custom: "section",
      key: "sensors",
      title: "Sensors",
      secondary: (c.entities ?? []).length ? `${(c.entities ?? []).length}` : "",
      open: true,
      schema: [{ custom: "hint", text: "A tab each – one shown at a time." }, { custom: "list", list: "entities" }],
    },
    {
      custom: "section",
      key: "graph",
      title: "Graph",
      secondary: `${c.hours ?? 24} h`,
      schema: [
        grid({ name: "title", label: "Line under the name", helper: "Default: the sensor's own name", selector: { text: {} } }, { name: "hours", label: "Hours", selector: { number: { min: 1, max: 168, mode: "box", unit_of_measurement: "h" } } }),
        { name: "smoothing", label: "Smoothing", helper: "0 – every step as it was … 12 – very calm", selector: { number: { min: 0, max: 12, mode: "slider" } } },
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        { ...GLASS_FIELD, group: "Card" },
        ...part("Line", { ...COLOR_FIELD("color"), label: "Line colour", helper: "Default: the dashboard's accent; each sensor can have its own" }),
        ...part("Tabs", grid({ ...select("tabs_glass", [["", "Default"], ...MATERIALS]), label: "Tabs material" }, { ...COLOR_FIELD("tabs_color"), label: "Tabs colour" })),
        ...animationsPart(c, ...((c.entities ?? []).length > 1 ? [{ name: "animate_tabs", label: "The knob slides", helper: "To the tab picked", selector: { boolean: {} } }] : [])),
      ],
    },
    { custom: "section", key: "advanced", title: "Advanced", schema: [YAML("styles")] },
  ],
  lists: [
    {
      name: "entities",
      title: "Sensors (a tab each)",
      label: (l) => l.name ?? shortId(l.entity) ?? "Sensor",
      create: () => ({ entity: "" }),
      item: () => [
        { name: "entity", selector: { entity: { domain: "sensor" } } },
        grid({ name: "name", selector: { text: {} } }, { ...COLOR_FIELD("color"), label: "Line colour" }),
      ],
    },
  ],
};

export const scheduleSpec: EditorSpec = {
  parts: SCHEDULE_PARTS,
  defaults: { animations: true, animate_drag: true, animate_tabs: true, controls_in_header: true },
  form: (c) => [
    {
      custom: "section",
      key: "schedules",
      title: "Schedules",
      secondary: c.title ?? "",
      open: true,
      schema: [
        {
          custom: "hint",
          text: "Each schedule is a Home Assistant schedule helper with an automation that sets its thermostats. An administrator creates, edits and deletes them on the card itself: + for a new one, the sliders for the shown one's name and thermostats.",
        },
        { name: "title", label: "Title", helper: "Default: Weekly schedule", selector: { text: {} } },
        {
          ...select("orientation", [
            ["", "Horizontal: a row a day, the hours across (default)"],
            ["vertical", "Vertical: a column a day, the hours down (a phone)"],
          ]),
          label: "Week",
          helper: "For the phone alone: switch the preview to Mobile",
        },
        ...(c.orientation === "vertical"
          ? [
              {
                name: "visible_days",
                label: "Days in view",
                helper: "Fewer than 7: the rest scroll sideways. Default 7",
                selector: {
                  number: { min: 1, max: 7, step: 1, mode: "slider" },
                },
              },
              ...(Number(c.visible_days ?? 7) < 7
                ? [
                    {
                      name: "peek_day",
                      label: "The next day showing",
                      helper: "How much of it, % of a day. Default 35",
                      selector: {
                        number: {
                          min: 0,
                          max: 90,
                          step: 5,
                          unit_of_measurement: "%",
                          mode: "slider",
                        },
                      },
                    },
                  ]
                : []),
            ]
          : []),
        { name: "schedules", label: "Schedule helpers made elsewhere", helper: "Shown too, a tab each – never deleted here", selector: { entity: { domain: "schedule", multiple: true } } },
      ],
    },
    {
      custom: "section",
      key: "controls",
      title: "Controls",
      secondary: c.controls_in_header === false ? "Over the week" : "In the pop-up's header",
      schema: [
        {
          name: "controls_in_header",
          label: "In the pop-up's header",
          helper: "The schedules' tabs, undo, settings and + go up into the header of a glass pop-up (a pop-up header card) while the schedule is shown. Off – or without a header, or in a Bubble Card pop-up: they stay over the week",
          selector: { boolean: {} },
        },
      ],
    },
    {
      custom: "section",
      key: "modes",
      title: "Modes",
      secondary: ((c.modes ?? []) as { name?: string }[]).map((m) => m.name ?? "").filter(Boolean).join(" · ") || "Comfort · Eco · Away",
      schema: [
        { custom: "hint", text: "What an hour can be. A new schedule starts with these; each schedule keeps its own temperatures (set in the card's menu). The preset: the devices' own of that name is used when they have one." },
        { custom: "list", list: "modes" },
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        { ...GLASS_FIELD, group: "Card" },
        ...part(
          "Tabs",
          grid(
            { ...select("tabs_glass", [["", "Default"], ...MATERIALS]), label: "Material", helper: "Their material over the week – and in the pop-up's header when they go there (Controls)" },
            { ...COLOR_FIELD("tabs_color"), label: "Colour" },
          ),
        ),
        ...part("Blocks", { ...select("bars_glass", [["", "Default (liquid glass)"], ...MATERIALS]), label: "Material", helper: "Liquid glass over a glow of the mode's colour; another material: its look, the glow on it" }),
        ...animationsPart(
          c,
          { name: "animate_drag", label: "Blocks spring and melt", helper: "Dragged edges spring to the half hour and melt into a neighbour of the same mode", selector: { boolean: {} } },
          { name: "animate_tabs", label: "The knob slides", helper: "To the tab picked", selector: { boolean: {} } },
        ),
      ],
    },
    { custom: "section", key: "advanced", title: "Advanced", schema: [YAML("styles")] },
  ],
  lists: [
    {
      name: "modes",
      title: "Modes",
      label: (l) => l.name || l.id || "Mode",
      create: () => ({ id: "", name: "", temperature: 21 }),
      initial: () => DEFAULT_MODES.map((m) => ({ ...m })),
      item: () => [
        grid({ name: "name", label: "Name", selector: { text: {} } }, { name: "id", label: "Id", helper: "Kept in the schedule's blocks – don't change it once used", selector: { text: {} } }),
        grid(
          { name: "temperature", label: "Temperature", selector: { number: { min: 5, max: 30, step: 0.5, mode: "box", unit_of_measurement: "°" } } },
          { name: "preset", label: "Devices' preset", helper: "e.g. comfort, eco, sleep", selector: { text: {} } },
        ),
        grid({ name: "icon", selector: { icon: {} } }, { ...COLOR_FIELD("color"), label: "Colour" }),
      ],
    },
  ],
};

export const dividerSpec: EditorSpec = {
  parts: DIVIDER_PARTS,
  defaults: { width: "92%", thickness: 4, opacity: 0.55, margin: 8, line: true },
  form: (c) => {
    const perKind = !!c.secondary && typeof c.secondary === "object";
    return [
      {
        custom: "section",
        key: "heading",
        title: "Heading",
        secondary: [c.name ?? "", typeof c.secondary === "string" ? c.secondary : ""].filter(Boolean).join(" · ") || "Optional",
        open: true,
        schema: [
          { custom: "hint", text: "A heading in front of the line – a section of a card. Empty: just the line." },
          grid({ name: "name", label: "Name", selector: { text: {} } }, { name: "icon", label: "Icon", selector: { icon: {} } }),
          perKind
            ? { ...YAML("secondary"), label: "Second line per period", helper: "day: … · week: … · month: … · year: … – {period} is the one picked" }
            : { name: "secondary", label: "Second line", helper: "Quieter, under the name. {period}: the period picked on a period bar; {sensor.x}: an entity's state", selector: { text: {} } },
          {
            type: "expandable",
            name: "period",
            title: "Period bar",
            schema: [{ name: "group", label: "Period group", helper: "The period bar whose period {period} names. Empty: the default group", selector: { text: {} } }],
          },
        ],
      },
      {
        custom: "section",
        key: "line",
        title: "Line",
        secondary: c.line === false ? t("Off") : `${c.width ?? "92%"} · ${c.thickness ?? 4} px`,
        schema: [
          { name: "line", label: "Line", helper: "Off: only the heading", selector: { boolean: {} } },
          ...(c.line === false
            ? []
            : [
                grid(
                  { name: "width", label: "Length", helper: "e.g. 92% or 120px", selector: { text: {} } },
                  { name: "thickness", label: "Thickness", selector: { number: { min: 1, max: 12, mode: "box", unit_of_measurement: "px" } } },
                ),
                { name: "opacity", label: "Opacity", selector: { number: { min: 0, max: 1, step: 0.05, mode: "slider" } } },
              ]),
          { name: "margin", label: "Space above and below", helper: "On top of the panel's gap", selector: { number: { min: 0, max: 40, mode: "box", unit_of_measurement: "px" } } },
        ],
      },
      { custom: "section", key: "advanced", title: "Advanced", schema: [YAML("styles")] },
    ];
  },
};

/** what a machine's side panel (glass-device-panel) can have more: each a list of entities with a form */
const panelItem = (domain?: string[], more: Schema[] = []) => () => [
  { name: "entity", selector: { entity: domain ? { domain } : {} } },
  grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
  ...more,
];
const panelLabel = (fallback: string) => (x: Record<string, any>) => x.name || shortId(x.entity) || fallback;
export const PANEL_LISTS: ListSpec[] = [
  { name: "pills", title: "Values", icon: "mdi:numeric", hint: "A reading in a pill", label: panelLabel("Value"), create: () => ({ entity: "" }), item: panelItem() },
  {
    name: "charts",
    title: "Graphs",
    icon: "mdi:chart-line",
    hint: "A sensor's last hours",
    label: panelLabel("Graph"),
    create: () => ({ entity: "", hours: 24 }),
    item: panelItem(["sensor"], [
      grid({ name: "hours", label: "Hours", selector: { number: { min: 1, max: 168, mode: "box" } } }, { ...COLOR_FIELD("color"), label: "Colour" }),
      grid({ name: "min", label: "Floor", selector: { number: { mode: "box" } } }, { name: "max", label: "Top", selector: { number: { mode: "box" } } }),
    ]),
  },
  {
    name: "meters",
    title: "Gauges",
    icon: "mdi:gauge",
    hint: "A level that fills up",
    label: panelLabel("Gauge"),
    create: () => ({ entity: "", max: 100 }),
    item: panelItem(["sensor"], [{ name: "max", label: "Full at", selector: { number: { mode: "box" } } }]),
  },
  { name: "switches", title: "Switches", icon: "mdi:toggle-switch-outline", hint: "On / off", label: panelLabel("Switch"), create: () => ({ entity: "" }), item: panelItem(["switch", "input_boolean", "light", "fan"]) },
  {
    name: "buttons",
    title: "Buttons",
    icon: "mdi:gesture-tap-button",
    hint: "Press once – a script, a scene",
    label: panelLabel("Button"),
    create: () => ({ entity: "" }),
    item: () => [
      { name: "entity", helper: "A button, script or scene to press – or an action below", selector: { entity: { domain: ["button", "input_button", "script", "scene", "automation"] } } },
      grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
      { name: "action", label: "Action", selector: { ui_action: {} } },
      grid({ name: "close", label: "Then close the sidebar", selector: { boolean: {} } }, { name: "open_sidebar", label: "Open the sidebar", helper: "Its id", selector: { text: {} } }),
    ],
  },
  {
    name: "footer",
    title: "Footer",
    icon: "mdi:dock-bottom",
    hint: "Buttons that stay at the bottom",
    label: panelLabel("Button"),
    create: () => ({ entity: "" }),
    item: () => [
      { name: "entity", helper: "A button, script or scene to press – or an action below", selector: { entity: { domain: ["button", "input_button", "script", "scene", "automation"] } } },
      grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
      { name: "action", label: "Action", selector: { ui_action: {} } },
      grid({ name: "close", label: "Then close the sidebar", selector: { boolean: {} } }, { name: "open_sidebar", label: "Open the sidebar", helper: "Its id", selector: { text: {} } }),
    ],
  },
  { name: "selects", title: "Choices", icon: "mdi:format-list-bulleted", hint: "A mode or program as chips", label: panelLabel("Choice"), create: () => ({ entity: "" }), item: panelItem(["select", "input_select"]) },
  { name: "numbers", title: "Numbers", icon: "mdi:plus-minus-variant", hint: "A setting with − / +", label: panelLabel("Number"), create: () => ({ entity: "" }), item: panelItem(["number", "input_number"]) },
];

/** a Home Connect appliance's programs, their options and start: one row of its sidebar */
export const PROGRAMS_LIST: ListSpec = {
  name: "programs",
  title: "Programs",
  icon: "mdi:format-list-checks",
  hint: "The appliance's programs, their options and start",
  label: (x) => x.name || "Programs",
  create: () => ({ name: "Programs" }),
  item: () => [grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } })],
};

const KINDS: [string, string][] = [
  ["coffee", "Coffee machine"],
  ["dishwasher", "Dishwasher"],
  ["washer", "Washer"],
  ["dryer", "Dryer"],
  ["oven", "Oven"],
  ["vacuum", "Vacuum"],
  ["mower", "Mower"],
  ["computer", "Computer"],
  ["purifier", "Air purifier"],
  ["speaker", "Speaker"],
  ["heat_pump", "Heat pump"],
  ["aircon", "Air conditioner"],
];

/** a tile's saved places on the bar (a desk's heights) and a light's scenes in its panel: lists with a form */
const TILE_LISTS: ListSpec[] = [
  {
    name: "bar_buttons",
    title: "Buttons on the bar",
    label: (e) => e.name ?? shortId(e.entity) ?? "Entity",
    create: () => ({ entity: "" }),
    // as a room card's buttons – without what only a room has (a washer's run, a count of lights, a label under it)
    item: (e) => roomButton(e).filter((x) => !["washer", "count", "label"].includes(String((x as { name?: string }).name))),
  },
  {
    name: "presets",
    title: "Saved positions",
    label: (x) => x.name || String(x.value ?? "") || "Position",
    create: () => ({ name: "", value: 0 }),
    item: () => [
      grid({ name: "name", selector: { text: {} } }, { name: "value", label: "Value", helper: "In the device's units (cm, %…)", selector: { number: { mode: "box", step: 0.1 } } }),
      { name: "icon", selector: { icon: {} } },
    ],
  },
  {
    name: "scenes",
    title: "Scenes",
    label: (x) => x.name || shortId(x.entity) || "Scene",
    create: () => ({ entity: "" }),
    item: () => [
      { name: "entity", selector: { entity: { domain: "scene" } } },
      grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
      { name: "image", label: "Picture", helper: "Instead of the icon: an image URL", selector: { text: {} } },
    ],
  },
];

/** a tile's sizes and an appliance's views, as pictures (the room card's layouts) */
const TILE_SIZES = [
  { group: "Tile", value: "large", label: "Picture – a picture and a bar", rows: [["n", "n"], ["p", "p"], ["s", "b"]] },
  { group: "Tile", value: "small", label: "Compact – an icon, the name and its value", rows: [["p", "n", "n"], ["s", "s", "s"]] },
];
const APPLIANCE_VIEWS = [
  { group: "Shown as", value: "bar", label: "Bar – a bar of glass, its drawer under it", rows: [["p", "n", "n", "b"]] },
  { group: "Shown as", value: "tile", label: "Tile – its picture and a bar", rows: [["n", "n"], ["p", "p"], ["s", "b"]] },
];

const SIDEBAR_LISTS = ["pills", "charts", "meters", "switches", "buttons", "selects", "numbers"];
/** a large tile with its bar: the round button is there */
const hasRound = (c: Record<string, any>) => {
  const d = String(c.entity ?? "").split(".")[0];
  return (c.size === "large" || (c.size !== "small" && !!c.image)) && c.show_bar !== false && d !== "climate" && d !== "water_heater";
};
/** the round button as the card does it, written in: what is set, else what fits the device (core/round-job) */
function concreteButton(c: Record<string, any>, hass: { states: Record<string, any> } | undefined, o: { panel?: boolean; machine?: boolean; own?: string } = {}) {
  if (c.button !== undefined && c.button !== "auto") return c;
  if (!hasRound(c) || !c.entity) return c;
  const panel = !!o.panel || !!c.panel || SIDEBAR_LISTS.some((k) => (c[k] ?? []).length) || String(c.entity).startsWith("light.");
  return { ...c, button: o.own ?? autoRound(c, hass?.states[c.entity], { panel, machine: o.machine }) };
}
/** what a tile's sidebar shows now: its own card, a machine's (an appliance's), its lists, or a light's settings */
function sidebarCard(c: Record<string, any>): { card?: Record<string, unknown>; light?: { entity: string; scenes?: unknown[] } } {
  if (c.panel) return { card: c.panel };
  if (c.__sidebar) return { card: c.__sidebar };
  const lists = SIDEBAR_LISTS.filter((k) => (c[k] ?? []).length);
  if (lists.length) return { card: { type: "custom:glass-device-panel", ...Object.fromEntries(lists.map((k) => [k, c[k]])) } };
  if (String(c.entity ?? "").startsWith("light.")) return { light: { entity: c.entity, scenes: c.scenes } };
  return {};
}
const ROUND_LABELS: Record<RoundJob, string> = {
  sidebar: "Sidebar",
  power: "Power",
  play_pause: "Play / pause",
  run: "Pause / resume",
  clean: "Start / back to the dock",
  open_close: "Open / close",
  slats: "Position / slats",
  dialog: "Device details",
  action: "My own action",
  none: "None",
};

export const tileSpec: EditorSpec = {
  parts: TILE_PARTS,
  lists: [...TILE_LISTS, ...PANEL_LISTS],
  defaults: { size: "auto", ink: "auto", show_toggle: true, drag_level: true, show_bar: true, image_mode: "cutout", bar_style: "full", effect: "auto", progress_style: "bar", tap_opens: "toggle" },
  // the round button shown as the card does it – the one it has, not "automatic"
  normalize: (c, hass) => concreteButton(c, hass),
  form: (c, hass) => {
    const d = String(c.entity ?? "").split(".")[0];
    // what the tile is: large (a picture and a bar) or small (an icon and the name)
    const large = c.size === "large" || (c.size !== "small" && !!c.image);
    const cover = large && !!c.image && c.image_mode === "cover";
    const readOnly = d === "sensor" || d === "binary_sensor";
    const climate = d === "climate" || d === "water_heater";
    const bar = large && c.show_bar !== false;
    // the bar's round button: none on a thermostat (its − / + instead) or when switched off
    const button = bar && !climate && c.button !== false && c.button !== "none";
    const toggle = !readOnly && c.show_toggle !== false;
    // glass-appliance (view: tile) hands its own Device section (__device) and its panel's lists (__sidebar);
    // a machine's run (progress, time left, battery) is in its slots (__machine)
    const inAppliance = !!c.__appliance;
    const machineRun = !!c.__machine;
    const prog = !!c.progress || machineRun;
    const pStyle = c.progress_style ?? "bar";
    const ring = large && prog && pStyle !== "bar";
    const mat = (key: string, label: string, def = "Default") => ({ ...select(key, [["", def], ...MATERIALS]), label });
    const section = (key: string, title: string, schema: Schema[], open = false, secondary?: string) => ({ custom: "section", key, title, open, ...(secondary ? { secondary } : {}), schema });
    const btnKind = typeof c.button === "object" && c.button ? (c.button.play_pause ? "play_pause" : "action") : c.button === false ? "none" : (c.button ?? "auto");
    const btnCount = (c.bar_buttons ?? []).length;
    const imgName = c.image ? String(c.image).split("/").pop()!.split("?")[0] : "";
    const sizeNow = large ? "large" : "small";
    // what its level is (the bar slides it, a drag across the small tile sets it): none for a device without one
    const levelWord = ({ light: "brightness", media_player: "volume", fan: "speed", cover: "position", number: "its value", input_number: "its value" } as Record<string, string>)[d] ?? "";
    const levelTitle = ({ light: "Brightness", media_player: "Volume", fan: "Speed", cover: "Position", number: "Value", input_number: "Value" } as Record<string, string>)[d] ?? "";
    const levelDrag = d === "light" || d === "media_player" || d === "cover";
    const valueSet = !!c.value;
    return [
      // what it is: its entity, its name and icon – as a room card's "Room"
      section(
        "device",
        "Device",
        [
          // an appliance (a kind of its own) is the appliance card's – its Device section comes from there
          ...(inAppliance ? (c.__device as Schema[]) : [{ name: "entity", selector: { entity: {} } }]),
          grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
          ...(inAppliance ? ((c.__slots as Schema[]) ?? []) : []),
        ],
        true,
      ),
      // how it looks: pictures to pick from (an appliance's bar or tile, a tile's size), then the bar's form – as a room card's "Layout"
      section(
        "layout",
        "Layout",
        [
          ...((c.__layout as Schema[]) ?? []),
          { custom: "tiles", name: "size", default: sizeNow, options: TILE_SIZES },
          ...(large && !climate
            ? [
                grid(
                  { ...select("bar_style", [["full", "One bar"], ["split", "Bar and button apart"]]), label: "Bar" },
                  { name: "show_bar", label: "Show the bar", selector: { boolean: {} } },
                ),
              ]
            : []),
          ...(readOnly ? [] : [{ name: "show_toggle", label: "On / off switch", helper: "In the top right corner", selector: { boolean: {} } }]),
          { name: "active", label: "Lit when", helper: "A condition – empty: by the device's state. A scene lit while it is the last one run: last_of: [scene.relax, scene.read]", selector: { object: {} } },
        ],
        true,
        (inAppliance ? `${t(c.view === "tile" ? "Tile" : "Bar")} · ` : "") + t(large ? "Picture" : "Compact"),
      ),
      // the bar's buttons: its round one and any of your own – as a room card's "Buttons"
      ...(bar && !climate
        ? [
            section(
              "buttons",
              "Buttons",
              [
                {
                  ...select(
                    "button",
                    [...new Set([...roundJobs(c, c.entity ? hass?.states[c.entity] : undefined, machineRun), btnKind as RoundJob])].filter((j) => j !== ("auto" as RoundJob)).map((j) => [j, ROUND_LABELS[j] ?? j] as [string, string]),
                  ),
                  label: "Round button",
                  helper: "At the bar's end",
                },
                ...(btnKind === "action" ? [grid({ name: "button_icon", label: "Button icon", selector: { icon: {} } }, {}), { name: "button_action", label: "Button action", selector: { ui_action: {} } }] : []),
                ...(c.progress && !machineRun && button ? [{ name: "pause_action", label: "Round button while running", helper: "Default: toggles the pause entity", selector: { ui_action: {} } }] : []),
                { custom: "list", list: "bar_buttons" },
              ],
              true,
              btnCount ? `${btnCount} + 1` : "",
            ),
          ]
        : []),
      // its picture (or values in its place) – as a room card's "Photo"
      ...(c.size === "small"
        ? []
        : [
            section(
              "photo",
              "Photo",
              [
                { name: "image", label: "Picture", helper: "Image URL, e.g. /local/devices/my-device.png – for a cut-out a PNG with a transparent background, the device seen from the front", selector: { text: {} } },
                ...(large && c.image
                  ? [
                      {
                        ...select("image_mode", [
                          ["cutout", "Cut out – the device on the tile's colour, with a shadow"],
                          ["cover", "Full photo – fills the tile, glass over it"],
                        ]),
                        label: "Picture style",
                      },
                      ...(cover ? [{ name: "image_position", label: "Photo focus", helper: "The part of the photo kept visible: center (default), left, 30% 40%…", selector: { text: {} } }] : []),
                      ...(!cover ? [{ name: "image_scale", label: "Picture size", helper: "1 = as it fits; 1.2 = a fifth larger", selector: { number: { min: 0.5, max: 2, step: 0.05, mode: "box" } } }] : []),
                      {
                        ...select("image_color", [
                          ["active", "Coloured when on, grey when off"],
                          ["always", "Always coloured"],
                        ]),
                        label: "Picture colour",
                      },
                    ]
                  : []),
                ...(c.image
                  ? []
                  : [
                      {
                        name: "stats",
                        label: "Values instead of the picture",
                        helper: large ? "Entities shown big where the picture would be (e.g. two temperatures)" : "Entities shown where the icon would be",
                        selector: { entity: { multiple: true } },
                      },
                    ]),
              ],
              !!c.image,
              imgName || "Instead of the icon",
            ),
          ]),
      // its level (a lamp's brightness, a speaker's volume…): what sets it – the large tile's bar, a drag across the small one
      ...(levelWord && !machineRun
        ? [
            section(
              "level",
              "Level",
              [
                {
                  custom: "hint",
                  text: (large
                    ? bar
                      ? valueSet
                        ? t("The bar shows another entity – it doesn't set the {0}.")
                        : t("Drag the bar to set the {0}.")
                      : t("The bar is hidden – the {0} is set in the sidebar.")
                    : levelDrag && c.drag_level !== false
                      ? t("Drag across the tile to set the {0}.")
                      : t("Set the {0} in the sidebar.")
                  ).replace("{0}", t(levelWord)),
                },
                ...(!large && levelDrag ? [{ name: "drag_level", label: "Drag sets the level", helper: "Off: the tile only switches", selector: { boolean: {} } }] : []),
                ...((bar || !large) && !c.progress && !c.__hasValue ? [{ name: "value", label: large ? "The bar shows" : "The corner shows", helper: "Another entity instead", selector: { entity: {} } }] : []),
                ...(bar && !inAppliance && !valueSet ? [{ custom: "list", list: "presets" }] : []),
              ],
              false,
              levelTitle,
            ),
          ]
        : []),
      // a run it goes through (a dishwasher's, an oven's): a sensor with the percent done – both sizes; an
      // appliance's machine finds its own (its slots, in the Device section)
      ...(machineRun || climate || inAppliance
        ? []
        : [
            section(
              "progress",
              "Progress",
              [
                { name: "progress", label: "Progress (%)", helper: "Percent done", selector: { entity: { domain: ["sensor", "number", "input_number"] } } },
                ...(c.progress
                  ? [
                      grid(
                        { name: "remaining", label: "Time left", helper: "Time left or the end time", selector: { entity: {} } },
                        { name: "pause_entity", label: "Paused when on", helper: "On while paused", selector: { entity: {} } },
                      ),
                      ...(large ? [{ name: "program", label: "Text under the %", helper: "Default: the device's state", selector: { text: {} } }] : []),
                      ...(large
                        ? [
                            {
                              ...select("progress_style", [
                                ["bar", "In the bar – the picture stays"],
                                ["ring", "A ring in place of the picture"],
                                ["both", "Ring and bar"],
                              ]),
                              label: "Show progress",
                            },
                          ]
                        : []),
                      PROGRESS_OVERLAY,
                      ...PRIMARY(c),
                    ]
                  : []),
              ],
              !!c.progress,
              c.progress ? "On" : "Optional",
            ),
          ]),
      // the words under the name, a reading on the bar of a device without a level of its own
      section(
        "status",
        "Status line",
        [
          ...(large ? [{ name: "label", label: "Text under the name", selector: { text: {} } }] : []),
          ...(large && !c.label ? [{ name: "show_state", label: "State under the name", helper: "When no text is set – e.g. On, Open, Running", selector: { boolean: {} } }] : []),
          ...(!levelWord && !c.__hasValue && !(prog && pStyle !== "ring") && (bar || !large)
            ? [{ name: "value", label: large ? "The bar shows" : "The corner shows", helper: climate ? "Another entity instead of the set temperature" : "Another entity instead of its state", selector: { entity: {} } }]
            : []),
          ...(d === "vacuum" && !machineRun ? [{ name: "battery", label: "Battery", helper: "Only when the device doesn't report its battery itself", selector: { entity: {} } }] : []),
          // the status light of old: a bar button does it now (a problem sensor, lit in its colour)
          ...(c.status && !machineRun && !c.__hasValue
            ? [
                { name: "status", label: "Status light", helper: "A problem or connectivity sensor – a dot with All good / Problem / Offline in the button's place", selector: { entity: {} } },
                { name: "status_icon", label: "Status icon", selector: { icon: {} } },
              ]
            : []),
        ],
      ),
      // its colours and motion
      section("look", "Colours and motion", [
        { ...COLOR_FIELD("color"), label: "Colour when on", helper: "Default: the dashboard's accent, else by the device type" },
        ...(cover
          ? []
          : [
              {
                ...select("tile_color", [
                  ["active", "Coloured when on, the card's surface when off"],
                  ["always", "Always coloured"],
                ]),
                label: "Tile colour",
              },
            ]),
        {
          ...select("ink", [
            ["auto", "Automatic – by the colour or the photo"],
            ["light", "Light"],
            ["dark", "Dark"],
          ]),
          label: "Text and icon colour",
        },
        ...(large
          ? [
              {
                ...select("effect", [
                  ["auto", "Automatic – by the device type"],
                  ["none", "None"],
                  ["waves", "Sound waves"],
                  ["air", "Air flow"],
                  ["steam", "Steam"],
                  ["dust", "Dust streaks"],
                  ["edge", "Light along the edge"],
                  ...(d === "cover" ? [["window", "A blind in its window"]] : []),
                ] as [string, string][]),
                label: "Animation while running",
              },
              ...(cover && c.effect !== "none" ? [{ name: "effect_position", label: "Animation position", helper: "Where the device stands on the photo: 78% 55%… (default: the middle)", selector: { text: {} } }] : []),
            ]
          : []),
      ]),
      // the sidebar from the right: what is in it; it opens by itself (the round button, a small tile's tap)
      section(
        "sidebar",
        "Sidebar",
        [
          ...((c.__sidebarHead as Schema[] | undefined) ?? [{ custom: "hint", text: c.panel ? "Shows a card of your own – change it in the code editor ({})." : "Opens a sidebar with additional information." }]),
          ...(d === "light" && !inAppliance && !c.panel ? [{ custom: "list", list: "scenes" }] : []),
          ...(c.panel || d === "light" ? [] : [{ custom: "picks", lists: [...(c.programs ? ["programs"] : []), ...PANEL_LISTS.map((l) => l.name)], add: "+ Add to the sidebar", sidebar: true }]),
          ...((c.__sidebarTail as Schema[] | undefined) ?? []),
          { custom: "sidebar", ...sidebarCard(c) },
          ...(large ? [{ ...select("tap_opens", [["toggle", d === "light" ? "Switches the light" : "Switches it"], ["panel", "Opens the sidebar too"]]), label: "A tap on the tile" }] : []),
          { name: "panel_title", label: "Sidebar title", helper: "Default: the name", selector: { text: {} } },
        ],
        false,
        "Optional",
      ),
      section("actions", "Actions", actionFields(c)),
      // the parts' materials: in the card's Appearance (each part's group; the card's glass the editor adds)
      ...(bar ? part("Bar", grid({ ...mat("bar_glass", "Bar material"), helper: "Default: liquid glass (WebGL)" }, { ...COLOR_FIELD("bar_color"), label: "Bar colour", helper: "Tints a CSS material" })) : []),
      ...(bar && (button || climate)
        ? part(
            "Round button",
            grid(
              { ...mat("button_glass", climate ? "− / + buttons material" : "Round button material"), helper: c.bar_style === "split" && !climate ? "Default: the bar's" : "Default: a light fill in the bar" },
              { ...COLOR_FIELD("button_color"), label: "Button colour", helper: "Tints a CSS material" },
            ),
          )
        : []),
      ...(ring
        ? part(
            "Ring",
            grid(
              { ...mat("ring_glass", "Ring disc material", cover ? "Default" : "None"), helper: cover ? "Default: the bar's" : "A disc of glass under the ring" },
              { ...COLOR_FIELD("ring_color"), label: "Ring disc colour", helper: "Tints a CSS material" },
            ),
            { ...COLOR_FIELD("ring_arc_color"), label: "Ring arc colour", helper: "Default: the dashboard's accent, with a light gradient" },
          )
        : []),
      ...(!large && !c.stats?.length ? part("Icon", grid(mat("icon_glass", "Icon disc material", "Default (faint)"), { ...COLOR_FIELD("icon_color"), label: "Icon disc colour" })) : []),
      ...(toggle ? part("Switch", grid({ ...mat("toggle_glass", "Switch material"), helper: "Default: liquid glass (WebGL)" }, { ...COLOR_FIELD("toggle_color"), label: "Switch colour", helper: "Tints a CSS material" })) : []),
    ];
  },
};

export const calendarSpec: EditorSpec = {
  credits: [ATOMIC_CALENDAR],
  parts: CALENDAR_PARTS,
  defaults: { days: 5, max_events: 6, show_location: false, show_title: false, hide_empty: false, tap_opens: "glass" },
  form: [
    grid(
      { name: "days", selector: { number: { min: 1, max: 31, mode: "box" } } },
      { name: "max_events", selector: { number: { min: 1, max: 30, mode: "box" } } },
    ),
    grid({ name: "show_location", selector: { boolean: {} } }, { name: "hide_empty", selector: { boolean: {} } }),
    { name: "fit", selector: { boolean: {} } },
    grid({ name: "show_title", selector: { boolean: {} } }, { name: "title", selector: { text: {} } }),
    {
      ...select("tap_opens", [
        ["glass", "Glass full calendar – add, edit and drag events"],
        ["ha", "Home Assistant's calendar"],
      ]),
      label: "A tap opens",
    },
    expandable("Actions and advanced", [{ name: "tap_action", selector: { ui_action: {} } }, GLASS_FIELD, YAML("styles")]),
  ],
  lists: [
    {
      name: "calendars",
      title: "Calendars",
      guide: "calendar",
      label: (l) => l.name ?? shortId(l.entity) ?? "Calendar",
      create: () => ({ entity: "" }),
      item: () => [{ name: "entity", selector: { entity: { domain: "calendar" } } }, COLOR_FIELD()],
    },
  ],
};

const VIEW_OPTIONS = [
  ["month", "Month"],
  ["week", "Week"],
  ["day", "Day"],
  ["agenda", "Agenda"],
].map(([value, label]) => ({ value, label }));

export const calendarViewSpec: EditorSpec = {
  parts: CALENDAR_VIEW_PARTS,
  defaults: { image: "months", hemisphere: "auto", agenda_days: 30, close: true, weekends: "tint", views: ["month", "week", "day", "agenda"], phone_views: ["day", "agenda"] },
  form: (c) => [
    {
      custom: "section",
      key: "view",
      title: "What it shows",
      open: true,
      schema: [
        { custom: "hint", text: "Your calendars in full: a month, a week, a day or the agenda. Without calendars listed below it shows every calendar of Home Assistant. The Calendar card opens it with a tap." },
        { custom: "list", list: "calendars" },
        {
          ...select("view", [
            ["", "Default (week; a phone: day)"],
            ["month", "Month"],
            ["week", "Week"],
            ["day", "Day"],
            ["agenda", "Agenda"],
          ]),
          label: "Starts with",
        },
        {
          name: "views",
          label: "Views on a tablet / computer",
          helper: "Default all four",
          selector: { select: { multiple: true, mode: "list", options: VIEW_OPTIONS } },
        },
        {
          name: "phone_views",
          label: "Views on a phone",
          helper: "Default Day and Agenda – a month doesn't fit a phone",
          selector: { select: { multiple: true, mode: "list", options: VIEW_OPTIONS } },
        },
        {
          ...select("weekends", [
            ["tint", "Shaded"],
            ["plain", "Like other days"],
            ["hide", "Hidden – the week and the month without them"],
          ]),
          label: "Weekends",
        },
        { name: "days_off", label: "Days off", helper: "Calendars whose all-day events tint their day instead of showing as events – public holidays, your vacation", selector: { entity: { domain: "calendar", multiple: true } } },
        { name: "agenda_days", label: "Agenda: days ahead", selector: { number: { min: 7, max: 120, mode: "box" } } },
        { name: "height", label: "Height on the dashboard", helper: "Default 640px", selector: { text: {} } },
        { name: "controls_in_header", label: "Views in the pop-up's header", helper: "In a pop-up with a glass header: Month, Week, Day and Agenda in the header instead of over the photo", selector: { boolean: {} } },
        { name: "calendars_in_header", label: "Calendars in the pop-up's header", helper: "Show and hide the calendars from the header", selector: { boolean: {} } },
        ...(c.calendars_in_header
          ? [
              {
                ...select("calendars_style", [
                  ["", "A button each – on a phone over the photo"],
                  ["dropdown", "One drop-down with checkboxes, on a phone too"],
                ]),
                label: "Calendars in the header as",
              },
            ]
          : []),
        { name: "close", label: "Close button in a pop-up", helper: "In a Bubble Card pop-up: ✕ closes the pop-up", selector: { boolean: {} } },
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...part(
          "Background",
          {
            ...select("image", [
              ["months", "A photo for each month"],
              ["glass:hills-day", "One for all: Hills"],
              ["glass:green-hills-day", "One for all: Green hills"],
              ["glass:dunes-day", "One for all: Dunes"],
              ["glass:sea-day", "One for all: Sea"],
              ["glass:pastel-waves-day", "One for all: Pastel waves"],
              ["glass:grey-waves-day", "One for all: Grey waves"],
              ["glass:steel-waves-day", "One for all: Steel waves"],
              ["custom", "One for all: a picture of your own"],
            ]),
            label: "Picture",
          },
          ...(c.image === "custom" ? [{ name: "image_url", label: "Your picture", helper: "/local/photo.jpg (a file in config/www) or https://…", selector: { text: {} } }] : []),
          ...(c.image === "months" || !c.image
            ? [
                {
                  ...select("hemisphere", [
                    ["auto", "By Home Assistant's location"],
                    ["north", "Northern"],
                    ["south", "Southern"],
                  ]),
                  label: "Hemisphere",
                  helper: "Which photos fit the season: July is summer in the north, winter in the south",
                },
              ]
            : []),
          {
            type: "expandable",
            name: "images",
            title: "A picture of your own for some months",
            schema: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((m, i) => ({
              name: String(i + 1),
              label: m,
              selector: { text: {} },
            })),
          },
        ),
        ...part(
          "Header",
          grid({ ...select("controls_glass", [["", "Default"], ...MATERIALS]), label: "Switches' material" }, { ...COLOR_FIELD("controls_color"), label: "Their colour" }),
          { ...COLOR_FIELD("picked_color"), label: "The picked one", helper: "Default dark grey (sunk in at night)" },
        ),
        ...part(
          "Calendar",
          grid({ ...select("panel_glass", [["", "Default"], ...MATERIALS]), label: "Material" }, { ...COLOR_FIELD("panel_color"), label: "Colour" }),
          { ...COLOR_FIELD("today_color"), label: "Today", helper: "The date's circle and the line at the time now (default red)" },
        ),
        ...part(
          "Detail",
          grid({ ...select("sheet_glass", [["", "As the calendar"], ...MATERIALS]), label: "Material" }, { ...COLOR_FIELD("sheet_color"), label: "Colour" }),
          { custom: "hint", text: "An event's detail and the form that adds or changes one" },
        ),
      ],
    },
  ],
  lists: [
    {
      name: "calendars",
      title: "Calendars",
      guide: "calendar",
      label: (l) => l.name ?? shortId(l.entity) ?? "Calendar",
      create: () => ({ entity: "" }),
      item: () => [{ name: "entity", selector: { entity: { domain: "calendar" } } }, { name: "name", selector: { text: {} } }, COLOR_FIELD()],
    },
  ],
};

export const radarSpec: EditorSpec = {
  parts: RADAR_PARTS,
  defaults: {
    zoom: 7,
    frames: 7,
    style: "satellite",
    satellite: true,
    radar: true,
    labels: true,
    marker: true,
    autoplay: false,
    show_forecast: true,
    radar_provider: "rainviewer",
    map_provider: "esri",
  },
  form: (c) => [
    {
      custom: "section",
      key: "map",
      title: "Map",
      open: true,
      schema: [
        select("style", [
          ["satellite", "Satellite picture (real colours)"],
          ["clouds", "Clouds by density on a dark map"],
          ["rain", "Precipitation only on a dark map"],
        ]),
        grid({ name: "zoom", selector: { number: { min: 3, max: 10, mode: "box" } } }, { name: "height", selector: { number: { min: 120, max: 900, mode: "box", unit_of_measurement: "px" } } }),
        { name: "title", selector: { text: {} } },
        grid({ name: "satellite", selector: { boolean: {} } }, { name: "radar", selector: { boolean: {} } }),
        grid({ name: "labels", selector: { boolean: {} } }, { name: "borders", label: "Country borders", selector: { boolean: {} } }),
        {
          ...select("radar_color", [
            ["2", "Universal blue"],
            ["1", "Original"],
            ["0", "Black and white"],
            ["3", "TITAN"],
            ["4", "The Weather Channel"],
            ["5", "Meteored"],
            ["6", "NEXRAD"],
            ["7", "Rainbow"],
            ["8", "Dark Sky"],
          ]),
          label: "Radar colours (RainViewer)",
        },
      ],
    },
    {
      custom: "section",
      key: "providers",
      title: "Providers",
      schema: [
        { custom: "hint", text: "The satellite is EUMETSAT, the forecast DWD ICON-EU. DWD radar covers Germany and its borders only." },
        grid(
          {
            ...select("radar_provider", [
              ["rainviewer", "RainViewer (worldwide)"],
              ["dwd", "DWD (Germany and its borders)"],
            ]),
            label: "Radar provider",
          },
          {
            ...select("map_provider", [
              ["esri", "Esri (grey)"],
              ["carto", "CARTO (clean)"],
              ["osm", "OpenStreetMap (in colour)"],
            ]),
            label: "Map provider",
          },
        ),
      ],
    },
    {
      custom: "section",
      key: "animation",
      title: "Animation and forecast",
      schema: [
        grid({ name: "frames", selector: { number: { min: 1, max: 13, mode: "box" } } }, { name: "speed", selector: { number: { min: 250, max: 3000, mode: "box", unit_of_measurement: "ms" } } }),
        grid({ name: "autoplay", selector: { boolean: {} } }, { name: "show_forecast", label: "Show the forecast", selector: { boolean: {} } }),
        ...(c.show_forecast === false ? [] : [{ name: "forecast", label: "Forecast hours", selector: { number: { min: 0, max: 12, mode: "box", unit_of_measurement: "h" } } }]),
        { name: "satellite_delay", selector: { number: { min: 0, max: 120, mode: "box", unit_of_measurement: "min" } } },
      ],
    },
    {
      custom: "section",
      key: "place",
      title: "Place",
      schema: [
        { custom: "hint", text: "Empty = home from Home Assistant." },
        grid({ name: "latitude", selector: { number: { step: "any", mode: "box" } } }, { name: "longitude", selector: { number: { step: "any", mode: "box" } } }),
        { name: "marker", selector: { boolean: {} } },
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        { ...GLASS_FIELD, group: "Card" },
        ...part("Controls", grid({ ...select("controls_glass", [["", "Default"], ...MATERIALS]), label: "Controls material" }, { ...COLOR_FIELD("controls_color"), label: "Controls colour" })),
        ...part("Controls", grid({ ...select("play_glass", [["", "Default"], ...MATERIALS]), label: "Play button material" }, { ...COLOR_FIELD("play_color"), label: "Play button colour" })),
        ...part("Controls", grid({ ...select("tab_glass", [["", "Default"], ...MATERIALS]), label: "Chosen tab material" }, { ...COLOR_FIELD("tab_color"), label: "Chosen tab colour" })),
        ...part("Timeline", { ...COLOR_FIELD("timeline_color"), label: "Timeline colour" }),
        ...part("Radar", { name: "radar_opacity", selector: { number: { min: 0.2, max: 1, step: 0.05, mode: "slider" } } }),
        ...part("Home marker", { ...COLOR_FIELD("marker_color"), label: "Marker colour" }),
      ],
    },
    { custom: "section", key: "advanced", title: "Advanced", schema: [YAML("styles")] },
  ],
};

export const airQualitySpec: EditorSpec = {
  sidebarSections: ["sensor", "pollutants", "limits"],
  parts: AIR_QUALITY_PARTS,
  defaults: { image_color: "active", image_fade: true, edge_fade: true, name_backdrop: true, level_style: "dot", layout: "tiles", show_icon: true, animations: true, animate_scene: true, animate_rings: true },
  form: (c) => {
    const layout = c.layout ?? "tiles";
    const tiles = layout === "tiles";
    const scene = tiles && !c.image && !(c.images ?? []).length;
    return [
      {
        custom: "section",
        key: "sensor",
        title: "Sensor",
        open: true,
        schema: [
          { name: "entity", selector: { entity: { domain: "sensor" } } },
          {
            ...select("layout", [
              ["tiles", "Picture and tiles"],
              ["bar", "Bar – a room's CO₂"],
              ["radial", "Rings – a ring per pollutant round the index"],
            ]),
            label: "Layout",
          },
          tiles
            ? grid({ name: "name", label: "Name", selector: { text: {} } }, { name: "title", label: "Heading", helper: "Over the tiles", selector: { text: {} } })
            : layout === "bar"
              ? grid({ name: "name", label: "Name", selector: { text: {} } }, { name: "icon", label: "Icon", helper: "Default: CO₂ or an air filter", selector: { icon: {} } })
              : { name: "name", label: "Name", selector: { text: {} } },
          ...(layout === "bar" ? [{ name: "show_icon", label: "Show the icon", helper: "Off: a low card – the name, the level and the bar", selector: { boolean: {} } }] : []),
        ],
      },
      ...(layout === "bar"
        ? []
        : [
            {
              custom: "section",
              key: "pollutants",
              title: "Pollutants",
              secondary: (c.pollutants ?? []).length ? "" : "Automatic",
              schema: [{ custom: "hint", text: layout === "radial" ? "A ring each. Empty = the other sensors of the same device." : "Empty = the other sensors of the same device." }, { custom: "list", list: "pollutants" }],
            },
          ]),
      ...(tiles
        ? [
            {
              custom: "section",
              key: "images",
              title: "Pictures",
              secondary: c.image || (c.images ?? []).length ? "" : "Animated landscape",
              schema: [
                { custom: "hint", text: "Empty = an animated landscape for each level. One picture for all, or six (good … hazardous) in YAML." },
                { name: "image", selector: { text: {} } },
                YAML("images"),
                {
                  ...select("image_color", [
                    ["active", "Grey while the air is fine"],
                    ["always", "Always in colour"],
                    ["never", "Always grey"],
                  ]),
                  label: "Picture in colour",
                },
              ],
            },
          ]
        : []),
      {
        custom: "section",
        key: "limits",
        title: "Levels",
        schema: [
          { custom: "hint", text: "Upper bounds of the first five levels, e.g. 50, 100, 150, 200, 300 (US EPA AQI, the default)." },
          { name: "limits", selector: { text: {} } },
        ],
      },
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          { ...GLASS_FIELD, group: "Card" },
          ...(tiles
            ? [
                ...part("Index tile", grid({ ...select("hero_glass", [["", "Default"], ...MATERIALS]), label: "Index tile material" }, { ...COLOR_FIELD("hero_color"), label: "Index tile colour" })),
                ...part(
                  "Index tile",
                  grid(
                    { name: "image_fade", label: "Picture fading into the tile", selector: { boolean: {} } },
                    { name: "edge_fade", label: "Soft edges top, left and right", selector: { boolean: {} } },
                    { name: "name_backdrop", label: "Band under the name", selector: { boolean: {} } },
                  ),
                ),
                ...part("Pollutant tiles", grid({ ...select("tiles_glass", [["", "Default"], ...MATERIALS]), label: "Pollutant tiles material" }, { ...COLOR_FIELD("tiles_color"), label: "Pollutant tiles colour" })),
              ]
            : []),
          ...(layout === "bar" ? part("Bar", grid({ ...select("bar_glass", [["", "Default (liquid glass)"], ...MATERIALS]), label: "Bar material" }, { ...COLOR_FIELD("bar_color"), label: "Bar colour" })) : []),
          ...(layout === "radial" ? part("Index number", { ...select("number_glass", [["", "Default (liquid glass)"], ...MATERIALS]), label: "Big number material" }) : []),
          ...part(
            "Levels",
            ...(tiles
              ? [
                  {
                    ...select("level_style", [
                      ["dot", "A coloured dot"],
                      ["tile", "The tile in the level's colour"],
                      ["none", "No colour"],
                    ]),
                    label: "Level shown as",
                  },
                ]
              : []),
            { custom: "hint", text: 'Own colours of the six levels (good … hazardous), e.g. [green, yellow, orange, red, purple, "#a2324a"].', },
            YAML("level_colors"),
          ),
          ...animationsPart(
            c,
            ...(scene ? [{ name: "animate_scene", label: "Moving landscape", helper: "Clouds, birds and haze drift", selector: { boolean: {} } }] : []),
            ...(layout === "radial" ? [{ name: "animate_rings", label: "Rings grow", helper: "When it shows and as the air changes", selector: { boolean: {} } }] : []),
          ),
        ],
      },
      { custom: "section", key: "advanced", title: "Advanced", schema: [YAML("styles")] },
    ];
  },
  lists: [
    {
      name: "pollutants",
      title: "Pollutants (empty = automatic)",
      label: (l) => l.name ?? shortId(l.entity) ?? "Pollutant",
      create: () => ({ entity: "" }),
      item: () => [
        { name: "entity", selector: { entity: { domain: "sensor" } } },
        { name: "name", selector: { text: {} } },
        { name: "limits", selector: { text: {} } },
      ],
    },
  ],
};

/** without helpers: which bar (and its charts) – only for two independent bars on one screen */
const GROUP_FIELD: Schema = {
  name: "group",
  label: "Period group (without helpers)",
  helper: "Only for two independent period bars on one screen; the bar and its charts share it. Not used with helpers.",
  selector: { text: {} },
};

const PERIOD_KINDS_FIELD: Schema = grid(
  {
    name: "periods",
    selector: { select: { multiple: true, options: [{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }, { value: "year", label: "Year" }] } },
  },
  GROUP_FIELD,
);

export const periodBarSpec: EditorSpec = {
  parts: PERIOD_PARTS,
  defaults: { animations: true, animate_kind: true, animate_menu: true },
  form: (c) => [
    {
      custom: "section",
      key: "layout",
      title: "Layout",
      secondary: [t(c.segmented ? "Kinds side by side" : "Drop-down"), c.spread ? t("Spread") : c.center ? t("Centred") : "", c.compact ? t("Compact") : ""].filter(Boolean).join(" · "),
      open: true,
      schema: [
        {
          name: "parts",
          label: "Shows",
          helper: "Empty: all three. E.g. only Now in a pop-up header, ‹ › and the kind in a second bar under it",
          selector: { select: { multiple: true, options: [{ value: "now", label: "Now" }, { value: "nav", label: "‹ period ›" }, { value: "kind", label: "Day / month / year" }] } },
        },
        grid(
          { name: "segmented", label: "Kinds side by side", helper: "Day | Week | Month, the current one lit – no drop-down", selector: { boolean: {} } },
          { name: "compact", label: "Compact", helper: "Smaller controls – on a phone", selector: { boolean: {} } },
        ),
        grid(
          { name: "spread", label: "Spread", helper: "Now at the left edge, the kind at the right, ‹ the period › between", selector: { boolean: {} } },
          { name: "center", label: "Centred in the header", helper: "‹ the period › in the middle of the pop-up header it sits in", selector: { boolean: {} } },
        ),
        { name: "now_label", label: "Now button text", helper: "Default: Now", selector: { text: {} },
        },
        {
          name: "label_now",
          label: "The date goes back to now",
          helper:
            "Tap the period between ‹ › to see today (this month…) again – it lights while you look at another. Then the Now button can go.",
          selector: { boolean: {} },
        },
        {
          name: "nav_ends",
          label: "Arrows at the ends",
          helper:
            "‹ › at the bar's two ends, the period between them – with the date going back to now, under it where you are (This week) or the way back",
          selector: { boolean: {} }, },
      ],
    },
    {
      custom: "section",
      key: "periods",
      title: "Periods",
      secondary: (c.periods?.length ? (c.periods as string[]) : ["day", "month", "year"]).map((k) => t(k[0].toUpperCase() + k.slice(1))).join(" · "),
      schema: [
        {
          custom: "hint",
          text: "What follows it: a glass-chart with Period on (its graph per day / week / month / year); a status bar's value with \"Over a period\" → \"The period bar's\" (how much a meter went up in the period picked); a divider's {period} (Today, This week…). They share the bar's period group – the same name on each, or all empty. Without helpers the bar keeps the period itself (per browser tab); with them automations and templates can follow it too.",
        },
        PERIOD_KINDS_FIELD,
        expandable("Home Assistant helpers", [
          { name: "offset_entity", selector: { entity: { domain: "input_number" } } },
          { name: "select_entity", selector: { entity: { domain: "input_select" } } },
          { name: "label_entity", selector: { entity: {} } },
          { name: "current_entity", selector: { entity: { domain: "input_boolean" } } },
          YAML("kinds"),
        ]),
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...part("Bar", grid({ ...select("bar_glass", [["", "Default"], ...MATERIALS]), label: "Bar material" }, { ...COLOR_FIELD("bar_color"), label: "Bar colour" })),
        ...part(
          "Buttons",
          { name: "accent", label: "In the accent colour", helper: "Now, ‹ › and the kind in the dock's accent colour, white text", selector: { boolean: {} } },
          grid({ ...select("buttons_glass", [["", "Default"], ...MATERIALS]), label: "Arrows and drop-down material" }, { ...COLOR_FIELD("buttons_color"), label: "Arrows and drop-down colour" }),
          grid({ ...select("now_glass", [["", "Default"], ...MATERIALS]), label: '"Now" button material', }, { ...COLOR_FIELD("now_color"), label: '"Now" button colour' }),
        ),
        ...animationsPart(
          c,
          { name: "animate_kind", label: "The lit kind flows over", helper: "Side by side: the light divides into the kind picked", selector: { boolean: {} } },
          { name: "animate_menu", label: "Drop-down pops in", selector: { boolean: {} } },
        ),
      ],
    },
    { custom: "section", key: "advanced", title: "Advanced", schema: [YAML("styles")] },
  ],
};

export const chartSpec: EditorSpec = {
  credits: [APEXCHARTS],
  parts: CHART_PARTS,
  defaults: { values: true, gradient: true, glow: true, zero_line: true, column_width: 62, radius: 5 },
  form: [
    { custom: "hint", text: "Shows the chart for the period picked in the period bar. Shared look: what all periods have in common (colours, height, tooltip…), without graph_span and span – they are set here. Day / week / month / year: that period's own data (series, update_interval…), added to the shared look; an empty one shows the shared look as it is." },
    YAML("card"),
    expandable("Data per period", [YAML("day"), YAML("week"), YAML("month"), YAML("year")]),
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        grid(select("look", [["glass", "Glass"], ["apex", "apexcharts as it is"]]), { ...COLOR_FIELD("color"), label: "Column colour" }),
        grid({ name: "height", helper: "px, or fill – as tall as its place in the panel (taller on a bigger screen)", selector: { text: {} } }, { name: "column_width", selector: { number: { min: 10, max: 100, unit_of_measurement: "%", mode: "slider" } } }),
        grid({ name: "radius", selector: { number: { min: 0, max: 20, unit_of_measurement: "px", mode: "slider" } } }, { name: "gradient", selector: { boolean: {} } }),
        grid({ name: "glow", selector: { boolean: {} } }, { name: "zero_line", selector: { boolean: {} } }),
        grid({ name: "values", selector: { boolean: {} } }, { name: "time", selector: { boolean: {} } }),
        { name: "grid", selector: { boolean: {} } },
      ],
    },
    expandable("Period", [
      { name: "period", selector: { boolean: {} } },
      GROUP_FIELD,
      { name: "offset_entity", selector: { entity: { domain: "input_number" } } },
      { name: "select_entity", selector: { entity: { domain: "input_select" } } },
      YAML("kinds"),
    ]),
  ],
};

/** A pop-up's bottom menu in a few words (its section's line). */
const menuSummary = (c: Record<string, any>) => {
  const m = popupMenu(c);
  if (m.kind === "pages" || m.kind === "dots") return (c.pages as { name?: string }[]).map((p) => p.name ?? "").join(" · ");
  if (m.kind === "popups") return m.popups.map((p) => p.name || p.hash).join(" · ");
  if (m.kind === "periods") return m.periods.map((k) => t(k[0].toUpperCase() + k.slice(1))).join(" · ");
  if (m.kind === "buttons") return m.buttons.map((b) => b.name).join(" · ");
  if (m.kind === "select") return m.group;
  if (m.kind === "hidden") return t("Hidden");
  return t("Off");
};

/** glass-popup (cards/popup): its #hash, its window, its cards. */
export const popupSpec: EditorSpec = {
  // the older `dock:` (and pages on their own) as the bottom menu's settings – written so with the next change
  normalize: (c) => {
    const d = c.dock;
    const plain = d && typeof d === "object" && Object.keys(d).every((k) => ["group", "periods", "pages"].includes(k));
    if (c.bottom_menu && !plain) return c;
    const m = popupMenu(c);
    const out: Record<string, any> = { ...c, bottom_menu: c.bottom_menu ?? m.kind };
    if (!plain) return m.kind === "off" && !c.bottom_menu ? c : out;
    delete out.dock;
    if (m.kind === "periods") {
      if (d.periods?.length) out.periods = d.periods;
      if (d.group) out.period_group = d.group;
    }
    if (m.kind === "popups" && d.pages?.length) out.menu_popups = d.pages;
    return out;
  },
  defaults: { bottom_menu: "off", fit: "width", header: true, close_button: true, header_sticky: true, scrim: "dim", close_outside: true, gap: 14, align: "stretch", justify: "start" },
  cards: [{ name: "cards", title: "In the pop-up", hint: "Its cards, one under another." }],
  // as a card's sidebar (Glass Studio's): Window, Size, Layout, Behaviour; its levels of glass in Appearance; padding and alignment in Advanced
  form: (c) => [
    {
      custom: "section",
      key: "window",
      title: "Window",
      secondary: [c.name ?? "", c.hash ?? ""].filter(Boolean).join(" · "),
      open: true,
      schema: [
        { name: "hash", label: "Hash", helper: "A link, a dock's button or navigate to it opens it, e.g. #lights", selector: { text: {} } },
        grid({ name: "name", label: "Title", selector: { text: {} } }, { name: "icon", label: "Icon", selector: { icon: {} } }),
        { name: "header", label: "Title bar", helper: "Off: a header card of your own on top instead (a pop-up header – its × closes it)", selector: { boolean: {} } },
        ...(c.header === false
          ? [
              {
                name: "header_sticky",
                label: "Header card stays at the top",
                helper:
                  "Its close button always at hand while the cards scroll under it",
                selector: { boolean: {} },
              },]
          : [grid({ name: "close_button", label: "Close button", selector: { boolean: {} } }, { name: "header_sticky", label: "Stays at the top", selector: { boolean: {} } })]),
        grid(
          { name: "header_height", label: "Header height", helper: "The title bar or the header card on top; empty: its usual one", selector: { number: { min: 24, max: 160, mode: "box", unit_of_measurement: "px" } } },
          { name: "close_size", label: "Close button size", helper: "Empty: its usual one", selector: { number: { min: 24, max: 96, mode: "box", unit_of_measurement: "px" } } },
        ),
      ],
    },
    {
      custom: "section",
      key: "pages",
      title: "Pages",
      secondary: c.pages?.length ? (c.pages as { name?: string }[]).map((p) => p.name ?? "").join(" · ") : "Optional",
      schema: [
        { custom: "hint", text: "Its pages in one window, each with its own cards – the dock at the bottom switches them. In Dashboard Studio, pick the page to edit in the preview's dock." },
        { custom: "list", list: "pages" },
      ],
    },
    {
      custom: "section",
      key: "bottom_menu",
      title: "Bottom menu",
      secondary: menuSummary(c),
      schema: [
        { custom: "hint", text: "While it is open, the dock at the bottom of the dashboard shows these instead of its rooms – within thumb's reach. They come back when it closes." },
        {
          ...select("bottom_menu", [
            ["off", "Nothing of its own (the dock as it is)"],
            ["pages", "Its pages"],
            ["dots", "Its pages as dots on its button"],
            ["periods", "Periods: Day, Week, Month, Year"],
            ["popups", "Other pop-ups (switches between them)"],
            ["buttons", "Buttons of its own (e.g. its cameras)"],
            ["select", "A group's choices (e.g. rooms of panels with a room filter)"],
            ["hidden", "No dock while it is open"],
          ]),
          label: "The dock shows",
        },
        ...((c.bottom_menu === "pages" || c.bottom_menu === "dots") && !c.pages?.length ? [{ custom: "hint", text: "Add its pages under Pages above." }] : []),
        ...(c.bottom_menu === "dots" ? [{ custom: "hint", text: "The dock keeps its buttons: a tap on the open one again turns to the next page. On a phone the pages show by name." }] : []),
        ...(c.bottom_menu === "periods"
          ? [
              {
                name: "periods",
                label: "Periods",
                helper: "Empty: Day, Week, Month, Year",
                selector: { select: { multiple: true, options: (["day", "week", "month", "year"] as const).map((k) => ({ value: k, label: t(k[0].toUpperCase() + k.slice(1)) })) } },
              },
              { name: "period_group", label: "Period group", helper: "The group of its period bar and charts – they follow what the dock picks. Empty: the default group", selector: { text: {} } },
            ]
          : []),
        ...(c.bottom_menu === "popups"
          ? [{ custom: "hint", text: "The same list in each of them: the dock opens the other one and lights the open one (e.g. Heating · Schedule · Air)." }, { custom: "list", list: "menu_popups" }]
          : []),
        ...(c.bottom_menu === "select"
          ? [
              {
                name: "menu_group",
                label: "Group",
                helper: "The select group whose choices its cards offer – the rooms of panels with that room filter, e.g. devices_room",
                selector: { text: {} },
              },
            ]
          : []),
        ...(c.bottom_menu === "buttons"
          ? [
              {
                ...YAML("menu_buttons"),
                label: "Buttons",
                helper: "Each with its name, tap_action and active (the condition it is lit by) – e.g. a camera to show: its input_boolean on",
              },
            ]
          : []),
      ],
    },
    {
      custom: "section",
      key: "size",
      title: "Size",
      secondary: c.fit === "dashboard" ? t("Over the dashboard (beside its docks)") : c.fit === "screen" ? t("The whole screen (over the docks too)") : c.fit === "page" ? t("A page of the dashboard (no window)") : `${c.width ?? 540}${/^\d+$/.test(String(c.width ?? 540)) ? " px" : ""}`,
      schema: [
        {
          ...select("fit", [
            ["width", "Its width, from the top"],
            ["dashboard", "Over the dashboard (beside its docks)"],
            ["screen", "The whole screen (over the docks too)"],
            ["page", "A page of the dashboard (no window)"],
          ]),
          label: "Size",
          ...(c.fit === "page" ? { helper: "Its cards are drawn in the dashboard, beside the pages of the dock that has a button for it. Without such a dock it opens as a window over the dashboard." } : {}),
        },
        ...(c.fit === "dashboard" || c.fit === "screen" || c.fit === "page"
          ? []
          : [
              grid(
                { name: "width", label: "Width", helper: "On a tablet or computer (540px); a phone's whole width", selector: { text: {} } },
                { name: "top", label: "From the top", helper: "Its distance from the screen's top (0)", selector: { text: {} } },
              ),
            ]),
        ...(c.fit === "page" ? [] : [{ name: "phone_fill", label: "Edge to edge on a phone", helper: "One card with height 100% takes the whole screen below the header – a calendar, a map", selector: { boolean: {} } }]),
      ],
    },
    {
      custom: "section",
      key: "layout",
      title: "Layout",
      secondary: `${t("One column")} · ${c.gap ?? 14} px`,
      schema: [{ custom: "hint", text: "A column: one card under another." }, { name: "gap", label: "Gap", selector: { number: { min: 0, max: 60, mode: "box", unit_of_measurement: "px" } } }],
    },
    {
      custom: "section",
      key: "behaviour",
      title: "Behaviour",
      secondary: [t(c.scrim === "none" ? "The page stays usable" : c.scrim === "blur" || c.scrim === "frosted" ? "Blurs the page" : "Dims the page"), c.auto_close ? `${t("closes after")} ${c.auto_close} s` : ""].filter(Boolean).join(" · "),
      schema: [
        {
          ...select("scrim", [
            ["dim", "The page dimmed"],
            ["blur", "The page blurred"],
            ["frosted", "Milky glass over the page"],
            ["none", "Nothing – the page stays usable"],
          ]),
          label: "Behind it",
        },
        { ...select("opening", [["slide", "Slides up"], ["fade", "Fades in in its place"]]), label: "Opens", helper: "On a tablet or a computer; a phone's always slides up" },
        { name: "close_outside", label: "A tap beside it closes it", selector: { boolean: {} } },
        { name: "auto_close", label: "Closes by itself after", helper: "Seconds untouched – e.g. on a wall tablet; empty: never", selector: { number: { min: 0, max: 3600, mode: "box", unit_of_measurement: "s" } } },
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...part(
          "The window",
          { ...GLASS_FIELD, helper: "Empty: its own dark glass at night, light by day" },
          TINT_FIELD("glass_tint", "Glass color"),
          // its own glass only: how much of its colour, how much blur – 0 % shows the page behind, blurred
          ...(c.glass
            ? []
            : [
                { name: "background_opacity", label: "Glass color strength", helper: "0 %: only the page behind it, blurred. Empty: 80 % by day, 74 % by night", selector: { number: { min: 0, max: 100, mode: "slider", unit_of_measurement: "%" } } },
                { name: "background_blur", label: "Blur behind", helper: "Empty: 30 px", selector: { number: { min: 0, max: 100, mode: "slider", unit_of_measurement: "px" } } },
              ]),
        ),
        ...part("Cards and groups", { ...GLASS_FIELD, name: "tile_glass", helper: "The cards in it. Empty: each card as it is" }, TINT_FIELD("tile_tint", "Glass color")),
        ...part("Cards and groups", { ...GLASS_FIELD, name: "control_glass", label: "Controls material", helper: "The buttons and bars in its cards. Empty: each card's own" }),
        ...part("Cards and groups", {
          ...select("card_radius", [
            ["", "Each card's own"],
            ["concentric", "Concentric with the window"],
            ...[12, 16, 20, 24, 28, 34].map((n) => [String(n), `${n} px`] as [string, string]),
          ]),
          label: "Cards' corners",
          helper: "Concentric: the window's corners less the room around the cards",
        }),
        ...part("Buttons and chips", { ...CONTROL_GLASS_FIELD, helper: "Buttons, choices, values, switches and − / + of its cards. Empty: as they are" }, TINT_FIELD("control_tint", "Glass color")),
      ],
    },
    {
      custom: "section",
      key: "advanced",
      title: "Advanced",
      schema: [
        { custom: "hint", text: "How its cards sit in the column: the space around them, their width and where they gather." },
        { name: "padding", label: "Padding", helper: "e.g. 0 4px", selector: { text: {} } },
        grid(
          {
            ...select("align", [
              ["stretch", "Stretch"],
              ["start", "Start"],
              ["center", "Center"],
              ["end", "End"],
            ]),
            label: "Align",
          },
          {
            ...select("justify", [
              ["start", "Start"],
              ["center", "Center"],
              ["end", "End"],
              ["space-between", "Space between"],
              ["space-evenly", "Space evenly"],
            ]),
            label: "Justify",
          },
        ),
        { name: "radius", label: "Corners", helper: "px; empty: the dashboard's panel's (over the dashboard), else 30", selector: { number: { min: 0, max: 60, mode: "box", unit_of_measurement: "px" } } },
        YAML("styles"),
      ],
    },
  ],
  lists: [
    {
      name: "menu_popups",
      title: "Pop-ups in the menu",
      label: (p, i) => p.name || p.hash || `${i + 1}`,
      create: () => ({ name: "", hash: "#" }),
      item: () => [grid({ name: "name", label: "Name", selector: { text: {} } }, { name: "hash", label: "Hash", helper: "The pop-up's, e.g. #air", selector: { text: {} } })],
    },
    {
      name: "pages",
      title: "Pages",
      label: (p, i) => p.name || `${i + 1}`,
      create: () => ({ name: "Page", cards: [] }),
      item: () => [
        { name: "name", label: "Name", selector: { text: {} } },
        grid(
          { name: "hash", label: "Hash", helper: "Opens the pop-up on this page; the first: the pop-up's own", selector: { text: {} } },
          { name: "auto_close", label: "Closes by itself after", helper: "Seconds; 0: stays open", selector: { number: { min: 0, max: 3600, mode: "box", unit_of_measurement: "s" } } },
        ),
      ],
    },
  ],
};

export const popupHeaderSpec: EditorSpec = {
  parts: POPUP_HEADER_PARTS,
  defaults: { close: true, dock: true, show_name: true },
  form: (c) => [
    {
      custom: "section",
      key: "header",
      title: "Header",
      guide: "filters",
      open: true,
      schema: [
        grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        grid(
          { name: "show_name", label: "Name beside the icon", helper: "Off: the icon alone – more room for tabs and filters", selector: { boolean: {} } },
          { name: "close", label: "Close button", selector: { boolean: {} } },
        ),
        grid(
          { name: "bar_height", label: "Header height", helper: "Empty: as the pop-up has it", selector: { number: { min: 24, max: 160, mode: "box", unit_of_measurement: "px" } } },
          { name: "close_size", label: "Close button size", helper: "Empty: as the pop-up has it, else as tall as the header", selector: { number: { min: 24, max: 96, mode: "box", unit_of_measurement: "px" } } },
        ),
        {
          ...select("icon_place", [
            ["", "Default: with the rest"],
            ["none", "None"],
            [
              "apart",
              "Apart: a round of its own, like the close button (the name not shown)",
            ],
            [
              "inline",
              "With the rest: in the bar before the name (beside a phone's dock: in its glass)",
            ],
          ]),
          label: "The pop-up's icon",
        },
        {
          name: "dock",
          label: "Phone: the pop-up's menu in the header",
          helper:
            "Its dock menu (periods, pages) becomes the header's row, what the header holds a row under it; no dock over the pop-up",
          selector: { boolean: {} }, },
        {
          name: "search",
          label: "Search field",
          helper: "What's typed searches the library of a media player card in the same pop-up",
          selector: { boolean: {} },
        },
        ...(c.search ? [{ name: "search_placeholder", label: "Search field text", selector: { text: {} } }] : []),
        { name: "title_width", label: "Where the cards start", helper: "e.g. 352px or 30cqw – in line with the content under a side panel", selector: { text: {} } },
      ],
    },
    {
      custom: "section",
      key: "buttons",
      title: "Buttons",
      open: true,
      schema: [{ custom: "hint", text: "Dark pill buttons in the header, e.g. Vacuum everywhere." }, { custom: "list", list: "buttons" }],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...part("Bar", grid({ ...select("bar_glass", [["", "Default"], ...MATERIALS]), label: "Background material" }, { ...COLOR_FIELD("bar_color"), label: "Bar colour" })),
        ...part("Icon", grid({ ...select("icon_glass", [["", "Default"], ...MATERIALS]), label: "Icon material",
              helper:
                "Default: in the bar liquid glass; apart the bar's material", }, { ...COLOR_FIELD("icon_background"), label: "Icon background" }),
        ),
        ...part(
          "Bar",
          grid(
            {
              ...select("menu_glass", [
                ["", "Default (dark, as the drop-downs)"],
                ...MATERIALS,
              ]),
              label: "Phone menu: chosen item material",
            },
            {
              ...COLOR_FIELD("menu_color"),
              label: "Phone menu: chosen item colour",
            },
          ),),
        ...part("Buttons", grid({ ...select("buttons_glass", [["", "Default"], ...MATERIALS]), label: "Chosen buttons material" }, { ...COLOR_FIELD("buttons_color"), label: "Chosen buttons colour" })),
        // "not chosen": only buttons with an `active` condition are ever chosen or not
        ...((c.buttons ?? []).some((b: any) => b?.active !== undefined) ? part("Buttons", grid({ ...select("off_glass", [["", "Default"], ...MATERIALS]), label: "Not chosen buttons material" }, { ...COLOR_FIELD("off_color"), label: "Not chosen buttons colour" })) : []),
        ...part("Close button", grid({ ...select("close_glass", [["", "Default"], ...MATERIALS]), label: "Close button material" }, { ...COLOR_FIELD("close_color"), label: "Close button colour" })),
      ],
    },
    { custom: "section", key: "advanced", title: "Advanced", schema: [YAML("styles")] },
  ],
  lists: [
    {
      name: "buttons",
      title: "Buttons",
      label: (b) => b.name ?? b.icon ?? "Button",
      create: () => ({ name: "", icon: "mdi:gesture-tap" }),
      defaults: { align: "end" },
      item: (b) => [
        grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        grid(
          {
            ...select("align", [
              ["end", "Right"],
              ["start", "Left, after the name"],
            ]),
            label: "Place",
          },
          { name: "confirm", label: "Ask first", helper: "The button turns into ✕ and ✓ for a few seconds", selector: { boolean: {} } },
        ),
        ...actionFields(b, ["tap_action"]),
        expandable("Shown as chosen while", [{ custom: "hint", text: 'A condition, e.g. { entity: input_boolean.camera_1, state: "on" } – dark while it holds.', }, YAML("active")]),
      ],
    },
  ],
  cards: [{ name: "cards", title: "Cards in the header", hint: "Between the name and the close button, e.g. a period bar." }],
};

/** an appliance's progress as a light gradient over the whole card (bar or tile), as far as its job got */
const PROGRESS_OVERLAY = { name: "progress_overlay", label: "Progress over the card", helper: "While it runs, a light gradient over the whole card shows how far it got", selector: { boolean: {} } };

/** what an appliance shows as its main reading (a small tile's corner, a large one's bar, a bar's line) – and the entity, if one */
const PRIMARY = (c: Record<string, unknown>, run = true): Schema[] => [
  {
    // a run's progress and time left only for what goes through one (their sensors: Progress, Time left)
    ...select("primary", [
      ["auto", "Automatic"],
      ...(run || c.primary === "progress" ? [["progress", "Progress (%)"]] : []),
      ...(run || c.primary === "remaining" ? [["remaining", "Time left"]] : []),
      ["state", "State"],
      ["entity", "An entity"],
    ] as [string, string][]),
    label: "Main reading",
    helper: run
      ? "Shown first – in the corner, on the bar or under the name"
      : "Shown first – in the corner, on the bar or under the name",
  },
  ...(c.primary === "entity" ? [{ name: "primary_entity", label: "Main reading entity", helper: "Any reading: its power, its battery, its temperature", selector: { entity: {} } }] : []),
];

export const applianceSpec: EditorSpec = {
  // the tile view shows the tile's own defaults (its bar on, its button automatic…)
  defaults: { ...tileSpec.defaults, active_color: "orange", fill_style: "fade", fill_strength: 34, tap_opens: "panel" },
  lists: [...PANEL_LISTS, PROGRAMS_LIST, ...TILE_LISTS],
  // what the card works out shown as set: its kind, and the entity a machine of old was named by (la_marzocco /
  // home_connect – they stay in the docs, not in the form)
  normalize: (c, hass) => {
    const out = { ...c };
    if (c.la_marzocco || c.home_connect) {
      const m = machineOf(hass, c as MachineConfig);
      if (m?.entity) {
        out.entity = c.entity ?? m.entity;
        out.kind = c.kind ?? (c.la_marzocco ? "coffee" : /coffee/.test(m.icon ?? "") ? "coffee" : "dishwasher");
        delete out.la_marzocco;
        delete out.home_connect;
      }
    }
    const e = String(out.entity ?? "");
    if (!out.kind) out.kind = e.startsWith("lawn_mower.") ? "mower" : e.startsWith("vacuum.") ? "vacuum" : knownIntegration(hass, out as MachineConfig).la_marzocco ? "coffee" : knownIntegration(hass, out as MachineConfig).home_connect ? "dishwasher" : out.kind;
    // its sidebar laid out from its kind's template, each row filled from the device's entities (core/sidebar-template)
    if (!out.panel && out.sidebar !== "lists" && (SIDEBAR_TEMPLATES[out.kind] || knownIntegration(hass, out as MachineConfig).home_connect)) {
      Object.assign(out, fillSidebar(hass, out as MachineConfig), { sidebar: "lists" });
    }
    if (out.view !== "tile") return out;
    // the tile's round button as it is: a machine's (its sidebar), a speaker's (play / pause), else the device's
    const m = machineOf(hass, out as MachineConfig);
    const panel = !!m && Object.keys(m.panel).some((k) => k !== "type");
    const button = concreteButton({ size: "large", ...out }, hass, { panel, machine: !!m && !m.plain, own: m?.plain ? (m.tile?.button as string | undefined) : undefined }).button;
    return button === undefined ? out : { ...out, button };
  },
  form: (c, hass) => {
    const e = String(c.entity ?? "");
    const kind = c.kind ?? (e.startsWith("lawn_mower.") ? "mower" : e.startsWith("vacuum.") ? "vacuum" : "washer");
    const sensor = (name: string, label: string, domain: string | string[] = "sensor") => ({ name, label, selector: { entity: { domain } } });
    const many = (name: string, label: string, helper: string, domain?: string | string[]) => ({ name, label, helper, selector: { entity: { multiple: true, ...(domain ? { domain } : {}) } } });
    // a machine whose integration we know: its other entities found from the one picked
    const known = hass ? knownIntegration(hass, c as MachineConfig) : { la_marzocco: c.la_marzocco, home_connect: c.home_connect };
    const machine = !!known.la_marzocco || !!known.home_connect;
    // a kind put together from slots (any integration): what it has – an empty slot just isn't shown
    const built = !machine && ["coffee", "dishwasher", "dryer", "oven", "computer", "purifier", "speaker", "heat_pump", "aircon"].includes(kind);
    // the tile draws these itself (their bar, their state): the machine only gives them a panel
    const plain = ["computer", "purifier", "speaker", "heat_pump", "aircon"].includes(kind);
    const action = (name: string, label: string, helper: string) => ({ name, label, helper, selector: { ui_action: {} } });
    const kindSel = {
      ...select("kind", [
        ["", "From the entity"],
        ["coffee", "Coffee machine"],
        ["dishwasher", "Dishwasher"],
        ["washer", "Washer"],
        ["dryer", "Dryer"],
        ["oven", "Oven"],
        ["vacuum", "Vacuum"],
        ["mower", "Mower"],
        ["computer", "Computer"],
        ["purifier", "Air purifier"],
        ["speaker", "Speaker"],
        ["heat_pump", "Heat pump"],
        ["aircon", "Air conditioner"],
      ]),
      label: "Appliance",
      helper: "Lays out its sidebar from a template: the device's entities that fit are filled in",
    };
    // the integrations we know for this kind: one field finds the rest
    const k = c.kind ?? "";
    // its two views as pictures, in its Layout (the room card's way)
    const views = { custom: "tiles", name: "view", default: "bar", options: APPLIANCE_VIEWS };
    const head = [
      kindSel,
      ...(k === "coffee" ? [{ name: "shot_time", label: "Shot target (s)", helper: "The ring full at this many seconds (default 30)", selector: { number: { min: 10, max: 90, mode: "box" } } }] : []),
    ];
    const entityLabel: Record<string, string> = { coffee: "Power", dishwasher: "Status", dryer: "Status", oven: "Status", washer: "Status", computer: "Power", mower: "Mower", vacuum: "Vacuum", purifier: "Air purifier", speaker: "Speaker", heat_pump: "Heating (climate)", aircon: "Air conditioner" };
    const entity = [
      { name: "entity", ...(entityLabel[kind] ? { label: entityLabel[kind] } : {}), selector: { entity: {} } },
      ...(machine ? [{ custom: "hint", text: "Its other entities are found from this one." }] : []),
    ];
    const slots: Record<string, Schema[]> = {
      coffee: [
        { custom: "hint", text: "Fill in what your machine has – a slot left empty isn't shown." },
        grid(sensor("brewing", "Brewing", ["binary_sensor", "switch"]), sensor("shot", "Shot timer")),
        grid(sensor("temperature", "Boiler temperature"), sensor("target", "Target temperature", ["number", "input_number", "sensor"])),
        sensor("ready_at", "Ready at"),
        many("alerts", "Alerts", "Water tank, beans, drip tray: on while it wants a hand – the first one stops it", "binary_sensor"),
        { ...sensor("program", "Drink", ["select", "input_select", "sensor"]) },
        many("counters", "Counters", "How many it made", "sensor"),
      ],
      dishwasher: [
        { custom: "hint", text: "Fill in what your machine has – a slot left empty isn't shown." },
        grid(sensor("progress", "Progress"), sensor("remaining", "Time left")),
        grid(sensor("completion", "Ends at"), sensor("program", "Program", ["sensor", "select"])),
        grid(sensor("door", "Door", ["binary_sensor", "sensor"]), sensor("power", "Power", ["switch", "binary_sensor", "sensor"])),
        many("alerts", "Alerts", "Rinse aid, salt, a fault: on while it wants a hand", "binary_sensor"),
      ],
      computer: [
        { custom: "hint", text: "Its health and one reading on the bar; graphs and more in its sidebar." },
        grid(sensor("status", "Health", ["sensor", "binary_sensor"]), sensor("value", "Reading")),
        many("alerts", "Alerts", "Overheating, disk full, a fault: on while it wants a hand", "binary_sensor"),
      ],
    };
    slots.dryer = slots.dishwasher;
    slots.oven = slots.dishwasher;
    // a washing machine: its job's state is the entity; how far it got from its progress, else from its end
    slots.washer = [
      { custom: "hint", text: "Empty slots aren't shown. Without progress it's worked out from the end time." },
      grid(sensor("progress", "Progress"), sensor("remaining", "Time left")),
      grid(sensor("completion", "Ends at"), sensor("machine", "Machine state")),
      grid(sensor("power", "Power", ["switch", "binary_sensor", "sensor"]), sensor("door", "Door", ["binary_sensor", "sensor"])),
      many("alerts", "Alerts", "Detergent, a fault: on while it wants a hand", "binary_sensor"),
    ];
    slots.purifier = [
      { custom: "hint", text: "Its modes and speed come from the fan itself; fill in what it measures." },
      grid(sensor("air_quality", "Air quality"), sensor("filter", "Filter life")),
      sensor("value", "Reading"),
      many("alerts", "Alerts", "Filter to change, a fault: on while it wants a hand", "binary_sensor"),
    ];
    slots.speaker = [many("alerts", "Alerts", "A fault, offline: on while it wants a hand", "binary_sensor")];
    slots.heat_pump = [
      { custom: "hint", text: "The heat pump's other entities (outside, water, hot water, its modes) are found from its device." },
      many("alerts", "Alerts", "Defrosting, a fault: on while it wants a hand", "binary_sensor"),
    ];
    slots.aircon = [
      { custom: "hint", text: "Its modes, fan, swing and target come from the climate; its integration's switches are found from its device." },
      many("alerts", "Alerts", "Filter to clean, a fault: on while it wants a hand", "binary_sensor"),
    ];
    const robot = kind === "mower" || kind === "vacuum";
    const controls = {
            custom: "section",
            key: "controls",
            title: "Controls",
            secondary: "Optional",
            schema:
              kind === "vacuum"
                ? [action("start", "Start", "Instead of vacuum.start (e.g. a script)")]
                : [
                    grid(action("pause", "Pause", "Instead of lawn_mower.pause"), action("resume", "Resume", "Instead of lawn_mower.start_mowing")),
                    action("stop", "End the job", "Instead of mammotion.cancel_job"),
                    { custom: "hint", text: "Nudge buttons: shown while it stands paused out on the lawn; held, they keep pressing." },
                    {
                      type: "grid",
                      name: "nudge",
                      schema: [
                        { name: "up", label: "Forward", selector: { entity: { domain: "button" } } },
                        { name: "down", label: "Back", selector: { entity: { domain: "button" } } },
                        { name: "left", label: "Left", selector: { entity: { domain: "button" } } },
                        { name: "right", label: "Right", selector: { entity: { domain: "button" } } },
                      ],
                    },
                  ],
          };
    const robotSlots: Schema[] = [
      grid(sensor("battery", "Battery"), sensor("progress", "Progress")),
      grid(sensor("charging", "Charging", ["binary_sensor", "sensor"]), sensor("remaining", "Time left")),
      many("alerts", "Alerts", kind === "mower" ? "Stuck, lifted, rain: on while it wants a hand" : "Bin full, brush stuck: on while it wants a hand", "binary_sensor"),
    ];
    // the sidebar of a machine in a bar: its lists (the bar's drawer opens it)
    // the sidebar now: a card of its own, else the machine's (its slots, an integration's panel) with what is added
    const mm = hass ? machineOf(hass, c as MachineConfig) : undefined;
    const own = (c.panel ?? (mm ? sidebarOf(mm, c) : undefined)) as Record<string, unknown> | undefined;
    // laid out from its kind's template: said so, and a button to fill the empty rows again from the device
    const kindName = (KINDS.find(([v]) => v === kind)?.[1]) ?? "";
    const templated = c.sidebar === "lists" && !c.panel;
    const sbHead: Schema[] = templated
      ? [{ custom: "hint", text: t("{0}: its sidebar from a template – what the device has is filled in. A row marked “not found”: pick its entity, or delete it.").replace("{0}", t(kindName || "Appliance")) }]
      : [{ custom: "hint", text: "Opens a sidebar with additional information." }];
    const sbTail: Schema[] = templated ? [{ custom: "action", sidebar: true, icon: "mdi:auto-fix", text: "Fill in again from the device", run: (x: Record<string, any>, h?: unknown) => refillSidebar(h as never, x as never) }] : [];
    const sidebar = {
      custom: "section",
      key: "sidebar",
      title: "Sidebar",
      secondary: "Optional",
      schema: [
        ...sbHead,
        { custom: "picks", lists: [...(c.programs ? ["programs"] : []), ...PANEL_LISTS.map((l) => l.name)], add: "+ Add to the sidebar", sidebar: true },
        ...sbTail,
        { custom: "sidebar", card: own },
      ],
    };
    // what it has (a kind's slots): in the Device section, under its entity
    // a machine whose integration we know: the same slots – empty ones use what it found, filled ones the user's sensor
    const knownSlots: Schema[] = known.home_connect
      ? [
          { custom: "hint", text: "Found automatically – fill in to use your own sensor." },
          grid(sensor("progress", "Progress"), sensor("remaining", "Time left")),
          grid(sensor("completion", "Ends at"), sensor("door", "Door", ["binary_sensor", "sensor"])),
        ]
      : [];
    const robotHas = [...robotSlots, ...(kind === "vacuum" && c.view !== "tile" ? [YAML("room_names")] : [])];
    const has = machine
      ? knownSlots
      : kind === "washer"
        ? slots.washer
        : robot
          ? robotHas
          : built
            ? slots[kind]
            : [];
    // what goes through a run (its progress, its time left): the main reading may be one of them
    const runs = ["dishwasher", "dryer", "oven", "washer", "vacuum", "mower"].includes(kind) || !!known.home_connect;
    // view: tile – the tile's own sections (Card, Colours, Bar, Sidebar, Actions) after the Device
    if (c.view === "tile") {
      const tile = (tileSpec.form as (c: Record<string, any>, h?: unknown) => Schema[])({
        ...c,
        __sidebar: own,
        __sidebarHead: c.panel ? undefined : sbHead,
        __sidebarTail: sbTail,
        __appliance: true,
        __machine: machine || (built && !plain) || robot || kind === "washer",
        __machineOwn: built || machine || robot,
        __device: [...head, ...entity],
        __slots: has,
        // its reading is a slot of its own (a computer's, a purifier's): not again in the tile's Status line
        __hasValue: kind === "computer" || kind === "purifier",
        __layout: [views, ...PRIMARY(c, runs), ...(runs ? [PROGRESS_OVERLAY] : [])],
      }, hass);
      // a robot's own buttons right after the bar's
      const keys = tile.map((x) => (x as { key?: string }).key);
      const at = (keys.includes("buttons") ? keys.indexOf("buttons") : keys.indexOf("layout")) + 1;
      return robot ? [...tile.slice(0, at), controls, ...tile.slice(at)] : tile;
    }
    return [
    {
      custom: "section",
      key: "appliance",
      title: "Device",
      open: true,
      schema: [
        ...head,
        ...entity,
        grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        ...has,
      ],
    },
    {
      custom: "section",
      key: "layout",
      title: "Layout",
      secondary: "Bar",
      open: true,
      schema: [
        views,
        ...PRIMARY(c, runs),
        ...(runs ? [PROGRESS_OVERLAY] : []),
      ],
    },
    ...(built || machine ? [sidebar] : []),
    ...(robot ? [controls] : []),
    {
      custom: "section",
      key: "picking",
      title: "Picking",
      secondary: c.select_group ? "" : "Optional",
      schema: [
        { custom: "hint", text: 'A tap on the bar picks its id in the group: cards in a panel show for it with the visibility condition "Picked in a group".', },
        grid({ name: "select_group", label: "Group", selector: { text: {} } }, { name: "select", label: "Id", selector: { text: {} } }),
        { name: "picked_first", label: "Picked at first", selector: { boolean: {} } },
      ],
    },
    {
      custom: "section",
      key: "actions",
      title: "Actions",
      schema: [{ name: "hold_action", selector: { ui_action: {} } }],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...part("Bars", { ...CONTROL_GLASS_FIELD, label: "Material of the controls" }),
        ...part("Bars", grid({ ...select("bar_glass", [["", "Default"], ...MATERIALS]), label: "Bar material" }, { ...COLOR_FIELD("bar_color"), label: "Bar colour" })),
        ...part("Bars", grid({ ...select("picked_glass", [["", "Default"], ...MATERIALS]), label: "Picked bar material" }, { ...COLOR_FIELD("picked_color"), label: "Picked bar colour" })),
        ...part("Bars", grid({ ...COLOR_FIELD("active_color"), label: "Colour at work" }, { ...COLOR_FIELD("fill_color"), label: "Fill colour" })),
        ...part(
          "Bars",
          grid(
            {
              ...select("fill_style", [
                ["fade", "Fading"],
                ["solid", "Solid"],
                ["glow", "Glowing towards the value"],
                ["none", "None"],
              ]),
              label: "Fill",
            },
            { name: "fill_strength", label: "Fill strength (%)", selector: { number: { min: 5, max: 100, step: 1, mode: "slider" } } },
          ),
        ),
        ...part("Icon", grid({ ...select("icon_glass", [["", "Default"], ...MATERIALS]), label: "Icon material when idle" }, { ...select("icon_on_glass", [["", "Default"], ...MATERIALS]), label: "Icon material at work" })),
        ...part("Icon", { ...COLOR_FIELD("icon_background"), label: "Icon background" }),
        ...part("Icon", ICON_FIELD("bar", "Icon colour and size (idle / at work)", true)),
        ...part("Drawer", grid({ ...select("tray_glass", [["", "Default"], ...MATERIALS]), label: "Drawer material" }, { ...COLOR_FIELD("tray_color"), label: "Drawer colour" })),
        ...part("Drawer", grid({ ...select("buttons_glass", [["", "Default"], ...MATERIALS]), label: "Buttons material" }, { ...COLOR_FIELD("buttons_color"), label: "Buttons colour" })),
        ...part("Drawer", grid({ ...select("current_glass", [["", "Default"], ...MATERIALS]), label: "Lit button material" }, { ...COLOR_FIELD("current_color"), label: "Lit button colour" })),
        ...part("Drawer", ICON_FIELD("buttons", "Button icons (lit = active)", true)),
        ...(c.progress_overlay ? part("Progress over the card", { ...COLOR_FIELD("overlay_color"), label: "Progress colour" }) : []),
        ...part("Text", TEXT_FIELD("name", "Name (picked bar = active)", true), TEXT_FIELD("state", "State (picked bar = active)", true)),
        ...part("Battery", TEXT_FIELD("battery", "Battery text"), ICON_FIELD("battery", "Battery icon")),
        // the sidebar of a coffee machine / dishwasher: its capsules (drinks, programs, options)
        ...(machine || kind === "coffee" || kind === "dishwasher"
          ? part("Sidebar", grid({ ...select("chip_glass", [["", "Default"], ...MATERIALS]), label: "Capsules material" }, { ...COLOR_FIELD("chip_color"), label: "Capsules colour" }))
          : []),
      ],
    },
    {
      custom: "section",
      key: "advanced",
      title: "Advanced",
      schema: [
        ...(["washer", "dishwasher", "dryer"].includes(kind)
          ? [
              { custom: "hint", text: "An integration whose states aren't known: the states that mean each phase. A power sensor as the entity: running above this many W." },
              { name: "run_states", label: "Running states", selector: { text: { multiple: true } } },
              { name: "pause_states", label: "Paused states", selector: { text: { multiple: true } } },
              { name: "done_states", label: "Done states", selector: { text: { multiple: true } } },
              { name: "run_above", label: "Running above", selector: { number: { min: 0, max: 3000, mode: "box", unit_of_measurement: "W" } } },
              YAML("stages"),
            ]
          : []),
        { ...GLASS_FIELD, group: "Card" },
        YAML("styles"),
      ],
    },
  ].filter((x) => !(machine || built) || !["status", "controls"].includes((x as { key?: string }).key ?? ""));
  },

};

/** The tab picked at first: one of its tabs, or an id written. */
const DEFAULT_TAB = (c: Record<string, any>): Schema => {
  const tabs = c.tabs?.length ? c.tabs : offeredTabs(c);
  const options = tabs.filter((x: any) => x?.id).map((x: any) => ({ value: x.id, label: x.name ?? x.id }));
  return { name: "default", label: "Picked at first", selector: options.length ? { select: { mode: "dropdown", custom_value: true, options } } : { text: {} } };
};

/** What a tabs card without tabs of its own shows: the choices the group's cards offer, as tabs. */
export const offeredTabs = (c: Record<string, any>): Record<string, any>[] =>
  inFloorOrder((c.group && getOptions(c.group)) || [], c.style === "vertical").map((o) =>
    // (every floor's icon only shows in the column: not one of the tab's own)
    ({ id: o.id, name: o.name, ...(o.short ? { short_name: o.short } : {}), ...(o.icon && o.id !== "all" ? { icon: o.icon } : {}) }),
  );

const AT_DOCK: Record<DockPlace, string> = { left: "At the left dock", right: "At the right dock", top: "At the top dock", bottom: "At the bottom dock" };
/** The docks of the dashboard shown, each called by where it stands on the device shown – all four edges when none is known. */
const dockChoices = (set?: DockPlace): [string, string][] => {
  const here = docksNow();
  if (!here.length) return DOCK_PLACES.map((p) => [p, AT_DOCK[p]]);
  const out: [string, string][] = here.map((d) => [d.place, AT_DOCK[d.now]]);
  if (set && AT_DOCK[set] && !here.some((d) => d.place === set)) out.push([set, AT_DOCK[set]]);
  return out;
};

export const tabsSpec: EditorSpec = {
  noGlass: true,
  defaults: { style: "segmented" },
  form: (c) => [
    {
      custom: "section",
      key: "tabs",
      title: "Tabs",
      open: true,
      schema: [
        { custom: "hint", text: 'Picks one id in the group. Cards in a panel show for it with the visibility condition "Picked in a group".', },
        grid({ name: "group", label: "Group", selector: { text: {} } }, DEFAULT_TAB(c)),
        {
          ...select("style", [
            ["segmented", "Segmented (default)"],
            ["chips", "Chips"],
            ["dropdown", "Drop-down"],
            ["vertical", "Vertical"],
          ]),
          label: "Style",
        },
        // (at a dock the dock says how its buttons look)
        ...(!c.dock && (!c.style || c.style === "segmented" || c.style === "vertical")
          ? [
              {
                ...select("show", [
                  ["", c.style === "vertical" ? "Icons (default)" : "Names (default)"],
                  c.style === "vertical" ? ["names", "Names"] : ["icons", "Icons"],
                ]),
                label: "Tabs show",
                helper: "Icons: a tab without one shows its short name",
              },
            ]
          : []),
        {
          ...select("dock", [
            ["", "In its place (default)"],
            ...dockChoices(c.dock),
          ]),
          label: "Where it shows",
          helper: "At a dock: after its buttons and in its look, while this card is on the page. On a screen without that dock the tabs show in their place.",
        },
        ...(c.dock || c.style === "vertical"
          ? []
          : [
              {
                name: "stretch",
                label: "Fill the width",
                helper:
                  "In a pop-up header: as wide as the header leaves (shared with other tabs set so) – e.g. two drop-downs across a phone",
                selector: { boolean: {} },
              },
            ]),
        {
          custom: "hint",
          text: c.tabs?.length
            ? "The card's own tabs. Remove them all and it shows what the group's cards offer again."
            : offeredTabs(c).length
              ? "These come by themselves, from the cards that use this group. Change one and they all become the card's own."
              : "No tabs listed: it shows the choices the group's cards offer.",
        },
        { custom: "list", list: "tabs" },
      ],
    },
    {
      custom: "section",
      key: "count",
      title: "What is on",
      schema: [
        {
          ...select("count_on", [
            ["", "Nothing (default)"],
            ["lights", "Lights that are on"],
            ["devices", "Every device that is on"],
          ]),
          label: "Number after a tab",
          helper: "Counted from the cards each tab shows",
        },
        ...(c.count_on && c.style !== "chips"
          ? [grid({ name: "count_icon", label: "Icon", selector: { icon: { placeholder: c.count_on === "devices" ? "mdi:power" : "mdi:lightbulb" } } }, { ...COLOR_FIELD("count_color"), label: "Icon colour", group: "What is on" })]
          : []),
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...part("Tabs", grid({ ...select("tabs_glass", [["", "Default"], ...MATERIALS]), label: "Tabs material" }, { ...COLOR_FIELD("tabs_color"), label: "Tabs colour" })),
        ...part("Tabs", grid({ ...select("tab_glass", [["", "Default"], ...MATERIALS]), label: "Chosen tab material" }, { ...COLOR_FIELD("tab_color"), label: "Chosen tab colour" })),
        ...part("Tabs", TEXT_FIELD("tab", "Tab text", true), ICON_FIELD("tab", "Tab icons", true)),
      ],
    },
  ],
  lists: [
    {
      name: "tabs",
      title: "Tabs",
      initial: offeredTabs,
      emptied: true,
      label: (t) => t.name ?? t.id ?? "Tab",
      create: () => ({ id: "" }),
      item: () => [
        { name: "id", selector: { text: {} } },
        grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        { name: "short_name", label: "Short name", helper: "Shown instead where the name doesn't fit (All devices: Devices)", selector: { text: {} } },
      ],
    },
  ],
};

export const roomMapSpec: EditorSpec = {
  defaults: { satellite: true },
  form: (c) => {
    const lawn = String(c.entity ?? "").startsWith("lawn_mower.");
    return [
      {
        custom: "section",
        key: "robot",
        title: "Robot",
        open: true,
        schema: [
          { name: "entity", selector: { entity: { domain: ["vacuum", "lawn_mower"] } } },
          lawn ? { name: "tracker", selector: { entity: { domain: "device_tracker" } } } : { name: "map", selector: { entity: { domain: "image" } } },
          YAML("room_names"),
        ],
      },
      {
        custom: "section",
        key: "controls",
        title: "Choices and settings",
        schema: [
          { custom: "hint", text: "Choices: select entities under the map. Settings (mower): its number entities, set before mowing." },
          YAML("options"),
          ...(lawn ? [YAML("settings")] : []),
        ],
      },
      {
        custom: "section",
        key: "mapview",
        title: "Map",
        schema: lawn
          ? [
              { name: "satellite", label: "Aerial picture under the zones", selector: { boolean: {} } },
              grid({ name: "tiles", label: "Aerial picture", helper: "esri (default), cuzk, or a {z}/{y}/{x} URL", selector: { text: {} } }, { name: "max_zoom", selector: { number: { min: 12, max: 21, mode: "box" } } }),
            ]
          : [{ name: "picture", label: "The robot's own map picture", selector: { boolean: {} } }],
      },
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          ...part("Map", { ...COLOR_FIELD("accent_color"), label: "Picked rooms colour" }, TEXT_FIELD("map", "Room names on the map", true, false)),
          // the setting bars: a mower's (settings); the choices: only when there are some
          ...(lawn && c.settings
            ? part(
                "Settings",
                grid({ ...select("settings_glass", [["", "Default"], ...MATERIALS]), label: "Setting bars material" }, { ...COLOR_FIELD("settings_color"), label: "Setting bars colour" }),
                { ...COLOR_FIELD("settings_fill_color"), label: "Setting bars fill colour" },
                TEXT_FIELD("setting", "Setting value text"),
                ICON_FIELD("setting", "Setting icons"),
                ICON_FIELD("steps", "− / + icons"),
              )
            : []),
          ...(!c.options?.length ? [] : part(
            "Choices",
            grid({ ...select("options_glass", [["", "Default"], ...MATERIALS]), label: "Choices material" }, { ...COLOR_FIELD("options_color"), label: "Choices colour" }),
            TEXT_FIELD("option_name", "Choice name text"),
            TEXT_FIELD("option", "Choice value text"),
            ICON_FIELD("option", "Choice icons"),
            ICON_FIELD("chevron", "Chevron icon"),
            TEXT_FIELD("menu", "Menu text", true),
          )),
          ...part("Rooms", grid({ ...select("rooms_glass", [["", "Default"], ...MATERIALS]), label: "Room pills material" }, { ...COLOR_FIELD("rooms_color"), label: "Room pills colour" })),
          ...part("Rooms", grid({ ...select("picked_glass", [["", "Default"], ...MATERIALS]), label: "Picked pill material" }, { ...COLOR_FIELD("picked_color"), label: "Picked pill colour" })),
          ...part("Rooms", TEXT_FIELD("room", "Room pill text", true), ICON_FIELD("room", "Robot icon in a pill")),
          ...part("Button", grid({ ...select("button_glass", [["", "Default"], ...MATERIALS]), label: "Clean button material" }, { ...COLOR_FIELD("button_color"), label: "Clean button colour" })),
          ...part("Button", TEXT_FIELD("button", "Button text"), ICON_FIELD("button", "Button icon")),
        ],
      },
      { custom: "section", key: "advanced", title: "Advanced", schema: [{ name: "service", selector: { text: {} } }, { ...GLASS_FIELD, group: "Card" }] },
    ];
  },
};

export const timerSpec: EditorSpec = {
  parts: TIMER_PARTS,
  defaults: { max_minutes: 60 },
  form: () => [
    {
      name: "entities",
      label: "Timers",
      helper: "Timer helpers (Settings → Helpers → Timer). Several: chips at the top pick the one on the dial",
      selector: { entity: { domain: "timer", multiple: true } },
    },
    grid({ name: "name", selector: { text: {} } }, { ...COLOR_FIELD("color"), label: "Arc colour", helper: "Default: the dashboard's accent" }),
    grid(
      { name: "max_minutes", label: "Arc's end (minutes)", selector: { number: { min: 5, max: 240, step: 5, mode: "box" } } },
      { name: "presets", label: "Quick starts (minutes)", helper: "E.g. [1, 3, 5, 10] – a tap starts the timer at once", selector: { object: {} } },
    ),
    ...part(
      "Buttons",
      grid({ ...select("buttons_glass", [["", "Default"], ...MATERIALS]), label: "Buttons material" }, { ...COLOR_FIELD("buttons_color"), label: "Buttons colour" }),
    ),
    ...part(
      "Timer chips",
      grid({ ...select("chips_glass", [["", "Default"], ...MATERIALS]), label: "Picked chip material" }, { ...COLOR_FIELD("chips_color"), label: "Picked chip colour" }),
    ),
  ],
};

export const thermostatSpec: EditorSpec = {
  parts: THERMOSTAT_PARTS,
  defaults: {
    hours: 24,
    graph: true,
    active_color: "orange",
    controls: "bottom",
    show_name: true,
    show_toggle: true,
    number_tint: 55,
    layout: "tile",
    show_modes: true,
    glow: true,
    dial_rims: true,
    animate_entrance: true,
    animations: true,
    show_saving: true,
    haptics: true,
  },
  form: (c) => {
    const climate = String(c.entity ?? "").startsWith("climate.");
    // dial and low: a climate only; everything else (a sensor too) is the tile with the graph
    // the set point's look: glass or text, its font and weight – the dial's glass by default, the stepper's text
    const numberSize = {
      name: "number_size",
      label: "Number size",
      helper: "px. Empty: as big as the card allows",
      selector: { number: { min: 24, max: 200, step: 2, mode: "box", unit_of_measurement: "px" } },
    };
    const numberColor = { ...COLOR_FIELD("number_color"), label: "Number colour", helper: "Tints the glass digits, colours plain ones. Empty: by what lies under the number" };
    const glassNumber = (dial: boolean) => (dial && !c.number_glass) || c.number_glass === "liquid-gl" || c.number_glass === "dark-liquid-gl";
    const numberPart = (dial: boolean) =>
      part(
        "Number",
        grid(
          {
            ...mat("number_glass", "Number material", dial ? "Default (liquid glass)" : "Default (text)"),
            helper: dial ? "The set point. Default: liquid glass (WebGL) – rods of glass bent into the digits; any other: plain text" : "The number. Liquid glass (WebGL): rods of glass bent into the digits; any other: plain text",
          },
          numberColor,
          ...(glassNumber(dial) && c.number_color && c.number_color !== "none"
            ? [{ name: "number_tint", label: "Colour strength", helper: "Low: clear glass with a light tint; 100: the full colour", selector: { number: { min: 5, max: 100, step: 1, mode: "slider", unit_of_measurement: "%" } } }]
            : []),
          {
            ...select("number_font", [
              ["", "SF Pro Rounded (default)"],
              ["classic", "Classic (the system's)"],
            ]),
            label: "Font",
            helper: "Rounded: SF Pro Rounded, bundled; classic: SF Pro, Segoe UI or Roboto, as the device has it",
          },
          {
            ...select("number_digits", [
              ["", "The font's (default)"],
              ["even", "Even rods"],
            ]),
            label: "Glass digits",
            helper: "The font's own figures, or one rod of the same width all along each digit (glass only)",
          },
          numberSize,
          { name: "number_x", label: "Number position X", helper: "px from its place: right, with a minus left", selector: { number: { min: -300, max: 300, step: 1, mode: "box", unit_of_measurement: "px" } } },
          { name: "number_y", label: "Number position Y", helper: "px from its place: down, with a minus up", selector: { number: { min: -300, max: 300, step: 1, mode: "box", unit_of_measurement: "px" } } },
          {
            ...select("number_unit", [
              ["", "°C / °F (default)"],
              ["degree", "° only"],
              ["none", "None"],
            ]),
            label: "Unit",
            helper: "°C or °F as Home Assistant has it",
          },
          {
            ...select("number_decimals", [
              ["", "Automatic (21, 20.9)"],
              ["fixed", "Always one (21.0)"],
            ]),
            label: "Decimals",
            helper: "Always one: the number keeps its width as it changes",
          },
          {
            ...select("number_spacing", [
              ["", "Optical (default)"],
              ["tabular", "Tabular"],
            ]),
            label: "Digit spacing",
            helper: "Optical: the same gap between any two characters (1 and the point closer); tabular: every digit as wide (glass only)",
          },
        ),
      );
    const layout = climate && (c.layout === "dial" || c.layout === "stepper" || c.layout === "room" || c.layout === "ruler") ? c.layout : "tile";
    const tile = layout === "tile";
    // the ruler is the dial laid straight: the same parts
    const turns = layout === "dial" || layout === "ruler";
    const mat = (key: string, label: string, def = "Default") => ({ ...select(key, [["", def], ...MATERIALS]), label });
    return [
      {
        custom: "section",
        key: "thermostat",
        title: "Thermostat",
        open: true,
        schema: [
          { name: "entity", selector: { entity: { domain: ["climate", "sensor"] } } },
          { name: "temperature_entity", helper: "Default: the thermostat's own current temperature", selector: { entity: { domain: "sensor" } } },
          tile ? grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }) : { name: "name", selector: { text: {} } },
          tile ? { name: "show_name", selector: { boolean: {} } } : grid({ name: "show_name", selector: { boolean: {} } }, { name: "show_toggle", label: "On / off switch", helper: layout === "stepper" ? "In the top right corner – without it the bar runs the card's full height" : "In the top right corner", selector: { boolean: {} } }),
        ],
      },
      {
        custom: "section",
        key: "layout",
        title: "Layout",
        open: true,
        schema: [
          ...(climate
            ? [
                select("layout", [
                  ["tile", "Tile – the temperature and a graph"],
                  ["dial", "Dial – drag the target temperature along the arc, modes below"],
                  ["ruler", "Ruler – a straight scale under a glass slider, modes beside the number"],
                  ["stepper", "Minimal – one big number, ▲ / ▼ beside it"],
                  ["room", "Room – the temperature and humidity, the day's graph, the target with − / +"],
                ]),
              ]
            : []),
          ...(layout === "stepper" ? [{ name: "label", label: "Text under the name", helper: "Default: Now and what it's doing (Heating, Idle…)", selector: { text: {} } }] : []),
          ...(layout === "room"
            ? [
                grid(
                  { name: "device_name", label: "Device", helper: "Before what it's doing: Air conditioner · Cooling", selector: { text: {} } },
                  { name: "show_humidity", label: "Humidity", helper: "Top right", selector: { boolean: {} } },
                ),
                ...(c.show_humidity === false ? [] : [{ name: "humidity_entity", label: "Humidity sensor", helper: "Default: the thermostat's own humidity", selector: { entity: { domain: "sensor" } } }]),
                grid(
                  { ...select("device_kind", [["", "None"], ["heat_pump", "Heat pump"], ["aircon", "Air conditioner"]]), label: "Device kind", helper: "Its sidebar: rows laid out for the kind, filled from the device" },
                  ...(c.device_kind ? [{ name: "device_entity", label: "The device's entity", helper: "Default: the card's entity", selector: { entity: {} } }] : []),
                ),
                { name: "link_name", label: "Link under the target", helper: "e.g. Air conditioner settings", selector: { text: {} } },
                ...(c.link_name ? [{ name: "link_action", label: "The link opens", helper: c.device_kind ? "Default: the device's sidebar" : undefined, selector: { ui_action: {} } }] : []),
              ]
            : []),
          ...(turns
            ? [
                grid({ name: "label", label: "Text under the name", selector: { text: {} } }, { name: "show_modes", label: "Show the mode pill", selector: { boolean: {} } }),
                ...(c.show_modes === false
                  ? []
                  : [
                      {
                        name: "modes",
                        label: "Mode buttons",
                        helper: "Which ones and in what order – empty: the thermostat's own, up to 4. Fewer buttons are wider.",
                        selector: {
                          select: {
                            multiple: true,
                            mode: "list",
                            options: [
                              { value: "cool", label: "Cooling" },
                              { value: "heat", label: "Heating" },
                              { value: "heat_cool", label: "Heat / cool" },
                              { value: "auto", label: "Auto" },
                              { value: "dry", label: "Dry" },
                              { value: "fan_only", label: "Airflow" },
                            ],
                          },
                        },
                      },
                    ]),
              ]
            : []),
          ...(tile
            ? [
                grid(
                  {
                    ...select("controls", [
                      ["bottom", "Controls under the graph"],
                      ["top", "Controls above the graph"],
                    ]),
                    label: "Controls",
                  },
                  { name: "compact", label: "Compact", helper: "Smaller – for phones", selector: { boolean: {} } },
                ),
                ...(String(c.entity ?? "").startsWith("sensor.")
                  ? [{ name: "inline_value", label: "Value on the name's line", helper: "For a sensor: no icon, the graph right under the name", selector: { boolean: {} } }]
                  : []),
                { name: "min_max", label: "Highest and lowest", helper: "↑ / ↓ over the last hours set here – empty: hidden", selector: { number: { min: 1, max: 168, mode: "box", unit_of_measurement: "h" } } },
              ]
            : []),
        ],
      },
      ...(tile || layout === "room"
        ? [
            {
              custom: "section",
              key: "graph",
              title: "Graph",
              open: c.graph !== false,
              schema: [
                grid(
                  { name: "graph", label: "Show the graph", selector: { boolean: {} } },
                  { name: "hours", label: "Graph period", selector: { number: { min: 1, max: 168, mode: "box", unit_of_measurement: "h" } } },
                ),
                ...(c.graph === false
                  ? []
                  : [
                      { name: "graph_entities", label: "More entities in the graph", helper: "Numbers as a line, on / off as shaded areas (e.g. when the heating ran)", selector: { entity: { multiple: true } } },
                      grid(
                        { name: "min_range", label: "Smallest range (°)", helper: "Small changes don't look big", selector: { number: { min: 0, max: 20, step: 0.5, mode: "box" } } },
                        { name: "smoothing", label: "Smoothing", helper: "0 = the raw values", selector: { number: { min: 0, max: 12, mode: "box" } } },
                      ),
                      ...part("Graph", { ...COLOR_FIELD("graph_color"), label: "Graph colour" }),
                    ]),
              ],
            },
            {
              custom: "section",
              key: "colours",
              title: "Value and active state",
              schema: [
                { name: "precision", label: "Decimal places", selector: { number: { min: 0, max: 2, mode: "box" } } },
                { custom: "hint", text: "When the tile shows as active (its icon lit and glowing). Empty: while the thermostat heats or cools. The colour is under Appearance." },
                { ...YAML("active"), label: "Active when (a condition, YAML)" },
                ...part("Icon", { ...COLOR_FIELD("active_color"), label: "Colour when active" }),
              ],
            },
          ]
        : []),
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          GLASS_FIELD,
          ...(tile
            ? [
                ...part("Bar", grid({ ...mat("pill_glass", "Bar material"), helper: "The bar with the − / + buttons" }, { ...COLOR_FIELD("pill_color"), label: "Bar colour", helper: "Tints a CSS material" })),
                ...part("Icon", grid(mat("icon_glass", "Icon material when off"), mat("icon_on_glass", "Icon material when on"))),
                ...part("Icon", { ...COLOR_FIELD("icon_background"), label: "Icon background" }),
                ...part("− / + buttons", grid(mat("buttons_glass", "− / + buttons material"), { ...COLOR_FIELD("buttons_color"), label: "Buttons colour", helper: "Tints a CSS material" })),
              ]
            : c.show_toggle === false
              ? []
              : [
                ...part("Switch", grid({ ...mat("toggle_glass", "Switch material"), helper: "Default: liquid glass (WebGL)" }, { ...COLOR_FIELD("toggle_color"), label: "Switch colour", helper: "Tints a CSS material" })),
              ]),
          ...(turns
            ? [
                ...part(
                  "Handle",
                  grid(
                    { ...mat("handle_glass", "Knob material"), helper: "The bead on the ring. Default: liquid glass (WebGL), bending the scale under it" },
                    { ...COLOR_FIELD("handle_color"), label: "Handle colour", helper: "Tints a CSS material" },
                  ),
                ),
                ...numberPart(true),
                ...(c.show_modes === false
                  ? []
                  : part(
                      "Mode buttons",
                      grid(
                        { ...mat("modes_glass", "Mode pill material", "Default (liquid glass)"), helper: "The pill at the bottom right that opens the modes" },
                        { ...COLOR_FIELD("modes_color"), label: "Mode buttons colour", helper: "Tints a CSS material" },
                      ),
                    )),
              ]
            : []),
          ...(layout === "room"
            ? [
                ...part("Number", grid(numberSize, numberColor)),
                ...part(
                  "Divider",
                  grid(
                    {
                      ...select("divider", [
                        ["", "Line (default)"],
                        ["fade", "Line fading at the ends"],
                        ["groove", "Groove pressed into the card"],
                        ["glass", "Glass bar"],
                        ["none", "None"],
                      ]),
                      label: "Under the graph",
                    },
                    { name: "divider_thickness", label: "Thickness (px)", selector: { number: { min: 1, max: 10, step: 1, mode: "box" } } },
                    ...(c.divider === "glass" ? [mat("divider_glass", "Material", "Default (frosted)")] : []),
                    { ...COLOR_FIELD("divider_color"), label: "Colour" },
                  ),
                ),
                ...part("− / + buttons", grid(mat("buttons_glass", "Material", "Default (quiet pill, + in the card's colour)"), { ...COLOR_FIELD("buttons_color"), label: "Colour", helper: "Tints a CSS material" })),
              ]
            : []),
          ...(layout === "stepper"
            ? [
                ...part("Bar", grid({ ...mat("pill_glass", "Bar material", "Default (flat)"), helper: "The upright bar with ▲ / ▼" }, { ...COLOR_FIELD("pill_color"), label: "Bar colour", helper: "Tints a CSS material" })),
                ...part("▲ / ▼ buttons", grid(mat("buttons_glass", "▲ / ▼ buttons material", "Default (frosted)"), { ...COLOR_FIELD("buttons_color"), label: "Buttons colour", helper: "Tints a CSS material" })),
                ...numberPart(false),
              ]
            : []),
          // dial and stepper: the card's colour and glow, the modes' colours, the animations
          ...(layout === "tile"
            ? []
            : [
                ...part(
                  "Card",
                  grid(
                    {
                      ...select("color_source", [
                        ["", "Accent, else the mode's (default)"],
                        ["mode", "The mode's colour"],
                      ]),
                      label: "Colour",
                      helper: "The dock's accent – or always the mode's own colour (cooling blue, heating orange…)",
                    },
                    ...(layout === "room" ? [] : [{ name: "glow", label: "Glow", helper: turns ? "A soft breath of the colour from where the ring comes" : "Behind the number", selector: { boolean: {} } }]),
                  ),
                ),
                ...(turns
                  ? [
                      ...part(
                        "Dial",
                        grid(
                          { ...COLOR_FIELD("dial_band_color"), label: "Band", helper: "The recessed band with the scale" },
                          { ...COLOR_FIELD("dial_tick_color"), label: "Ticks" },
                          { ...COLOR_FIELD("dial_way_color"), label: "Ticks still to go", helper: "Between the room's temperature and the set point. Default: the card's colour" },
                          { ...COLOR_FIELD("dial_now_color"), label: "The room's tick" },
                          { name: "dial_rims", label: "Edges catch the light", selector: { boolean: {} } },
                          ...(layout === "ruler"
                            ? []
                            : [
                                { name: "dial_x", label: "Dial position X", helper: "The scale with its knob, px from its place: right, with a minus left", selector: { number: { min: -300, max: 300, step: 1, mode: "box", unit_of_measurement: "px" } } },
                                { name: "dial_y", label: "Dial position Y", helper: "The scale with its knob, px from its place: down, with a minus up", selector: { number: { min: -300, max: 300, step: 1, mode: "box", unit_of_measurement: "px" } } },
                              ]),
                        ),
                      ),
                      ...part("Handle", { name: "handle_zoom", label: "Magnification", helper: "How much the knob's glass enlarges the scale. Default 1.55", selector: { number: { min: 1, max: 2.5, step: 0.05, mode: "slider" } } }),
                    ]
                  : layout === "stepper"
                    ? [
                        ...part("Bar", { ...COLOR_FIELD("pill_fill_color"), label: "Fill colour", helper: "Default: the card's colour" }),
                        ...part("▲ / ▼ buttons", grid({ name: "up_icon", label: "▲ icon", selector: { icon: {} } }, { name: "down_icon", label: "▼ icon", selector: { icon: {} } })),
                      ]
                    : []),
                ...part(
                  "Mode colours",
                  grid(
                    { ...COLOR_FIELD("cool_color"), label: "Cooling" },
                    { ...COLOR_FIELD("heat_color"), label: "Heating" },
                    { ...COLOR_FIELD("heat_cool_color"), label: "Heat / cool" },
                    { ...COLOR_FIELD("auto_color"), label: "Auto" },
                    { ...COLOR_FIELD("dry_color"), label: "Dry" },
                    { ...COLOR_FIELD("fan_only_color"), label: "Airflow" },
                  ),
                ),
              ]),
          ...animationsPart(
            c,
            ...(tile || layout === "room" ? [] : [{ name: "animate_entrance", label: "Entrance", helper: turns ? "The number counts up, the scale turns in" : "The number counts up, the bar fills", selector: { boolean: {} } }]),
            {
              ...select("animate_set", [
                ["", "Roll over (default)"],
                ["none", "None"],
              ]),
              label: "Setting the temperature",
              helper: "The digits that change roll over, as an odometer",
            },
            {
              ...select("animate_now", [
                ["", "Melt (default)"],
                ["roll", "Roll over"],
                ["none", "None"],
              ]),
              label: "The room's temperature changing",
              helper: "Melt: the glass flows into the next number (plain text rolls over)",
            },
          ),
        ],
      },
      ...(tile
        ? []
        : [
            {
              custom: "section",
              key: "behaviour",
              title: "Behaviour",
              schema: [
                grid(
                  {
                    name: "hold_time",
                    label: "Set point stays (s)",
                    helper: turns ? "Then the room's temperature comes back. Default 2.5" : "Then the room's temperature comes back. Default 1.7",
                    selector: { number: { min: 0, max: 15, step: 0.5, mode: "box" } },
                  },
                  { name: "show_saving", label: "Sending and Saved", helper: "Three dots while it's on its way, then Saved", selector: { boolean: {} } },
                  { name: "haptics", label: "Haptics", helper: "A tick on the phone with each step", selector: { boolean: {} } },
                ),
              ],
            },
          ]),
      ...(tile ? [{ custom: "section", key: "actions", title: "Actions", schema: actionFields(c, ["tap_action", "hold_action", "double_tap_action"]) }] : []),
      { custom: "section", key: "advanced", title: "Advanced", schema: [...(tile ? [CONTROL_GLASS_FIELD] : []), YAML("styles")] },
    ];
  },
};

/** The player right in another card's sidebar shows Player, Play together and Library as its tabs (glass-media's _tabbed). */
const mediaTabbed = (c: Record<string, any>, place?: CardPlace): boolean =>
  place === "sidebar" && (c.layout ?? "card") === "card" && c.show !== "library" && c.speaker_panel !== "menu" && (c.sidebar_tabs ?? c.show !== "player");

export const mediaSpec: EditorSpec = {
  parts: MEDIA_PARTS,
  lists: [
    {
      name: "speaker_images",
      title: "Speaker photos",
      label: (s) => s.name || shortId(s.entity) || tr("Speaker"),
      create: () => ({ entity: "" }),
      item: () => [
        { name: "entity", label: "Speaker", selector: { entity: { domain: "media_player" } } },
        { name: "image", label: "Photo", helper: "URL of a photo without a background (PNG / WebP with transparency), e.g. /local/devices/sonos-era-100.png", selector: { text: {} } },
        { name: "name", label: "Name in the sidebar", selector: { text: {} } },
      ],
    },
    {
      name: "tv_sources",
      title: "Soundbars",
      label: (t) => (t.speaker ? shortId(t.speaker) : tr("The card's player")),
      create: () => ({ sources: [] }),
      item: () => [
        { name: "speaker", label: "Soundbar", helper: "Empty: the card's player", selector: { entity: { domain: "media_player" } } },
        {
          name: "tv",
          label: "TV",
          helper: "Optional: with it, only the devices on the input shown count – an Apple TV paused behind the PlayStation stays hidden",
          selector: { entity: { domain: "media_player" } },
        },
      ],
    },
    {
      name: "sources",
      title: "Devices on the TV",
      label: (s) => [shortId(s.entity) || tr("Device"), s.input].filter(Boolean).join(" · "),
      create: () => ({ entity: "" }),
      item: (_s, parent) => [
        { name: "entity", label: "Device", helper: "An Apple TV, a PlayStation – or Plex, YouTube on it", selector: { entity: { domain: "media_player" } } },
        parent?.tv
          ? { name: "input", label: "The TV's input", helper: "Where the device is plugged in, as the TV calls it", selector: { state: { entity_id: parent.tv, attribute: "source" } } }
          : { name: "input", label: "The TV's input", helper: "As the TV entity calls it (its source) – pick the TV above for a list", selector: { text: {} } },
      ],
    },
  ],
  sidebarSections: ["controls"],
  // what the card does with a setting left out – some of it depends on where it sits and on its other settings
  defaults: (c, place) => ({
    layout: "card", show: "all", art_background: true, speakers: true, speaker_panel: "sidebar", library: true, library_layout: "sheet", library_close: 8, visualizer: true, clock: true, follow_playing: true, volume_bar: "row",
    sidebar_tabs: c.show !== "player",
    sidebar_player: c.layout === "tile",
    sidebar_library: mediaTabbed(c, place) || c.show === "player",
  }),
  form: (c, _hass, place) => {
    const tile = c.layout === "tile";
    const screen = c.layout === "screen";
    const show = tile || screen ? "player" : (c.show ?? "all");
    const hasPlayer = show !== "library";
    // its speakers and library open in the sidebar (not a menu over the card; the screen has none)
    const sb = c.speaker_panel !== "menu" && !screen;
    // in another card's sidebar: Player, Play together and Library are its tabs
    const tabbed = mediaTabbed(c, place);
    const sbPlayer = sb && !tabbed && (c.sidebar_player ?? tile);
    const sbLibrary = sb && (tabbed ? c.library !== false && c.sidebar_library !== false : (c.sidebar_library ?? c.show === "player"));
    // a library of the card's own: a sheet over the player, below it, or alone
    const ownLibrary = !tile && !screen && !tabbed && (show === "library" || (show === "all" && c.library !== false));
    const below = ownLibrary && show === "all" && c.library_layout === "below";
    const more = new Set([c.entity, ...(c.entities ?? [])].filter(Boolean)).size > 1;
    return [
      {
        custom: "section",
        key: "player",
        title: "Player",
        open: true,
        schema: [
          { name: "entity", label: "Player", selector: { entity: { domain: "media_player" } } },
          {
            name: "entities",
            label: "More players",
            helper: "It shows the one playing; a tap on the player's name picks another",
            selector: { entity: { domain: "media_player", multiple: true } },
          },
          ...(more
            ? [
                {
                  name: "follow_playing",
                  label: "Move to the one playing",
                  helper: "Off: always the player above – another one only while you picked it",
                  selector: { boolean: {} },
                },
              ]
            : []),
          grid(
            { name: "name", label: "Name", selector: { text: {} } },
            {
              ...select("layout", [
                ["card", "Card – cover, controls and volume"],
                ["tile", "Tile – one pill, drag it for the volume"],
                ["screen", "Screen – the whole screen, for a screensaver"],
              ]),
              label: "Layout",
            },
          ),
          ...(screen ? [{ name: "clock", label: "Time and date", selector: { boolean: {} } }] : []),
          ...(tile || screen
            ? []
            : [
                {
                  ...select("show", [
                    ["all", "All – the player with its library"],
                    ["player", "The player alone"],
                    ["library", "The library alone"],
                  ]),
                  label: "Show",
                  helper: "Two cards with the same players are linked: a player picked in one shows in the other – the player on one side of a pop-up, its library on the other",
                },
                {
                  name: "fill_height",
                  label: "Fill the screen's height",
                  helper: "The card reaches down to the dock (glass-dock, Bubble Card's buttons) or the screen's bottom – a phone's whole screen for the player and its library",
                  selector: { boolean: {} },
                },
              ]),
        ],
      },
            {
              custom: "section",
              key: "controls",
              title: "Controls",
              schema: [
                // (the tile has no menu of its own: only to get back from one)
                ...(screen || (tile && sb)
                  ? []
                  : [
                      {
                        ...select("speaker_panel", [
                          ["sidebar", "Sidebar – a tile with each speaker's photo"],
                          ["menu", "Menu over the card"],
                        ]),
                        label: "Speaker list",
                        helper: "Where the players to pick and the speakers to group show",
                      },
                    ]),
                // right in another card's sidebar: its tabs there (the player or the library alone has none by itself)
                ...(sb && place === "sidebar" && !tile && show !== "library"
                  ? [
                      {
                        name: "sidebar_tabs",
                        label: "Tabs in a sidebar",
                        helper: "The player is the first tab, the ones switched on below come after it. Off: the player without tabs",
                        selector: { boolean: {} },
                      },
                    ]
                  : []),
                ...(sb && !tabbed && !tile
                  ? [
                      {
                        name: "sidebar_player",
                        label: "Player in the sidebar",
                        helper: "A tab with the whole player: the cover, seeking, previous and next, the volume",
                        selector: { boolean: {} },
                      },
                    ]
                  : []),
                ...(sb
                  ? [{ name: "speakers", label: "Play together in the sidebar", helper: "A tab with the speakers of the same kind to play along", selector: { boolean: {} } }]
                  : screen || tile || show === "library"
                    ? []
                    : [{ name: "speakers", label: "Speakers to group", helper: "The button by the volume: speakers of the same kind to play along", selector: { boolean: {} } }]),
                ...(sb
                  ? [
                      {
                        // (`library: false` takes the tab away too: that one is switched then)
                        name: tabbed && c.library === false ? "library" : "sidebar_library",
                        label: "Library in the sidebar",
                        helper: tabbed || tile || !hasPlayer ? "A tab with the player's playlists, albums and artists" : "A tab with the player's playlists, albums and artists – a tap on the player opens it",
                        selector: { boolean: {} },
                      },
                      {
                        ...select("sidebar_tab", [
                          ["", "Automatic"],
                          ...(tabbed || sbPlayer ? ([["player", "Player"]] as [string, string][]) : []),
                          ...(!tabbed || more ? ([["play", "Speakers"]] as [string, string][]) : []),
                          ...(c.speakers === false ? [] : ([["group", "Play together"]] as [string, string][])),
                          ...(sbLibrary ? ([["library", "Library"]] as [string, string][]) : []),
                        ]),
                        label: "Sidebar opens on",
                        helper: tabbed ? "The tab shown first. Automatic: Player" : "The tab shown first. Automatic: Player where there is one, Library after a tap on the player, else Speakers",
                      },
                    ]
                  : []),
                ...(tile || !hasPlayer
                  ? []
                  : [
                      {
                        name: "visualizer",
                        label: "Visualizer",
                        helper: "A tap on the cover shows its colours moving to the music, a swipe another look – off: the tap action",
                        selector: { boolean: {} },
                      },
                    ]),
                ...(hasPlayer
                  ? [
                      {
                        name: "media_keys",
                        label: "Keyboard media keys",
                        helper: "Play / pause, next and previous on a computer's keyboard play on this player – also with the window minimised or the pop-up closed. The tab plays silence for it (a speaker on the tab); after loading, one click on the page",
                        selector: { boolean: {} },
                      },
                    ]
                  : []),
              ],
            },
      ...(!sbLibrary && (tile || screen || tabbed || show === "player")
        ? []
        : [
            {
              custom: "section",
              key: "library",
              title: "Library",
              schema: [
                ...(show === "all" && !tabbed
                  ? [
                      {
                        name: "library",
                        label: "Library",
                        helper: "The player's playlists, albums and artists in rows – open while nothing plays, a handle on top while it does",
                        selector: { boolean: {} },
                      },
                    ]
                  : []),
                ...(show === "all" && ownLibrary
                  ? [
                      grid(
                        {
                          ...select("library_layout", [
                            ["sheet", "A sheet over the player, its handle on top"],
                            ["below", "Below the player"],
                          ]),
                          label: "Library layout",
                        },
                        ...(below
                          ? []
                          : [
                              {
                                name: "library_close",
                                label: "Hide the library after",
                                helper: "Opened while something plays (0 = it stays open)",
                                selector: { number: { min: 0, max: 120, mode: "box", unit_of_measurement: "s" } },
                              }
                            ]),
                      ),
                    ]
                  : []),
                ...(ownLibrary || sbLibrary
                  ? [
                      {
                        name: "library_from",
                        label: "Library from",
                        helper: "Another player's library for the other players – YouTube Music on a Sonos: a tap plays it through that player on the one picked",
                        selector: { entity: { domain: "media_player" } },
                      },
                      { ...YAML("library_sections"), label: "Library rows", helper: "Which rows, in this order (their titles); empty: all of them, played and new first" },
                      { ...YAML("favorites"), label: "Favorites", helper: "Your own covers: the first row of the library" },
                    ]
                  : []),
              ],
            },
          ]),
      {
        custom: "section",
        key: "music_assistant",
        title: "Music Assistant",
        schema: [
          {
            custom: "hint",
            text: "Optional. With Music Assistant's address and a token the card talks to Music Assistant itself: the rows of its home (your mixes, top picks), every playlist and album opens to its tracks, a track plays the playlist on from there, the kind of each player. The token is stored in the dashboard's configuration in plain text – anyone who can open the dashboard's settings, or read the network traffic of a dashboard on plain http, can read it and control Music Assistant with it. Fill it in only if that's fine with you.",
          },
          grid(
            {
              name: "music_assistant_url",
              label: "Music Assistant address",
              helper: "e.g. http://192.168.1.10:8095 – the browser must reach it (a dashboard on https can't reach plain http)",
              selector: { text: { type: "url" } },
            },
            {
              name: "music_assistant_token",
              label: "Music Assistant token",
              helper: "Made in Music Assistant: Settings → profile → tokens",
              selector: { text: { type: "password" } },
            },
          ),
        ],
      },
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          ...(screen ? [] : [GLASS_FIELD, ...part("Card", { name: "art_background", label: "Blurred cover behind the glass", selector: { boolean: {} } })]),
          ...(screen || c.art_background === false
            ? []
            : part(
                "Card",
                {
                  ...select("art_glass", [
                    ["", "Automatic – light by day, dark at night"],
                    ["liquid", "Liquid glass – the cover's colours"],
                    ["dark-liquid", "Dark liquid glass – the cover's colours"],
                  ]),
                  label: "Material with the cover",
                  helper: "The glass the blurred cover lights; in a panel (a pop-up's side) the whole panel",
                },
              )),
          ...part(
            "Buttons",
            grid(
              { ...select("controls_glass", [["", "Default"], ...MATERIALS]), label: "Buttons and bars material", helper: "Default: liquid glass (WebGL) over the blurred cover; dark at night" },
              { ...COLOR_FIELD("controls_color"), label: "Buttons colour" },
              { ...COLOR_FIELD("accent_color"), label: "Bars' fill colour", helper: "Default: the cover's colour",
              },
              {
                ...COLOR_FIELD("play_color"),
                label: "Play button colour",
                helper: "Default: graphite by day, light at night", },
            ),
            // (upright only beside a player of its own height: not with the library below it, nor filling the screen)
            ...(screen || tile || !hasPlayer || below || c.fill_height
              ? []
              : [
                  { ...select("volume_bar", [["row", "Under the player"], ["vertical", "Upright at the right"]]), label: "Volume bar", helper: "Upright: not on a phone, where the card stacks" },
                  ...(c.volume_bar === "vertical"
                    ? part(
                        "Volume bar",
                        grid(
                          {
                            ...select("volume_glass", [["", "Default"], ...MATERIALS]),
                            label: "Volume bar material",
                            helper: "Default: liquid glass (WebGL) over the blurred cover, frosted on the card's colour",
                          },
                          { ...COLOR_FIELD("volume_color"), label: "Volume bar colour" },
                        ),
                        grid(
                          {
                            ...select("volume_buttons_glass", [["", "Default (frosted)"], ...MATERIALS]),
                            label: "Mute and speakers buttons",
                            helper: "The round buttons on the volume bar",
                          },
                          { ...COLOR_FIELD("volume_buttons_color"), label: "Their colour" },
                        ),
                      )
                    : []),
                ]),
            ...(!sb
              ? []
              : part(
                  "Speaker tiles",
                  grid(
                    { ...select("speakers_glass", [["", "Default"], ...MATERIALS]), label: "Speaker tiles", helper: "The speakers in the sidebar" },
                    { ...COLOR_FIELD("speakers_color"), label: "Their colour" },
                  ),
                )),
          ),
        ],
      },
      ...(sb
        ? [
            {
              custom: "section",
              key: "speaker_images",
              title: "Speaker photos",
              secondary: c.speaker_images?.length ? "" : "Optional",
              schema: [{ custom: "list", list: "speaker_images" }],
            },
          ]
        : []),
      ...(hasPlayer
        ? [
            {
              custom: "section",
              key: "tv",
              title: "Soundbar on the TV",
              secondary: c.tv_sources?.length ? "" : "Optional",
              schema: [
                {
                  custom: "hint",
                  text: "While a soundbar plays the TV's sound, the card shows what plays on the TV – an Apple TV's app, a film in Plex, a PlayStation's game – instead of \"TV Audio\".",
                },
                { custom: "list", list: "tv_sources" },
                {
                  custom: "hint",
                  text: "Order matters: if an app on the Apple TV has its own player in Home Assistant (Plex, YouTube), put it above the Apple TV. The card then takes the poster or the video's picture from it – but only while the Apple TV itself plays.",
                },
                // each soundbar's devices
                ...(c.tv_sources ?? []).map((t: any, i: number) => ({
                  custom: "list",
                  list: "sources",
                  at: ["tv_sources", i],
                  title: `${tr("Devices on the TV")} – ${t.speaker ? shortId(t.speaker) : tr("the card's player")}`,
                })),
              ],
            },
          ]
        : []),
      ...(hasPlayer ? [{ custom: "section", key: "actions", title: "Actions", schema: [
              // the visualizer takes the cover's tap: the tap action is left with the icon of a player at rest
              ...(!tile && c.visualizer !== false ? [{ custom: "hint", text: screen ? "A tap on the cover shows the visualizer – switch it off in Controls to use a tap action." : "While something plays, a tap on the cover shows the visualizer – the tap action works only with nothing playing. Switch the visualizer off in Controls to use it always." }] : []),
              ...actionFields(c, screen && c.visualizer !== false ? ["hold_action"] : ["tap_action", "hold_action"]),
            ] }] : []),
      {
        custom: "section",
        key: "advanced",
        title: "Advanced",
        schema: [
          YAML("styles"),
        ],
      },
    ];
  },
};

/** The clock's weights, as numbers (the glass digits take any). */
const DIGIT_WEIGHTS: [string, string][] = ["100", "200", "300", "400", "500", "600", "700", "800", "900"].map((w) => [w, w]);

export const screensaverSpec: EditorSpec = {
  parts: SCREENSAVER_PARTS,
  // its background is its own (colour, gradient, picture)
  noGlass: true,
  defaults: (c) => ({
    layout: "flip", appearance: "auto", fill_height: true, height: 260, size: c.layout === "glass" ? 80 : 100, number_size: 100, direction: "auto", seconds: "none",
    date: c.layout === "glass" ? "none" : "panels", date_style: "long", date_size: (c.date ?? "panels") === "panels" && c.layout !== "glass" ? 6 : 14, date_gap: c.layout === "glass" && !c.panel ? 14 : 8, date_align: "center", shift: !!c.fullscreen,
    background: c.layout === "glass" ? "radial" : "color", background_angle: 160, image_dim: 20, dim: 0, panel_opacity: 100, panel_radius: 7, number_weight: "600", animate_number: "melt",
    music_delay: 30, clock: true, visualizer: true, follow_playing: true, animations: true,
    number_tint: 55, transition: "fade", transition_time: 1.2, sensors_position: "bottom", sensors_direction: "auto", sensors_size: 3.5, sensors_gap: c.sensors_glass && c.sensors_glass !== "none" ? 60 : 140, sensors_on_player: false,
  }),
  adjust: (next, prev) => {
    const out = { ...next };
    // the weights as numbers
    for (const k of ["number_weight", "morph_weight"]) if (typeof out[k] === "string" && out[k] !== "") out[k] = Number(out[k]);
    // what the other clock doesn't have
    if (out.layout !== prev.layout && out.layout === "glass" && out.date === "panels") out.date = undefined;
    // small on the panels and beside the clock are different sizes: start from the default
    const small = (x: Record<string, any>) => (x.date ?? "panels") === "panels" && x.layout !== "glass";
    if (small(out) !== small(prev)) out.date_size = undefined;
    return out;
  },
  normalize: (c) => ({
    ...c,
    ...(c.number_weight ? { number_weight: String(c.number_weight) } : {}),
    ...(c.morph_weight ? { morph_weight: String(c.morph_weight) } : {}),
    // HA's media picker keeps a picture as an object
    ...(typeof c.image === "string" && c.image ? { image: { media_content_id: c.image, media_content_type: "image/jpeg", metadata: {} } } : {}),
  }),
  form: (c) => {
    const mat = (key: string, label: string, def = "Default") => ({ ...select(key, [["", def], ...MATERIALS]), label });
    const pct = (name: string, label: string, min: number, max: number, helper?: string) => ({ name, label, ...(helper ? { helper } : {}), selector: { number: { min, max, step: 1, mode: "slider", unit_of_measurement: "%" } } });
    const player = c.layout === "player";
    const glass = c.layout === "glass";
    const flip = !player && !glass;
    const date = c.date ?? (glass ? "none" : "panels");
    const outside = c.date === "above" || c.date === "below";
    const panels = flip || !!c.panel;
    const bg = c.background ?? (glass ? "radial" : "color");
    const playerShown = player || !!c.music;
    const sensors = !!c.sensors?.length;
    const glassDigits = !c.number_glass || c.number_glass === "liquid-gl" || c.number_glass === "dark-liquid-gl";
    return [
      {
        custom: "section",
        key: "screensaver",
        title: "Screensaver",
        open: true,
        schema: [
          {
            ...select("layout", [
              ["flip", "Flip clock"],
              ["glass", "Liquid glass clock"],
              ["player", "Media player"],
            ]),
            label: "Layout",
            helper: "",
          },
          {
            name: "fullscreen",
            label: "Fullscreen",
            helper: "Over Home Assistant's header and sidebar too. A touch shows a cross that closes it, on a computer Esc does. Off while you edit the dashboard.",
            selector: { boolean: {} },
          },
          grid(
            { name: "fill_height", label: "Fill the screen's height", helper: "Off: a card of its own height", selector: { boolean: {} } },
            ...(c.fill_height === false ? [{ name: "height", selector: { number: { min: 80, max: 2000, mode: "box", unit_of_measurement: "px" } } }] : []),
          ),
          { ...select("appearance", [["auto", "Follow the dashboard or the HA theme"], ["sun", "By the sun (dark at night)"], ["light", "Always light"], ["dark", "Always dark"]]), label: "Day / night", helper: "When the night look is used – set it in Appearance, At night" },
        ],
      },
      ...(player
        ? []
        : [
            {
              custom: "section",
              key: "clock",
              title: "Clock",
              open: true,
              schema: [
                pct("size", "Clock size", 10, 100, "Of the largest that fits the screen"),
                ...(panels ? [pct("number_size", "Digits in the panels", 30, 120, "100 %: as large as their panel allows")] : []),
                { custom: "spot", name: "position", label: "Position on the screen", default: "middle", compact: true, helper: "The clock with its date" },
                grid(
                  {
                    ...select("seconds", [
                      ["none", "None"],
                      ["small", "Small, beside the minutes"],
                      ["panel", "As big as the minutes"],
                    ]),
                    label: "Seconds",
                  },
                  {
                    ...select("direction", [
                      ["auto", "Automatic by the screen"],
                      ["row", "Side by side"],
                      ["column", "Hours above minutes"],
                    ]),
                    label: "Direction",
                  },
                ),
                ...(glass
                  ? [
                      { name: "panel", label: "Panels behind the digits", helper: "As the flip clock has", selector: { boolean: {} } },
                      ...(glassDigits
                        ? [
                            {
                              ...select("animate_number", [
                                ["melt", "Melt (default)"],
                                ["roll", "Roll over"],
                                ["none", "None"],
                              ]),
                              label: "Digits changing",
                              helper: "Melt: the glass flows into the next digit",
                            },
                          ]
                        : []),
                    ]
                  : []),
                { name: "shift", label: "Move a little every minute", helper: "Nothing burns into the display", selector: { boolean: {} } },
              ],
            },
            {
              custom: "section",
              key: "date",
              title: "Date",
              schema: [
                grid(
                  {
                    ...select("date", [
                      ...(flip ? ([["panels", "Small, on the panels"]] as [string, string][]) : []),
                      ["above", "Above the clock"],
                      ["below", "Below the clock"],
                      ["none", "None"],
                    ]),
                    label: "Date",
                  },
                  ...(outside
                    ? [
                        {
                          ...select("date_style", [
                            ["long", "Long – with the weekday"],
                            ["numeric", "Numeric"],
                          ]),
                          label: "Date format",
                          helper: "In the language and format of your Home Assistant profile",
                        },
                        {
                          ...select("date_align", [
                            ["left", "Left"],
                            ["center", "Center"],
                            ["right", "Right"],
                          ]),
                          label: "Date alignment",
                          helper: "Across the clock's width",
                        },
                      ]
                    : []),
                ),
                ...(date !== "none" ? [pct("date_size", "Date size", 2, date === "panels" ? 10 : 60, "Of the clock's height")] : []),
                ...(outside ? [pct("date_gap", "Distance from the clock", 0, 100, "Of the clock's height")] : []),
              ],
            },
          ]),
      {
        custom: "section",
        key: "player",
        title: "Media player",
        open: player,
        schema: [
          ...(player ? [] : [{ name: "music", label: "Show the player while music plays", helper: "It takes the clock's place", selector: { boolean: {} } }]),
          ...(playerShown
            ? [
                { name: "entity", label: "Player", selector: { entity: { domain: "media_player" } } },
                { name: "entities", label: "More players", helper: "The one playing shows", selector: { entity: { domain: "media_player", multiple: true } } },
                grid(
                  { name: "follow_playing", label: "Move to the one playing", selector: { boolean: {} } },
                  { name: "clock", label: "Time and date", selector: { boolean: {} } },
                  { name: "visualizer", label: "Visualizer", helper: "A tap on the cover shows its colours moving to the music", selector: { boolean: {} } },
                  ...(player ? [] : [{ name: "music_delay", label: "Clock comes back after", helper: "After a pause this long; within 3 s when nothing is left to play", selector: { number: { min: 0, max: 3600, mode: "box", unit_of_measurement: "s" } } }]),
                ),
                ...(player
                  ? []
                  : [
                      grid(
                        {
                          ...select("transition", [
                            ["fade", "Fade – one into the other"],
                            ["black", "Through black"],
                            ["none", "None"],
                          ]),
                          label: "Clock and player change",
                        },
                        ...((c.transition ?? "fade") === "none" ? [] : [{ name: "transition_time", label: "Takes", selector: { number: { min: 0.2, max: 5, step: 0.1, mode: "box", unit_of_measurement: "s" } } }]),
                      ),
                    ]),
              ]
            : []),
        ],
      },
      {
        custom: "section",
        key: "sensors",
        title: "Sensors",
        secondary: sensors ? `${c.sensors.length}` : "Optional",
        schema: [
          { custom: "hint", text: "Values shown with the clock – the temperature outside, the power, what the doors say." },
          { custom: "list", list: "sensors" },
          ...(sensors
            ? [
                { custom: "spot", name: "sensors_position", label: "Position on the screen", default: "bottom", compact: true, helper: player ? "" : "In the middle: right under the clock" },
                grid(
                  {
                    ...select("sensors_direction", [
                      ["auto", "Automatic by the place"],
                      ["row", "Side by side"],
                      ["column", "Under each other"],
                    ]),
                    label: "Direction",
                  },
                  ...(!player && c.music ? [{ name: "sensors_on_player", label: "Over the player too", selector: { boolean: {} } }] : []),
                ),
                { ...pct("sensors_size", "Size", 1, 12, "Of the screen's shorter side"), selector: { number: { min: 1, max: 12, step: 0.5, mode: "slider", unit_of_measurement: "%" } } },
                pct("sensors_gap", "Gap", 0, 400, "Of their text's size"),
              ]
            : []),
        ],
      },
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          ...(player
            ? []
            : part(
                "Background",
                {
                  ...select("background", [
                    ["color", "One colour"],
                    ["linear", "Gradient – linear"],
                    ["radial", "Gradient – from the middle"],
                    ["image", "Picture"],
                    ["none", "None – the dashboard shows through"],
                  ]),
                  label: "Background",
                },
                // (named here, not by the probe: a picture has no colour of its own)
                ...(bg === "color" || bg === "linear" || bg === "radial" ? [{ ...COLOR_FIELD("background_color"), label: bg === "color" ? "Background colour" : bg === "radial" ? "Colour in the middle" : "First colour" }] : []),
                ...(bg === "linear" || bg === "radial" ? [{ ...COLOR_FIELD("background_color_2"), label: bg === "radial" ? "Colour at the edges" : "Second colour" }] : []),
                ...(bg === "linear" ? [{ name: "background_angle", label: "Direction", selector: { number: { min: 0, max: 360, step: 5, mode: "slider", unit_of_measurement: "°" } } }] : []),
                ...(bg === "image" ? [{ name: "image", label: "Picture", helper: "Upload one, pick it in the media library or enter its address, e.g. /local/wallpapers/night.jpg", selector: { media: { accept: ["image/*"], image_upload: true, clearable: true, hide_content_type: true } } }, pct("image_dim", "Darken the picture", 0, 90)] : []),
              )),
          ...part("Background", pct("dim", "Dim the whole screen", 0, 95, "For the night: set it under At night")),
          ...(player
            ? []
            : part(
                "Digits",
                ...(glass ? [{ ...mat("number_glass", "Digits material", "Default (liquid glass)"), helper: "Liquid glass (WebGL): rods of glass bent into the digits; any other: plain digits" }] : []),
                { ...COLOR_FIELD("number_color"), label: "Digits colour" },
                ...(glass && glassDigits && c.number_color && c.number_color !== "none" ? [pct("number_tint", "Colour strength", 5, 100, "Low: a light tint in the glass")] : []),
                ...(glass
                  ? [
                      grid(
                        { ...select("number_weight", DIGIT_WEIGHTS), label: "Weight at rest" },
                        ...(glassDigits && (c.animate_number ?? "melt") === "melt" ? [{ ...select("morph_weight", [["", "As at rest"], ...DIGIT_WEIGHTS]), label: "Weight while changing", helper: "Half-way from one digit to the next" }] : []),
                      ),
                    ]
                  : []),
              )),
          ...(player || !panels
            ? []
            : part("Panels", mat("panel_glass", "Panels material", "Default (plain colour)"), { ...COLOR_FIELD("panel_color"), label: "Panels colour" }, pct("panel_opacity", "Panels opacity", 0, 100), pct("panel_radius", "Rounded corners", 0, 40))),
          ...(player || date === "none" && (c.seconds ?? "none") !== "small"
            ? []
            : part("Date", ...(outside ? [mat("date_glass", "Date material", "None")] : []), { ...COLOR_FIELD("date_color"), label: "Date and small seconds colour" })),
          ...(sensors
            ? part(
                "Sensors",
                { ...mat("sensors_glass", "Pill material", "None (default)"), helper: "None: the text alone" },
                ...(c.sensors_glass && c.sensors_glass !== "none" ? [{ ...COLOR_FIELD("sensors_color"), label: "Pill colour" }] : []),
                { ...COLOR_FIELD("sensors_text_color"), label: "Text colour" },
              )
            : []),
          ...(playerShown
            ? part(
                "Player",
                { ...mat("controls_glass", "Buttons and bars material") },
                { ...COLOR_FIELD("controls_color"), label: "Buttons colour" },
                { ...COLOR_FIELD("accent_color"), label: "Bars' fill colour", helper: "Default: the cover's colour" },
                { ...COLOR_FIELD("play_color"), label: "Play button colour" },
              )
            : []),
          ...(c.fullscreen ? part("Close button", mat("close_glass", "Close button material", "Default (dark glass)"), { ...COLOR_FIELD("close_color"), label: "Close button colour" }) : []),
          ...animationsPart(c),
        ],
      },
      ...(player ? [] : [{ custom: "section", key: "actions", title: "Actions", schema: actionFields(c, ["tap_action"]) }]),
      { custom: "section", key: "advanced", title: "Advanced", schema: [YAML("styles")] },
    ];
  },
  lists: [
    {
      name: "sensors",
      title: "Sensors",
      label: (it) => it.name ?? it.text ?? shortId(it.entity) ?? "Sensor",
      create: () => ({ entity: "" }),
      defaults: { hide_unavailable: true, format: "state" },
      item: () => [
        { name: "entity", selector: { entity: {} } },
        grid({ name: "name", label: "Name", helper: "Before the value", selector: { text: {} } }, { name: "icon", helper: "none: without one", selector: { icon: {} } }),
        grid(
          select("format", [
            ["state", "State (default)"],
            ["number", "Number"],
            ["power", "Power W/kW"],
            ["energy", "Energy Wh/kWh"],
            ["data_rate", "Speed kB/s, MB/s"],
            ["duration", "Duration"],
            ["none", "Icon only"],
          ]),
          { name: "text", selector: { text: {} } },
        ),
        grid({ name: "precision", selector: { number: { min: 0, max: 4, mode: "box" } } }, { name: "unit", selector: { text: {} } }),
        grid({ ...COLOR_FIELD("color"), label: "Icon colour" }, { name: "hide_unavailable", selector: { boolean: {} } }),
        expandable("Visibility and rules", [YAML("visible"), YAML("rules")]),
      ],
    },
  ],
};

export const lightSpec: EditorSpec = {
  sidebarSections: ["lights", "scenes"],
  parts: LIGHT_PARTS,
  defaults: (c) => ({
    active_color: "yellow",
    show_name: true,
    show_light_name: true,
    show_state: true,
    layout: "bars",
    fill_style: "fade",
    fill_strength: 34,
    fill_source: "light",
    accent: "accent",
    icon_light: true,
    show_choices: true,
    modes_at: "header",
    ...(c.layout === "glass" ? { details: "sidebar", ticks: true, snap: true, modes_at: "center", switch_light: "active", switch_glow: true, fill_tone: "warm" } : {}),
    ...(c.layout === "ring" ? { fill_tone: "glass" } : {}),
    ...(c.drawers === "panel" ? { panel_view: "all" } : {}),
  }),
  form: (c) => {
    // what each layout draws: only its settings are offered
    const bars = !["buttons", "ring", "glass"].includes(c.layout);
    // its lights' settings in the sidebar: their drawers' parts are not drawn (its ring takes them over)
    const panel = bars && c.drawers === "panel";
    const plain = c.layout === "buttons" || (panel && c.panel_view !== "ring");
    const choices = !plain && !(c.layout === "ring" && c.show_choices === false);
    const tray = (bars && !panel) || (c.layout === "glass" && c.details === "drawer");
    const filled = c.layout !== "buttons" && c.fill_style !== "none";
    return [
    {
      custom: "section",
      key: "card",
      title: "Card",
      open: true,
      schema: [
        grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        grid(
          {
            ...select("layout", [
              ["bars", "Bars – brightness slider"],
              ["buttons", "Round buttons (switches)"],
              ["glass", "Glass bars"],
              ["ring", "Glass ring"],
            ]),
            label: "Layout",
          },
          { name: "show_name", selector: { boolean: {} } },
        ),
        ...(c.layout === "ring"
          ? [
              {
                ...select("ring", [
                  ["colour", "Colour"],
                  ["temperature", "White temperature"],
                  ["brightness", "Brightness"],
                ]),
                label: "The ring sets",
                helper: "Empty: the first of these the light can do",
              },
              grid(
                { name: "ticks", label: "Marks on the ring", helper: "Where the quick choices are", selector: { boolean: {} } },
                { name: "snap", label: "Magnetic snapping", helper: "The quick choices pull the lens in as you drag it near", selector: { boolean: {} } },
              ),
              {
                ...select("modes_at", [
                  ["header", "In the header, on the right"],
                  ["bar", "In the brightness bar"],
                  ["center", "In the middle, under the switch"],
                ]),
                label: "Colour / temperature buttons",
                helper: "For lights that can do both",
              },
              { name: "show_choices", label: "Quick choices under the ring", helper: "The round colours and whites to pick from", selector: { boolean: {} } },
            ]
          : c.layout === "glass"
          ? [
              {
                ...select("details", [
                  ["sidebar", "The light on a glass ring, from the right"],
                  ["drawer", "A drawer under the bar"],
                ]),
                label: "Colours and scenes",
                helper: "The round button at a bar's end opens them. One drawer at a time; a single light's is always open",
              },
              { name: "fill_height", label: "Bars fill the card", helper: "The bars and the temperatures under them grow with the card's height; off: as tall as on the appliance cards", selector: { boolean: {} } },
              ...(c.fill_height ? [] : [{ name: "bar_height", label: "Bar height", helper: "Empty: as on the appliance cards (48 px). In a card without the room the bars get lower", selector: { number: { min: 36, max: 120, mode: "box", unit_of_measurement: "px" } } }]),
              grid(
                { name: "ticks", label: "Marks on the colours", helper: "Where the quick choices are", selector: { boolean: {} } },
                { name: "snap", label: "Magnetic snapping", helper: "The quick choices pull the lens in as you drag it near", selector: { boolean: {} } },
              ),
            ]
          : c.layout === "buttons"
          ? []
          : [
              { name: "fill_height", label: "As tall as its place", helper: "The last light's drawer grows down to the card's foot", selector: { boolean: {} } },
              {
                ...select("drawers", [
                  ["lit", "While the light is on"],
                  ["always", "Always – the card keeps its height"],
                  ["panel", "None – a button opens the light's settings from the right"],
                ]),
                label: "Drawers under the lights",
              },
              ...(c.drawers === "panel"
                ? [
                    {
                      ...select("panel_view", [
                        ["all", "All its settings, one under another"],
                        ["ring", "The light on a glass ring"],
                      ]),
                      label: "The sidebar shows",
                    },
                  ]
                : []),
            ]),
      ],
    },
    {
      custom: "section",
      key: "lights",
      title: "Lights",
      open: true,
      schema: [
        { custom: "list", list: "lights" },
        grid(
          { name: "show_light_name", label: "Light name", selector: { boolean: {} } },
          ...(c.layout === "buttons" ? [] : [{ name: "show_state", label: "Light state", selector: { boolean: {} } }]),
        ),
        ...(c.layout === "ring" ? [] : [{ ...COLOR_FIELD("active_color"), label: "Colour when on", group: "Icon" }]),
      ],
    },
    ...(plain
      ? []
      : [
          {
            custom: "section",
            key: "quick",
            title: "Quick choices",
            secondary: (c.colors ?? []).length + (c.whites ?? []).length ? "" : "Optional",
            schema: [
              { custom: "hint", text: "The colours and whites offered under the light. Empty: the card's own." },
              { custom: "list", list: "colors" },
              { custom: "list", list: "whites" },
            ],
          } as Schema,
        ]),
    {
      custom: "section",
      key: "scenes",
      title: "Scenes",
      secondary: scenesOf(c) ? "" : "Optional",
      open: !!scenesOf(c),
      schema: [
        ...(c.layout === "buttons" ? [] : [{ custom: "hint", text: "Round buttons with a photo, in the drawer under a light's bar; under the whole card when not meant for one light." }]),
        // each light's own, then the card's
        ...(c.layout === "buttons" ? [] : (c.lights ?? [])).map((l: any, i: number) => ({ custom: "list", list: "scenes", at: ["lights", i], title: l.name ?? shortId(l.entity) ?? `${i + 1}` })),
        { custom: "list", list: "scenes", title: "Under all the lights" },
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...(c.layout === "buttons" ? [] : part("Bar", grid({ ...select("pill_glass", [["", c.layout === "ring" || c.layout === "glass" ? "Default (liquid glass)" : "Default (flat)"], ...MATERIALS]), label: "Bar (pill) material" }, { ...COLOR_FIELD("pill_color"), label: "Bar colour" }))),
        // (in the sidebar's ring as well)
        ...(c.layout === "glass" || (panel && !plain)
          ? part(
              "Colours",
              grid({ ...select("ring_glass", [["", "Default (liquid glass)"], ...MATERIALS]), label: "Colours' material" }, { ...COLOR_FIELD("ring_color"), label: "Colours' glass tint" }),
              grid(
                ...(c.ticks !== false ? [{ name: "tick_color", label: "Marks' colour", selector: { ui_color: { include_none: true, auto: true } } }] : []),
                { name: "lens_mark_color", label: "Line in the lens", selector: { ui_color: { include_none: true, auto: true } } },
              ),
              grid({ ...select("knob_glass", [["", "Default (liquid glass)"], ...MATERIALS]), label: "Knob material" }, { ...COLOR_FIELD("knob_color"), label: "Knob colour" }),
            )
          : []),
        ...(c.layout === "ring"
          ? part(
              "Ring",
              grid({ ...select("ring_glass", [["", "Default (liquid glass)"], ...MATERIALS]), label: "Ring material" }, { ...COLOR_FIELD("ring_color"), label: "Ring glass tint" }),
              { ...COLOR_FIELD("active_color"), label: "Ring colour without colours", helper: "A switch, or a light that can't change its colour, when on" },
              grid(
                ...(c.ticks ? [{ name: "tick_color", label: "Marks' colour", selector: { ui_color: { include_none: true, auto: true } } }] : []),
                { name: "lens_mark_color", label: "Line in the lens", selector: { ui_color: { include_none: true, auto: true } } },
              ),
              grid({ ...select("knob_glass", [["", "Default (liquid glass)"], ...MATERIALS]), label: "Knob material" }, { ...COLOR_FIELD("knob_color"), label: "Knob colour" }),
              {
                ...select("accent", [
                  ["accent", "Accent colour"],
                  ["light", "The light's own colour"],
                  ["none", "None"],
                ]),
                label: "Card tint",
                helper: "The soft tint over the card and the switch when on",
              },
            )
          : []),
        ...part(
          "Icon",
          grid(
            { ...select("icon_glass", [["", "Default (frosted)"], ...MATERIALS]), label: "Icon material when off" },
            { ...select("icon_on_glass", [["", "Default (lit)"], ...MATERIALS]), label: "Icon material when on" },
          ),
          ...(c.layout === "glass" ? [
                grid(
                  {
                    ...select("switch_light", [
                      ["active", "Warm (colour when on)"],
                      ["light", "The light's own colour"],
                      ["none", "None"],
                    ]),
                    label: "Lit switch",
                  },
                  ...(c.switch_light === "none" ? [] : [{ name: "switch_glow", label: "Glow", selector: { boolean: {} } }]),
                ),
              ] : []),
          ...(c.layout === "ring" && c.accent !== "none" ? [{ name: "icon_light", label: "Lit by the lens", helper: "The icons in the ring take on a little of the colour the lens is at", selector: { boolean: {} } }] : []),
        ),
        ...(panel || c.layout === "glass"
          ? part(
              "Settings button",
              grid(
                { ...select("settings_glass", [["", c.layout === "glass" ? "Default (flat)" : "Default (frosted)"], ...MATERIALS]), label: "Settings button material", helper: "The round button at a bar's end" },
                { ...COLOR_FIELD("settings_color"), label: "Settings button colour" },
              ),
            )
          : []),
        ...(c.layout === "buttons" ? [] : part(
          "Bar",
          grid(
            {
              ...select("fill_style", [
                ["fade", "Fading"],
                ["solid", "Solid"],
                ["glow", "Glowing towards the value"],
                ["none", "None"],
              ]),
              label: "Brightness fill",
            },
            ...(filled ? [{ name: "fill_strength", label: "Fill strength (%)", selector: { number: { min: 5, max: 100, step: 1, mode: "slider" } } }] : []),
          ),
          ...(filled ? [grid(
            ...(has(c.fill_color) ? [] : [c.layout === "glass" || c.layout === "ring"
              ? {
                  ...select("fill_tone", [
                    ["warm", "Warm light"],
                    ["accent", "Accent colour"],
                    ["glass", "Lighter glass, no colour"],
                  ]),
                  label: "Fill colour from",
                }
              : {
                  ...select("fill_source", [
                    ["light", "The light's own colour"],
                    ["accent", "Colour when on"],
                  ]),
                  label: "Fill colour from",
                }]),
            { ...COLOR_FIELD("fill_color"), label: "Fill colour" },
          )] : []),
        )),
        ...part("Icon", { ...COLOR_FIELD("icon_background"), label: "Icon background" }),
        ...(plain ? [] : part("Modes", grid({ ...select("modes_glass", [["", "Default"], ...MATERIALS]), label: "Picked mode material" }, { ...COLOR_FIELD("modes_color"), label: "Picked mode colour" }))),
        ...(!choices ? [] : part("Presets", grid({ ...select("presets_glass", [["", "Default"], ...MATERIALS]), label: "Picked preset material" }, { ...COLOR_FIELD("presets_color"), label: "Picked preset colour" }))),
        ...(!choices ? [] : part("Presets", grid({ ...select("chips_glass", [["", "Default"], ...MATERIALS]), label: "Other choices' material", helper: "Temperatures and presets not picked" }, { ...COLOR_FIELD("chips_color"), label: "Other choices' colour" }))),
        // scene buttons: only when it has scenes (its own or a light's)
        ...(scenesOf(c)
          ? part("Scenes", grid({ ...select("scenes_glass", [["", "Default"], ...MATERIALS]), label: "Scene buttons material" }, { ...COLOR_FIELD("scenes_color"), label: "Scene buttons colour" }))
          : []),
        ...(!tray ? [] : part("Drawer", grid({ ...select("tray_glass", [["", "Default"], ...MATERIALS]), label: "Drawer material" }, { ...COLOR_FIELD("tray_color"), label: "Drawer colour" }))),
      ],
    },
    {
      custom: "section",
      key: "advanced",
      title: "Advanced",
      schema: [
        ...part("Card", { ...GLASS_FIELD, label: "Tile material" }),
        ...part("Buttons", { ...CONTROL_GLASS_FIELD, label: "Bars and buttons material" }),
        YAML("styles"),
      ],
    },
    ];
  },
  lists: [
    {
      name: "lights",
      title: "Lights",
      label: (l) => l.name ?? shortId(l.entity) ?? "Light",
      create: () => ({ entity: "" }),
      // (the card's config: what its layout has no place for is left out)
      item: (l, c) => [
        { name: "entity", selector: { entity: { domain: ["light", "switch", "scene"] } } },
        grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        ...(["buttons", "ring", "glass"].includes(c?.layout) ? [] : [{ name: "presets", selector: { entity: { domain: "select" } } }]),
        ...(c?.layout === "buttons" || c?.layout === "ring" ? [] : [{ name: "temperatures", label: "Warm, neutral and cool chips", helper: "Under the bar, also while it dims, instead of the temperature on the bar – a light with white temperature", selector: { boolean: {} } }]),
        expandable("Several lights as one", [
          { custom: "hint", text: "On while any is on; a tap switches all of them." },
          { name: "entities", selector: { entity: { domain: ["light", "switch"], multiple: true } } },
        ]),
        expandable("More", [
          { name: "off_scene", label: "Scene that switches it off", helper: "With a scene as the entity: together they act as one switch", selector: { entity: { domain: "scene" } } },
          ...(c?.layout === "buttons" ? [] : [YAML("levels")]),
          ...(["buttons", "ring", "glass"].includes(c?.layout) ? [] : [YAML("preset_options")]),
          ...actionFields(l, ["hold_action"]),
        ]),
      ],
    },
    {
      name: "colors",
      short: "color",
      title: "Colours",
      label: (q) => q.name || q.color || "Colour",
      create: () => ({ color: "" }),
      item: () => [{ ...COLOR_FIELD("color"), label: "Colour" }, { name: "name", selector: { text: {} } }],
    },
    {
      name: "whites",
      short: "kelvin",
      title: "White temperatures",
      label: (q) => q.name || `${q.kelvin ?? ""} K`,
      create: () => ({ kelvin: 2700 }),
      item: () => [{ name: "kelvin", label: "White temperature", selector: { number: { min: 1500, max: 9000, step: 50, mode: "box", unit_of_measurement: "K" } } }, { name: "name", selector: { text: {} } }],
    },
    {
      name: "scenes",
      title: "Scenes",
      label: (s) => s.name ?? shortId(s.entity) ?? "Scene",
      create: () => ({ entity: "" }),
      item: () => [
        { name: "entity", selector: { entity: { domain: "scene" } } },
        grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        { name: "image", label: "Photo", helper: "URL, e.g. /local/scenes/evening.jpg", selector: { text: {} } },
      ],
    },
  ],
};

/** How many scenes a light card has: its own and its lights'. */
function scenesOf(c: any): number {
  return (c.scenes ?? []).length + (c.lights ?? []).reduce((n: number, l: any) => n + (l.scenes ?? []).length, 0);
}

export const gasBoilerSpec: EditorSpec = {
  parts: GAS_BOILER_PARTS,
  defaults: { show_animation: true, show_modes: true },
  form: (c) => [
    {
      custom: "section",
      key: "main",
      title: "Gas boiler",
      open: true,
      schema: [
        { name: "name", selector: { text: {} } },
        { custom: "hint", text: "Pick what your boiler has: what has no entity is left out and the rest closes up." },
        {
          type: "expandable",
          name: "entities",
          title: "Scheme",
          expanded: true,
          schema: [
            { name: "boiler", label: "Boiler running", selector: { entity: { domain: ["binary_sensor", "switch", "input_boolean"] } } },
            { name: "gas", label: "Gas used", helper: "The number in the gas node, in the sensor's own unit", selector: { entity: { domain: "sensor" } } },
            { name: "pump", label: "Circulation pump", selector: { entity: { domain: ["binary_sensor", "switch", "input_boolean"] } } },
            { name: "indoor", label: "Indoor temperature", selector: { entity: { domain: "sensor" } } },
            { name: "demand", label: "Heating demand", helper: "A ring around the house until the heat flows", selector: { entity: { domain: ["binary_sensor", "input_boolean"] } } },
          ],
        },
        {
          type: "expandable",
          name: "entities",
          title: "Hot water",
          schema: [
            { name: "dhw", label: "Hot water temperature", selector: { entity: { domain: "sensor" } } },
            { name: "dhw_active", label: "Heating the water", selector: { entity: { domain: ["binary_sensor", "switch", "input_boolean"] } } },
          ],
        },
        {
          type: "expandable",
          name: "entities",
          title: "Weather compensation",
          schema: [{ name: "outside", label: "Outside temperature", helper: "Shown over the boiler, which sets its heat by it", selector: { entity: { domain: "sensor" } } }],
        },
        {
          type: "expandable",
          name: "entities",
          title: "Manual block and hold",
          schema: [
            { name: "blocked", label: "Manual block", helper: "A badge on the boiler while on", selector: { entity: { domain: ["input_boolean", "binary_sensor", "switch"] } } },
            { name: "manual_hold", label: "Manual hold", helper: "A badge on the boiler while on", selector: { entity: { domain: ["input_boolean", "binary_sensor", "switch"] } } },
          ],
        },
      ],
    },
    {
      custom: "section",
      key: "modes",
      title: "Heating modes",
      secondary: "Optional",
      schema: [
        {
          type: "expandable",
          name: "entities",
          title: "Entity",
          expanded: true,
          schema: [{ name: "mode", label: "Heating mode", helper: "A drop-down helper, a select or a thermostat: its options become the buttons", selector: { entity: { domain: ["input_select", "select", "climate"] } } }],
        },
        ...(c.entities?.mode
          ? [
              { name: "show_modes", label: "Show the modes", selector: { boolean: {} } },
              ...(c.show_modes === false
                ? []
                : [{ ...select("modes_style", [["", "Automatic – a drop-down from five modes on"], ["buttons", "Buttons"], ["dropdown", "Drop-down"]]), label: "Shown as" }]),
            ]
          : []),
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        { name: "show_animation", label: "Animation", selector: { boolean: {} } },
        ...part("Modes", grid({ ...select("modes_glass", [["", "Default"], ...MATERIALS]), label: "Modes' track material" }, { ...COLOR_FIELD("modes_color"), label: "Track colour" })),
        ...part("Modes", grid({ ...select("active_glass", [["", "Default"], ...MATERIALS]), label: "Picked mode material" }, { ...COLOR_FIELD("active_color"), label: "Picked mode colour" })),
        ...part("Diagram", grid({ ...COLOR_FIELD("gas_color"), label: "Gas node" }, { ...COLOR_FIELD("heating_color"), label: "Heating node" })),
        ...part("Diagram", grid({ ...COLOR_FIELD("dhw_color"), label: "Hot water node" }, { ...COLOR_FIELD("idle_color"), label: "Idle nodes" })),
        GLASS_FIELD,
      ],
    },
    expandable("Advanced", [YAML("styles")]),
  ],
};

export const heatPumpSpec: EditorSpec = {
  parts: HEAT_PUMP_PARTS,
  defaults: { show_animation: true, show_modes: true, show_dhw_setpoint: true, show_settings: true },
  form: [
    {
      custom: "section",
      key: "main",
      title: "Heat pump",
      open: true,
      schema: [
        { name: "device", helper: "Its entities are found by name (Viessmann); set others below.", selector: { device: {} } },
        { name: "name", selector: { text: {} } },
      ],
    },
    {
      custom: "section",
      key: "show",
      title: "Show",
      schema: [
        grid({ name: "show_animation", label: "Animation", selector: { boolean: {} } }, { name: "show_modes", label: "Heating mode", selector: { boolean: {} } }),
        grid({ name: "show_dhw_setpoint", label: "Hot water − / +", selector: { boolean: {} } }, { name: "show_settings", label: "Settings drawer", selector: { boolean: {} } }),
        { name: "settings_open", label: "Settings open to start", selector: { boolean: {} } },
      ],
    },
    {
      custom: "section",
      key: "entities",
      title: "Entities",
      secondary: "Optional",
      schema: [
        { custom: "hint", text: "Any heat pump: pick what it has. What is found on the device is used unless set here; what has no entity is left out and the rest closes up." },
        {
          type: "expandable",
          name: "entities",
          title: "Scheme",
          schema: [
            { name: "outside", label: "Outside temperature", selector: { entity: { domain: "sensor" } } },
            { name: "supply", label: "Heating supply temperature", selector: { entity: { domain: "sensor" } } },
            { name: "return", label: "Return temperature", selector: { entity: { domain: "sensor" } } },
            { name: "dhw", label: "Hot water temperature", selector: { entity: { domain: "sensor" } } },
            { name: "compressor", label: "Compressor running", selector: { entity: { domain: ["binary_sensor", "switch", "input_boolean"] } } },
            { name: "pump", label: "Circulation pump", selector: { entity: { domain: ["binary_sensor", "switch"] } } },
            { name: "frost", label: "Frost protection", selector: { entity: { domain: ["binary_sensor", "switch"] } } },
            { name: "rod", label: "Heating rod running", selector: { entity: { domain: ["binary_sensor", "switch", "sensor"] } } },
            { name: "heating_active", label: "Heating the house", selector: { entity: { domain: ["binary_sensor", "sensor", "input_boolean"] } } },
            { name: "dhw_active", label: "Heating the water", selector: { entity: { domain: ["binary_sensor", "sensor", "input_boolean"] } } },
            { name: "phase", label: "Compressor phase", selector: { entity: { domain: "sensor" } } }
          ],
            },
        {
          type: "expandable",
          name: "entities",
          title: "Controls",
          schema: [
            { name: "climate", label: "Heating (climate)", selector: { entity: { domain: "climate" } } },
            { name: "water_heater", label: "Hot water (water heater)", selector: { entity: { domain: "water_heater" } } },
            { name: "dhw_mode", label: "Hot water mode", selector: { entity: { domain: ["select", "input_select"] } } },
            { name: "curve_shift", label: "Heating curve shift", selector: { entity: { domain: ["number", "input_number"] } } },
            { name: "curve_slope", label: "Heating curve slope", selector: { entity: { domain: ["number", "input_number"] } } }
          ],
            },
        {
          type: "expandable",
          name: "entities",
          title: "Service",
          schema: [
            { name: "compressor_starts", label: "Compressor starts", selector: { entity: { domain: "sensor" } } },
            { name: "compressor_hours", label: "Compressor hours", selector: { entity: { domain: "sensor" } } },
            { name: "rod_starts", label: "Heating rod starts", selector: { entity: { domain: "sensor" } } },
            { name: "rod_hours", label: "Heating rod hours", selector: { entity: { domain: "sensor" } } },
            { name: "pressure", label: "Pressure", selector: { entity: { domain: "sensor" } } },
            { name: "flow", label: "Flow", selector: { entity: { domain: "sensor" } } }
          ],
            },
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...part("Modes", grid({ ...select("modes_glass", [["", "Default"], ...MATERIALS]), label: "Modes' track material" }, { ...COLOR_FIELD("modes_color"), label: "Track colour" })),
        ...part("Modes", grid({ ...select("active_glass", [["", "Default"], ...MATERIALS]), label: "Picked mode material" }, { ...COLOR_FIELD("active_color"), label: "Picked mode colour" })),
        ...part("− / + buttons", grid({ ...select("buttons_glass", [["", "Default"], ...MATERIALS]), label: "− / + buttons material" }, { ...COLOR_FIELD("buttons_color"), label: "Buttons colour" })),
        ...part("Diagram", grid({ ...COLOR_FIELD("outside_color"), label: "Outside node" }, { ...COLOR_FIELD("heating_color"), label: "Heating node" })),
        ...part("Diagram", grid({ ...COLOR_FIELD("dhw_color"), label: "Hot water node" }, { ...COLOR_FIELD("rod_color"), label: "Heating rod" })),
        ...part("Diagram", { ...COLOR_FIELD("idle_color"), label: "Idle nodes" }),
        GLASS_FIELD,
      ],
    },
    expandable("Advanced", [YAML("styles")]),
  ],
};

/** A colour is set (the picker's "none" is none). */
const has = (v?: string) => !!v && v !== "none";

/** What a blind card's entity is and can do, as the card works it out (automatic: by the entity). */
function blindOf(c: any, hass?: HomeAssistant) {
  const st = hass?.states[c.entity];
  const a = st?.attributes ?? {};
  const f = a.supported_features;
  const kind: string =
    c.kind && c.kind !== "auto"
      ? c.kind
      : /^(input_)?number\./.test(c.entity ?? "")
        ? "desk"
        : ["gate", "garage", "door", "window", "damper"].includes(a.device_class)
          ? "gate"
          : !st || c.tilts?.length || c.slats === "full" || c.slats === "bar" || a.current_tilt_position !== undefined || (typeof f === "number" && (f & (16 | 32 | 128)) !== 0)
            ? "blind"
            : "roller";
  // a position can be set: its bar slides
  const slides = kind === "desk" || !st || (typeof f === "number" ? (f & 4) !== 0 : a.current_position !== undefined);
  return { kind, slides };
}

/** Marks on a blind's bar: asked for, or by themselves for a quick position on the way (lying bars). */
function blindTicked(c: any, own = true): boolean {
  if (own && c.ticks !== undefined) return !!c.ticks;
  return c.layout !== "vertical" && !["gate", "desk"].includes(blindOf(c).kind) && !!c.positions?.some((p: any) => !p.script && typeof p.value === "number" && p.value > 0 && p.value < 100);
}

export const blindSpec: EditorSpec = {
  parts: BLIND_PARTS,
  sidebarSections: ["positions", "tilts"],
  defaults: (c) => ({
    layout: "bars",
    kind: "auto",
    ticks: blindTicked(c, false),
    // the marks are magnets, a desk's saved places too
    snap: blindTicked(c) || blindOf(c).kind === "desk",
    show_icon: true,
    show_title: true,
    show_state: true,
    show_positions: true,
    percent_only: false,
    pause_glass: "dark",
    switch_light: "active",
    switch_glow: true,
    fill_ink: "auto",
    ...(c.layout === "vertical" ? { show_name: true } : { fill_style: "fade", fill_strength: 34, show_bar_text: true, tilts_glass: "dark" }),
  }),
  form: (c, hass) => {
    const up = c.layout === "vertical";
    const { kind, slides } = blindOf(c, hass);
    // only what this layout and this kind of blind draw is offered
    const slats = kind === "blind" && c.slats !== "none";
    const aside = slats && !up && c.slats === "sidebar";
    const drawer = slats && !up && !aside;
    const ticked = blindTicked(c);
    const marked = !!(ticked || c.snap);
    const marks = slats || slides;
    // (standing up, a desk's saved places always have their handles)
    const handles = up && kind === "desk";
    const quick = up ? !!c.show_choices : c.show_positions !== false;
    const tiltBtns = slats && c.slats !== "bar" && (!up || !!c.show_choices);
    const filled = c.fill_style !== "none";
    const paused = !!c.pause && !c.hide_pause;
    return [
      {
        custom: "section",
        key: "blind",
        title: "Blind",
        open: true,
        schema: [
          { name: "entity", selector: { entity: { domain: ["cover", "number", "input_number"] } } },
          {
            ...select("layout", [
              ["bars", "Bars – position and slats"],
              ["vertical", "Vertical – the bars standing up, a tall narrow tile"],
            ]),
            label: "Layout",
          },
          {
            ...select("kind", [
              ["auto", "Automatic (by the entity)"],
              ["blind", "Blind with tilting slats"],
              ["roller", "Blind or shutter without tilt"],
              ["gate", "Gate, garage door, window…"],
              ["desk", "Desk (a number: its height)"],
            ]),
            label: "Kind",
          },
          // (standing up only a desk's button shows it)
          up && kind !== "desk" ? { name: "name", selector: { text: {} } } : grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
          { name: "show_title", label: "Show the title – icon, name and state", helper: "Off, and with the pause button hidden too, the card is just its bars", selector: { boolean: {} } },
          grid(...(up && c.show_title !== false ? [{ name: "show_name", label: "Show the name", selector: { boolean: {} } }] : []), { name: "show_state", label: "Show the state", selector: { boolean: {} } }),
          ...(c.show_state === false || kind === "desk" || !slides ? [] : [{ name: "percent_only", label: "Percentages only", helper: "The bars show only the percentage", selector: { boolean: {} } }]),
          ...(up
            ? [
                { name: "bar_width", label: "Bar width", helper: "Empty: as on the appliance cards (48 px)", selector: { number: { min: 32, max: 120, mode: "box", unit_of_measurement: "px" } } },
                { name: "show_choices", label: "Quick choices under the bars", helper: "The positions and tilts as round buttons", selector: { boolean: {} } },
              ]
            : [
                { name: "fill_height", label: "The bar fills the card", helper: "The bar grows with the card's height, up to 72 px", selector: { boolean: {} } },
                ...(c.fill_height ? [] : [{ name: "bar_height", label: "Bar height", helper: "Empty: as on the appliance cards (48 px)", selector: { number: { min: 36, max: 120, mode: "box", unit_of_measurement: "px" } } }]),
              ]),
          ...(marks
            ? [
                grid(
                  ...(handles ? [] : [{ name: "ticks", label: "Marks on the bars", helper: "Where the quick choices with a value are", selector: { boolean: {} } }]),
                  { name: "snap", label: "Magnetic snapping", helper: "The quick choices pull the bar in as you drag it near", selector: { boolean: {} } },
                ),
              ]
            : []),
          ...part("Bars", { ...COLOR_FIELD("active_color"), label: kind === "gate" ? "Colour when open" : "Colour when down" }),
          ...(paused ? part("Pause button", { ...COLOR_FIELD("pause_color"), label: "Pause ring colour" }) : []),
          ...(up ? part("Card", { ...COLOR_FIELD("color"), label: "Card colour", helper: "A gradient, lighter at the top – empty: the card's glass" }) : []),
        ],
      },
      // standing up: a desk's saved places, else only with the quick choices or their marks
      ...(up && kind !== "desk" && !c.show_choices && !(marked && slides)
        ? []
        : [
            {
              custom: "section",
              key: "positions",
              title: "Positions",
              secondary: (c.positions ?? []).length || kind === "desk" ? "" : kind === "gate" ? "Close and Open" : "Up and Down",
              schema: [
                {
                  custom: "hint",
                  text:
                    kind === "desk"
                      ? "The desk's saved places, in its own unit: Sitting 72, Standing 110."
                      : kind === "gate"
                        ? "Quick choices on the bar: a script is run, or a position 0–100 % set (100 = open). None = Close and Open."
                        : "Quick choices under the blind: a script is run, or a position 0–100 % set. None = Up and Down.",
                },
                ...(!up
                  ? [{ name: "show_positions", label: "Show the position buttons on the bar", helper: "The button at the start of the bar goes all the way up or down (a gate: open or closed) either way, or stops it while it moves", selector: { boolean: {} } }]
                  : c.show_choices
                    ? [{ name: "show_positions", label: "Show the position buttons", selector: { boolean: {} } }]
                    : []),
                ...(c.show_positions === false && !marked && kind !== "desk" ? [] : [{ custom: "list", list: "positions" }]),
              ],
            },
          ]),
      ...(kind !== "blind"
        ? []
        : [
            {
              custom: "section",
              key: "tilts",
              title: "Slats",
              secondary: c.slats === "none" ? "Hidden" : c.slats === "bar" ? "Bar only" : c.slats === "sidebar" && !up ? "In the sidebar" : (c.tilts ?? []).length ? "" : "Close, Half, Open",
              schema: [
                {
                  ...select("slats", [
                    ["full", up && !c.show_choices ? "Shown" : "Bar and quick tilts"],
                    ...(up && !c.show_choices && c.slats !== "bar" ? [] : ([["bar", "Bar only"]] as [string, string][])),
                    ...(up && c.slats !== "sidebar" ? [] : ([["sidebar", "In the sidebar – a button on the bar opens it"]] as [string, string][])),
                    ["none", "Hidden"],
                  ]),
                  label: "Slats",
                },
                ...(tiltBtns || (slats && marked)
                  ? [
                      { custom: "hint", text: "Tilts of the slats in the drawer: a script, or a value 0–100 % (0 = shut, 100 = open)." },
                      { custom: "list", list: "tilts" },
                    ]
                  : []),
              ],
            },
          ]),
      {
        custom: "section",
        key: "pause",
        title: "Automation pause",
        secondary: c.pause ? "" : "Optional",
        schema: [
          { custom: "hint", text: "The room's automation pause: shown with the time left as a ring." },
          grid(
            { name: "pause", selector: { entity: { domain: ["switch", "input_boolean"] } } },
            ...(c.pause ? [{ name: "pause_duration", selector: { number: { min: 60, max: 86400, mode: "box", unit_of_measurement: "s" } } }] : []),
          ),
          ...(c.pause ? [{ name: "hide_pause", label: "Hide the pause button", selector: { boolean: {} } }] : []),
        ],
      },
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          ...(up ? [] : part("Bars", { ...CONTROL_GLASS_FIELD, label: "Material of the bars" })),
          ...part("Bars", grid({ ...select("bar_glass", [["", up ? "Default (flat)" : "Default"], ...MATERIALS]), label: "Position bar material" }, { ...COLOR_FIELD("bar_color"), label: "Position: inactive part colour", helper: "Tints the bar's material" })),
          ...(slats ? part("Bars", grid({ ...select("slats_glass", [["", up ? "Default (flat)" : "Default"], ...MATERIALS]), label: "Slats bar material" }, { ...COLOR_FIELD("slats_color"), label: "Slats: inactive part colour", helper: "Tints the bar's material" })) : []),
          ...part(
            "Bars",
            grid(
              {
                ...select("fill_style", [
                  ...(up ? ([["", "Default (full colour)"]] as [string, string][]) : []),
                  ["fade", "Fading"],
                  ["solid", "Solid"],
                  ["glow", "Glowing towards the value"],
                  ["none", "None"],
                ]),
                label: "Fill",
              },
              ...(filled ? [{ name: "fill_strength", label: "Fill strength (%)", selector: { number: { min: 5, max: 100, step: 1, mode: "slider" } } }] : []),
            ),
            ...(filled
              ? [
                  grid(
                    ...(has(c.fill_color)
                      ? []
                      : [
                          {
                            ...select("fill_tone", [
                              ["", up && !c.active_color ? "Default (accent colour)" : kind === "gate" ? "Default (colour when open)" : "Default (colour when down)"],
                              ["accent", "Accent colour"],
                              ["down", kind === "gate" ? "Colour when open" : "Colour when down"],
                              ["glass", "Lighter glass, no colour"],
                            ]),
                            label: "Active part colour",
                          },
                        ]),
                    { ...COLOR_FIELD("fill_color"), label: "Active part: own colour" },
                  ),
                ]
              : []),
            ...(slides ? [{ ...COLOR_FIELD("target_color"), label: "Target colour", helper: "Where it is going after a tap or a drag, until it gets there" }] : []),
            ...((marks && ticked) || handles ? [{ name: "tick_color", label: "Marks' colour", selector: { ui_color: { include_none: true } } }] : []),
          ),
          ...part("Icon", { name: "show_icon", label: "Show the icon on the bar", selector: { boolean: {} } }),
          ...(up || c.show_state === false ? [] : part("Bars", { name: "show_bar_text", label: "Show the state on the bar", helper: "Off: the state and percentage go under the name", selector: { boolean: {} } })),
          ...(up || c.show_icon === false
            ? []
            : part(
                "Icon",
                grid(
                  { ...select("icon_glass", [["", "Default"], ...MATERIALS]), label: kind === "gate" ? "Icon material when closed" : "Icon material when up" },
                  { ...select("icon_on_glass", [["", "Default"], ...MATERIALS]), label: kind === "gate" ? "Icon material when open" : "Icon material when down" },
                ),
                grid(
                  {
                    ...select("switch_light", [
                      ["active", kind === "gate" ? "Colour when open" : "Colour when down"],
                      ["none", "None"],
                    ]),
                    label: "Lit button",
                  },
                  ...(c.switch_light === "none" ? [] : [{ name: "switch_glow", label: "Glow", selector: { boolean: {} } }]),
                ),
                { ...COLOR_FIELD("icon_background"), label: "Icon background" },
              )),
          ...(drawer ? part("Drawer", grid({ ...select("tray_glass", [["", "Default"], ...MATERIALS]), label: "Drawer material" }, { ...COLOR_FIELD("tray_color"), label: "Drawer colour" })) : []),
          ...(aside ? part("Settings button", grid({ ...select("settings_glass", [["", "Default"], ...MATERIALS]), label: "Settings button material", helper: "The round button at a bar's end" }, { ...COLOR_FIELD("settings_color"), label: "Settings button colour" })) : []),
          ...(up
            ? [
                ...(c.show_icon === false && !slats ? [] : part("Icon", grid({ ...select("buttons_glass", [["", "Default (frosted)"], ...MATERIALS]), label: "Round buttons material" }, { ...COLOR_FIELD("buttons_color"), label: "Round buttons colour" }))),
              ]
            : []),
          ...(filled
            ? part("Bars", {
                ...select("fill_ink", [
                  ["auto", "Automatic – by the fill's colour"],
                  ["light", "Light"],
                  ["dark", "Dark"],
                ]),
                label: "Text and icons on the fill",
              })
            : []),
          ...(paused ? part("Pause button", grid({ ...select("pause_glass", MATERIAL_OPTIONS), label: "Pause button material" }, { ...COLOR_FIELD("pause_button_color"), label: "Pause button colour" })) : []),
          ...(quick || tiltBtns
            ? part(
                "Quick choices",
                grid(
                  ...(quick ? [{ ...select("positions_glass", [["", "Default"], ...MATERIALS]), label: "Position buttons material" }] : []),
                  ...(tiltBtns ? [{ ...select("tilts_glass", up ? [["", "Default"], ...MATERIALS] : MATERIAL_OPTIONS), label: "Tilt buttons material" }] : []),
                ),
                { ...COLOR_FIELD("choices_color"), label: "Quick choice buttons' colour" },
              )
            : []),
        ],
      },
      { custom: "section", key: "advanced", title: "Advanced", schema: [{ ...GLASS_FIELD, group: "Card" }, YAML("styles")] },
    ];
  },
  lists: [
    { name: "positions", title: "Positions", label: (p) => p.name ?? p.icon ?? "Position", create: () => ({ name: "", value: 50 }), item: (_p, c) => (c?.kind === "desk" || /^(input_)?number\./.test(c?.entity ?? "") ? DESK_CHOICE : CHOICE) },
    { name: "tilts", title: "Slats", label: (p) => p.name ?? "Tilt", create: () => ({ name: "", value: 50 }), item: () => TILT_CHOICE, initial: () => defaultTilts() },
  ],
};

/** A blind's quick choice: a script to run, or a position / tilt to set. */
const CHOICE: Schema[] = [
  grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
  { name: "script", label: "Script", helper: "Run instead of setting a value", selector: { entity: { domain: "script" } } },
  { name: "value", label: "Value", selector: { number: { min: 0, max: 100, mode: "slider", unit_of_measurement: "%" } } },
];

/** A desk's saved place: its height in the number's own unit. */
const DESK_CHOICE: Schema[] = [...CHOICE.slice(0, 2), { name: "value", label: "Value", helper: "In the desk's own unit", selector: { number: { step: "any", mode: "box" } } }];

/** A tilt: as a position, but with no icon the card draws the slats as the tilt sets them. */
const TILT_CHOICE: Schema[] = [
  grid({ name: "name", selector: { text: {} } }, { name: "icon", helper: "Empty = the slats drawn as this tilt sets them", selector: { icon: {} } }),
  ...CHOICE.slice(1),
];

/** An element's own material (core/materials). */
const MATERIAL_OPTIONS: [string, string][] = MATERIALS;

/* the three cards of an automation's side panel (glass-automation, glass-sun-shading, glass-value-grid) */
const PART_LOOK = (defTitle: string) => ({
  custom: "section",
  key: "titles",
  title: "Title",
  schema: [
    grid({ name: "title", label: "Title", helper: defTitle, selector: { text: {} } }, { name: "show_title", label: "Show the title", selector: { boolean: {} } }),
  ],
});

/** The alarm cards' settings window: the glass of a card's background (the real liquid glass included). */
const SHEET_GLASS_FIELD: Schema = {
  name: "sheet_glass",
  selector: { select: { mode: "dropdown", options: [{ value: "", label: "Its own glass" }, ...GLASS_FIELD.selector.select.options.filter((o: { value: string }) => o.value)] } },
};

/** The alarm cards' days off: any calendars, their all-day events. */
const DAYS_OFF_HINT =
  "Calendars whose all-day events are days off: the Holiday integration's public holidays, a calendar of your holidays… An alarm on weekdays doesn't ring on them, an alarm with a weekend day rings on them as on a weekend (each alarm can turn that off in its settings). Events with a time – a meeting at 6:00 – don't count.";

export const alarmRingSpec: EditorSpec = {
  parts: ALARM_RING_PARTS,
  defaults: { display: "modal", style: "photo", snooze: 10 },
  form: (c) => [
    {
      custom: "section",
      key: "ring",
      title: "When an alarm rings",
      open: true,
      schema: [
        { custom: "hint", text: "Invisible until an alarm of the Glass alarms card rings: then Snooze (a tap, or a swipe up) and slide to stop. Put it once on the dashboard. See the documentation: Alarm ringing." },
        {
          ...select("display", [
            ["modal", "Modal over the dashboard"],
            ["popup", "Bubble Card pop-up (opens it)"],
            ["card", "In this card (the one inside the pop-up)"],
          ]),
          label: "Show as",
          helper: "Modal needs nothing else. A Bubble Card pop-up: this card opens it – put a second one into the pop-up, shown as In this card",
        },
        ...(c.display === "popup"
          ? [
              { name: "popup", label: "The pop-up's hash", helper: "#alarm – the Bubble Card pop-up to open", selector: { text: {} } },
            ]
          : []),
        ...(c.display === "card" ? [{ name: "height", label: "Height", helper: "100% – the whole pop-up (its size: over the dashboard or the whole screen)", selector: { text: {} } }] : []),
        {
          ...select("snooze", [
            ["5", "5 minutes"],
            ["9", "9 minutes"],
            ["10", "10 minutes"],
            ["15", "15 minutes"],
          ]),
          label: "Snooze",
        },
        ...(c.display === "card" || c.inline
          ? [{ name: "preview", label: "Show a sample", helper: "While nothing rings – to see its look", selector: { boolean: {} } }]
          : []),
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        {
          ...select("style", [
            ["photo", "A morning photo under liquid glass"],
            ["simple", "Simple: the time and the buttons on glass"],
          ]),
          label: "Layout",
        },
        ...(c.style !== "simple"
          ? [
              { name: "image", label: "Photo", helper: "Empty = the cards' own morning photo", selector: { text: {} } },
              grid({ ...select("panel_glass", [["", "Default"], ...MATERIALS]), label: "Glass over the photo" }, { ...COLOR_FIELD("panel_color"), label: "Its colour" }),
              { name: "night_image", label: "Photo at night", helper: "While the sun is below the horizon (sun.sun). Empty = the cards' own night photo, none = the day photo all the time", selector: { text: {} } },
              ...(c.night_image !== "none"
                ? [grid({ ...select("night_panel_glass", [["", "Default"], ...MATERIALS]), label: "Glass at night" }, { ...COLOR_FIELD("night_panel_color"), label: "Its colour" })]
                : []),
            ]
          : []),
        grid({ ...select("controls_glass", [["", "Default"], ...MATERIALS]), label: "Buttons' material" }, { ...COLOR_FIELD("controls_color"), label: "Buttons' colour" }),
      ],
    },
  ],
};

export const alarmsSpec: EditorSpec = {
  sidebarSections: ["alarms", "holidays", "sound"],
  parts: ALARMS_PARTS,
  defaults: { show_next: true, next_place: "below", layout: "list" },
  form: (c) => [
    {
      custom: "section",
      key: "alarms",
      title: "Alarms",
      open: true,
      schema: [
        { custom: "hint", text: "+ in the card creates an alarm with its own helpers and an automation from the Glass alarm blueprint (administrators). Each alarm's time, days, speakers and sound are set in the card. See the documentation: Alarm." },
        { name: "title", label: "Title", helper: "Empty = none, only +", selector: { text: {} } },
        {
          ...select("layout", [
            ["list", "A list of all the alarms"],
            ["carousel", "One alarm, the others a swipe away"],
          ]),
          label: "Layout",
        },
        { name: "show_next", label: "When the soonest alarm rings", helper: "Above the alarms: Alarm in 3 days, Mon 16. 11. 6:30", selector: { boolean: {} } },
        ...(c.show_next === false
          ? []
          : [
              {
                ...select("next_place", [
                  ["below", "Centred, under the title"],
                  ["head", "As the heading, beside +"],
                ]),
                label: "Where it says so",
              },
            ]),
        {
          ...select("minute_step", [
            ["1", "Every minute"],
            ["5", "5 minutes"],
            ["10", "10 minutes"],
            ["15", "15 minutes"],
            ["30", "30 minutes"],
          ]),
          label: "Minutes in the picker",
        },
        ...part("Alarms", { ...COLOR_FIELD("active_color"), label: "Colour when on" }),
      ],
    },
    {
      custom: "section",
      key: "holidays",
      title: "Days off",
      secondary: (c.skip_calendars ?? []).length ? "" : "Optional",
      schema: [
        { custom: "hint", text: DAYS_OFF_HINT },
        { name: "skip_calendars", label: "Calendars with days off", selector: { entity: { domain: "calendar", multiple: true } } },
      ],
    },
    {
      custom: "section",
      key: "sound",
      title: "Speakers and sound",
      secondary: c.players?.length || c.sounds?.length ? "" : "Optional",
      schema: [
        { name: "players", label: "Speakers offered", helper: "Empty = every media player", selector: { entity: { domain: "media_player", multiple: true } } },
        { name: "tap_opens_panel", label: "A tap opens the alarms from the right", helper: "Anywhere on the card but its + and the alarms themselves", selector: { boolean: {} } },
        { name: "only_players", label: "Only alarms ringing on", helper: "A room's card: its own speakers – empty = every alarm", selector: { entity: { domain: "media_player", multiple: true } } },
        { custom: "hint", text: "Sounds offered beside the cards' own melody – in YAML: sounds: [{ name: Radio, url: https://… }]." },
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...part("Alarms", grid({ ...select("list_glass", [["", "Default"], ...MATERIALS]), label: "Alarms' group material" }, { ...COLOR_FIELD("list_color"), label: "Alarms' group colour" })),
        ...part("Alarms", { ...COLOR_FIELD("days_color"), label: "Days it rings on" }),
        ...part("Switches", grid({ ...select("switch_glass", [["", "Plain track"], ...MATERIALS]), label: "Switch material when off" }, { ...COLOR_FIELD("switch_color"), label: "Switch colour when on" })),
        ...part("+ button", grid({ ...select("add_glass", [["", "Default"], ...MATERIALS]), label: "+ button material" }, { ...COLOR_FIELD("add_color"), label: "+ button colour" })),
        ...part("Settings window", grid({ ...SHEET_GLASS_FIELD, label: "Window material" }, { ...COLOR_FIELD("sheet_color"), label: "Window colour" })),
        ...part("Settings window", grid({ ...select("controls_glass", [["", "Default"], ...MATERIALS]), label: "Controls' material" }, { ...COLOR_FIELD("controls_color"), label: "Controls' colour" })),
      ],
    },
    { custom: "section", key: "advanced", title: "Advanced", schema: [{ ...GLASS_FIELD, group: "Card" }, YAML("styles")] },
  ],
};

const WEBRTC_CAMERA: Credit = {
  kind: "requires",
  name: "WebRTC Camera",
  url: "https://github.com/AlexxIT/WebRTC",
  author: "AlexxIT",
  author_url: "https://github.com/AlexxIT",
  note: "Plays the live picture (RTSP through go2rtc); its settings go through this card.",
};
const FRIGATE_CARD: Credit = {
  kind: "inspired",
  name: "Advanced Camera Card (Frigate card)",
  url: "https://github.com/dermotduffy/advanced-camera-card",
  author: "dermotduffy",
  author_url: "https://github.com/dermotduffy",
  note: "Frigate's recordings next to the live picture, played in its place.",
};

/** WebRTC Camera's settings, as its documentation has them (glass-camera passes them on). */
const WEBRTC_FIELDS = (cardLevel: boolean): Schema[] => [
  ...(cardLevel ? [] : [{ name: "url", label: "Live picture: RTSP or go2rtc stream", helper: "Played by WebRTC Camera (HACS). Empty: the camera entity's own stream", selector: { text: {} } }]),
  {
    name: "poster",
    label: "Picture before the stream runs",
    helper: cardLevel ? "An image's URL or a camera / image entity" : "An image's URL or a camera / image entity – default: the camera's own picture",
    selector: { text: {} },
  },
  grid(
    { name: "mode", label: "Ways to play (in order)", helper: "webrtc,mse,hls,mjpeg", selector: { text: {} } },
    { name: "media", label: "Media", helper: "video,audio (microphone: talk back)", selector: { text: {} } },
  ),
  grid(
    { name: "server", label: "go2rtc server", helper: "Default: the WebRTC integration's", selector: { text: {} } },
    { name: "intersection", label: "Plays when this much is seen", helper: "0–1, default 0.75; 0 = always", selector: { number: { min: 0, max: 1, step: 0.05, mode: "box" } } },
  ),
  grid({ name: "muted", label: "Muted", selector: { boolean: {} } }, { name: "ui", label: "Its own controls", selector: { boolean: {} } }),
  grid({ name: "background", label: "Plays when not seen", selector: { boolean: {} } }, { name: "poster_remote", label: "Poster from go2rtc", selector: { boolean: {} } }),
  { name: "title", label: "Its title", selector: { text: {} } },
  { custom: "hint", text: "Pan / tilt, shortcuts, digital zoom, more streams and its CSS – in YAML, as in its documentation." },
  YAML("ptz"),
  YAML("shortcuts"),
  YAML("digital_ptz"),
  YAML("streams"),
  YAML("style"),
];

export const securitySpec: EditorSpec = {
  parts: SECURITY_PARTS,
  defaults: { layout: "card", keypad: "ask", keyboard: true, close_popup: true, show_sensors: true, drawer: true, drawer_style: "pill", sensor_items: "list" },
  form: [
    { custom: "hint", text: "Any alarm (alarm_control_panel). With Alarmo it also shows which modes can be armed now, the exact countdown and a wrong code, and offers skip delay and arm anyway." },
    { name: "entity", selector: { entity: { domain: "alarm_control_panel" } } },
    {
      ...select("layout", [
        ["card", "The whole panel"],
        ["header", "Only the mode buttons (for a pop-up header)"],
        ["keypad", "Only the keypad (for a pop-up of its own)"],
      ]),
      label: "Layout",
    },
    { name: "height", label: "Height", helper: "Layout keypad: 100% – the whole pop-up (its size: over the dashboard or the whole screen)", selector: { text: {} } },
    grid(
      { name: "labels", label: "Names on the header's buttons", helper: "Off: round icons only (a phone)", selector: { boolean: {} } },
      { ...select("align", [["start", "At the start"], ["end", "At the end"], ["stretch", "Across the whole width"]]), label: "Header's buttons" },
    ),
    { name: "dropdown", label: "Header: modes in a drop-down", helper: "One button with the mode in force, the others in its list", selector: { boolean: {} } },
    {
      name: "keypad_popup",
      label: "Keypad in a pop-up",
      helper: "The #hash of a Bubble Card pop-up with the keypad (layout: keypad). Empty: over the screen",
      selector: { text: {} },
    },
    grid({ name: "name", selector: { text: {} } }, { ...select("keypad", [["ask", "When an action needs it (over the screen)"], ["auto", "Whenever a code is needed (in the card)"], ["always", "Always"], ["never", "Never"]]), label: "Keypad" }),
    {
      name: "modes",
      label: "Arm buttons",
      helper: "Default: the modes the alarm supports",
      selector: {
        select: {
          multiple: true,
          options: [
            { value: "away", label: "Away" },
            { value: "home", label: "Home" },
            { value: "night", label: "Night" },
            { value: "vacation", label: "Vacation" },
            { value: "custom_bypass", label: "Custom" },
          ],
        },
      },
    },
    grid(
      { name: "keyboard", label: "Physical keypad types into it", helper: "A USB / Bluetooth keypad or keyboard: digits, Enter, Backspace, Esc", selector: { boolean: {} } },
      { name: "close_popup", label: "Close the pop-up when it's over", helper: "In a Bubble Card pop-up: closes once the alarm is disarmed or armed", selector: { boolean: {} } },
    ),
    grid(
      { name: "show_sensors", label: "Open and bypassed sensors", helper: "Under the state: what's open, what started it", selector: { boolean: {} } },
      { name: "drawer", label: "Sensors' drawer", helper: "A bar that says what's open; a tap shows every sensor", selector: { boolean: {} } },
    ),
    { name: "sensors", label: "Sensors", helper: "Default: Alarmo's sensors of this alarm", selector: { entity: { multiple: true, domain: "binary_sensor" } } },
    grid(
      { ...select("drawer_style", [["pill", "A pill with an arrow"], ["bar", "A bar with a round button"]]), label: "Drawer's bar" },
      { ...select("sensor_items", [["list", "Rows"], ["pills", "Pills"]]), label: "Sensors in the drawer" },
    ),
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        { ...GLASS_FIELD, group: "Card" },
        { ...TINT_FIELD("glass_tint", "Glass color"), group: "Card" },
        { ...CONTROL_GLASS_FIELD, group: "Buttons" },
        ...part("Bar", grid({ ...select("bar_glass", [["", "Control glass (default)"], ...MATERIALS]), label: "Bar material" }, { ...COLOR_FIELD("bar_color"), label: "Bar colour" })),
        ...part("Mode buttons", grid({ ...select("buttons_glass", [["", "Default"], ...MATERIALS]), label: "Buttons' material" }, { ...COLOR_FIELD("buttons_color"), label: "Buttons' colour" })),
        ...part(
          "Round button, Arm anyway",
          grid({ ...select("actions_glass", [["", "Control glass (default)"], ...MATERIALS]), label: "Material" }, { ...COLOR_FIELD("actions_color"), label: "Colour" }),
        ),
        ...part(
          "Header: the button in force",
          grid({ ...select("active_glass", [["", "Dark (default)"], ...MATERIALS]), label: "Material" }, { ...COLOR_FIELD("active_color"), label: "Colour" }),
        ),
        ...part("Keypad", grid({ ...select("keys_glass", [["", "Control glass (default)"], ...MATERIALS]), label: "Keys' material" }, { ...COLOR_FIELD("keys_color"), label: "Keys' colour" })),
        ...part("Sensors' drawer", grid({ ...select("tray_glass", [["", "Default"], ...MATERIALS]), label: "Drawer material" }, { ...COLOR_FIELD("tray_color"), label: "Drawer colour" })),
        ...part("Sensors", grid({ ...select("sensors_glass", [["", "Control glass (default)"], ...MATERIALS]), label: "Pills' material" }, { ...COLOR_FIELD("sensors_color"), label: "Pills' colour" })),
        ...part("Message", grid({ ...select("message_glass", [["", "Default"], ...MATERIALS]), label: "Message material" }, { ...COLOR_FIELD("message_color"), label: "Message colour" })),
      ],
    },
    expandable("Advanced", [YAML("styles")]),
  ],
};

export const cameraSpec: EditorSpec = {
  parts: CAMERA_PARTS,
  credits: [WEBRTC_CAMERA, FRIGATE_CARD],
  defaults: {
    layout: "auto",
    aspect_ratio: "16/9",
    fit: "cover",
    controls: "below",
    severity: "all",
    hours: 48,
    return_after: 30,
    show_live: true,
    show_events: true,
    show_controls: true,
    show_detections: true,
    show_timeline: false,
    show_severity: true,
    show_fullscreen: true,
    zoom: true,
    sticky: true,
    badge_position: "top-left",
  },
  form: (c) => [
    {
      custom: "section",
      key: "view",
      title: "Layout",
      open: true,
      schema: [
        {
          ...select("layout", [
            ["auto", "By the card's width"],
            ["side", "Recordings beside the picture"],
            ["stacked", "Picture above the recordings (phone)"],
          ]),
          label: "Layout",
        },
        grid(
          { ...select("aspect_ratio", [["16/9", "16 : 9"], ["4/3", "4 : 3"], ["1/1", "1 : 1"], ["9/16", "9 : 16 (doorbell)"]]), label: "Picture shape" },
          { ...select("fit", [["cover", "Fill (crop the edges)"], ["contain", "Whole picture"]]), label: "Picture fit" },
        ),
        { ...select("controls", [["below", "Under the picture"], ["overlay", "On the picture"]]), label: "Camera's entities" },
        grid(
          ...(c.layout === "stacked" ? [] : [{ name: "list_width", label: "Recordings' column", helper: "Default as a dashboard's left side: minmax(320px, 0.36fr)", selector: { text: {} } }]),
          { name: "list_columns", label: "Thumbnails in a row", helper: "Empty = as many as fit", selector: { number: { min: 1, max: 6, mode: "box" } } },
        ),
        { name: "height", label: "Card height", helper: "Empty = as tall as the picture; fill = down to the dock / the screen's bottom; or CSS, e.g. 640px – the recordings fill it and scroll", selector: { text: {} } },
        {
          ...select("badge_position", [
            ["top-left", "Top left"],
            ["top-right", "Top right"],
            ["bottom-left", "Bottom left"],
            ["bottom-right", "Bottom right"],
          ]),
          label: "Where Live sits on the picture",
        },
        ...(c.layout === "side" ? [] : [{ name: "sticky", label: "Picture stays at the top while the recordings scroll", selector: { boolean: {} } }]),
      ],
    },
    {
      custom: "section",
      key: "parts",
      title: "Parts",
      schema: [
        grid({ name: "show_live", label: "Live picture", selector: { boolean: {} } }, { name: "show_events", label: "Recordings", selector: { boolean: {} } }),
        grid(
          { name: "show_switcher", label: "Camera switch", helper: "Default: only when no camera is switched elsewhere (its `active`, e.g. a pop-up header's buttons)", selector: { boolean: {} } },
          { name: "show_controls", label: "Camera's entities", selector: { boolean: {} } },
        ),
        { name: "switch_group", label: "Cameras picked in a group", helper: "The cameras are offered in this group – a Tabs card with the same group (a drop-down in a pop-up's header) switches them", selector: { text: {} } },
        { name: "show_all", label: "All cameras at once", helper: "First every camera side by side; a tap shows one alone with its recordings", selector: { boolean: {} } },
        grid({ name: "show_detections", label: "What it sees now", selector: { boolean: {} } }, { name: "show_timeline", label: "Time line", selector: { boolean: {} } }),
        grid(
          { name: "show_severity", label: "Alerts / detections switch", helper: "Above the recordings: All · Alerts · Detections", selector: { boolean: {} } },
          { name: "show_fullscreen", label: "Full-screen button", selector: { boolean: {} } },
        ),
        ...(c.show_severity === false
          ? []
          : [{ ...select("severity_position", [["top", "Above the recordings"], ["bottom", "Under the recordings"]]), label: "Where the switch sits" }]),
        grid(
          { name: "zoom", label: "Zoom into the picture", helper: "Mouse wheel or two fingers; a double tap back", selector: { boolean: {} } },
          { name: "show_today", label: '"Today" heading', helper: "Off: today's recordings start right at the top", selector: { boolean: {} } },
        ),
      ],
    },
    {
      custom: "section",
      key: "frigate",
      title: "Recordings (Frigate)",
      guide: "frigate",
      schema: [
        { custom: "hint", text: "Recordings come from the Frigate integration (HACS) – Frigate's own cameras find them by themselves." },
        grid(
          { ...select("severity", [["all", "Alerts and detections"], ["alert", "Alerts only"], ["detection", "Detections only"]]), label: "Which" },
          { name: "hours", label: "Hours back", selector: { number: { min: 1, max: 720, mode: "box" } } },
        ),
        grid(
          { name: "return_after", label: "Back to live after (s)", helper: "After a recording ended or was paused; 0 = stay", selector: { number: { min: 0, max: 600, mode: "box" } } },
          { name: "all_cameras", label: "Every camera's recordings", selector: { boolean: {} } },
        ),
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...part("Recordings", grid({ ...select("list_glass", [["", "Default"], ...MATERIALS]), label: "Recordings' material" }, { ...COLOR_FIELD("list_color"), label: "Recordings' colour" })),
        ...part("Recordings", grid({ ...select("label_glass", [["", "Default"], ...MATERIALS]), label: "Labels' material" }, { ...COLOR_FIELD("label_color"), label: "Labels' colour" })),
        ...part("Recordings", grid({ ...COLOR_FIELD("alert_color"), label: "Alerts' colour" }, { ...COLOR_FIELD("selected_color"), label: "The one playing" }, { ...COLOR_FIELD("event_color"), label: "Other recordings on the time line" })),
        ...part("On the picture", grid({ ...select("badge_glass", [["", "Default"], ...MATERIALS]), label: "Live / time material" }, { ...COLOR_FIELD("badge_color"), label: "Live / time colour" })),
        ...part("On the picture", grid({ ...select("seen_glass", [["", "Default"], ...MATERIALS]), label: "What it sees – material" }, { ...COLOR_FIELD("seen_color"), label: "What it sees – colour" })),
        ...part("Player", grid({ ...select("player_glass", [["", "Default"], ...MATERIALS]), label: "Player's material" }, { ...COLOR_FIELD("player_color"), label: "Player's colour" })),
        ...part("Cameras", grid({ ...select("switcher_glass", [["", "Default"], ...MATERIALS]), label: "Camera switch material" }, { ...COLOR_FIELD("switcher_color"), label: "Camera switch colour" })),
        ...part("Camera's entities", grid({ ...select("controls_glass", [["", "Default"], ...MATERIALS]), label: "Pills' material" }, { ...COLOR_FIELD("controls_color"), label: "Pills' colour" })),
        ...part("Time line", grid({ ...select("timeline_glass", [["", "Default"], ...MATERIALS]), label: "Time line material" }, { ...COLOR_FIELD("timeline_color"), label: "Time line colour" })),
      ],
    },
    {
      custom: "section",
      key: "advanced",
      title: "Advanced",
      schema: [{ ...GLASS_FIELD, group: "Card" }, YAML("styles")],
    },
    {
      custom: "section",
      key: "webrtc",
      title: "Live picture (WebRTC Camera)",
      schema: [{ custom: "hint", text: "WebRTC Camera's settings for every camera – a camera's own (in its list item) win." }, ...WEBRTC_FIELDS(true)],
    },
  ],
  lists: [
    {
      name: "cameras",
      title: "Cameras",
      label: (d) => d.name ?? shortId(d.camera) ?? "Camera",
      create: () => ({ camera: "" }),
      item: () => [
        { name: "camera", label: "Camera", selector: { entity: { domain: "camera" } } },
        grid({ name: "name", label: "Name", selector: { text: {} } }, { name: "icon", label: "Icon", selector: { icon: {} } }),
        { custom: "hint", text: "Entities under the picture (a light, night vision…) – as the status bar's pills: an entity, or { entity, dropdown: true, rules: … }." },
        YAML("items"),
        { custom: "hint", text: "Optional: shown while a condition holds (switched elsewhere, e.g. a pop-up header's buttons) – { entity: input_boolean.camera_1, state: on }." },
        YAML("active"),
        ...WEBRTC_FIELDS(false),
        { custom: "hint", text: "Optional: any other card as the live picture; Frigate's camera name when it differs." },
        YAML("live_card"),
        { name: "frigate_camera", label: "Frigate camera name", selector: { text: {} } },
      ],
    },
  ],
};

export const automationSpec: EditorSpec = {
  parts: AUTOMATION_PARTS,
  defaults: { show_title: true, show_state: true },
  form: (c) => [
    {
      custom: "section",
      key: "main",
      title: "Automation",
      open: true,
      schema: [
        { name: "entity", label: "Automation", helper: "Or any switch / input_boolean", selector: { entity: { domain: ["automation", "switch", "input_boolean"] } } },
        grid({ name: "icon", selector: { icon: {} } }, { name: "show_state", label: "On / Off beside the switch", selector: { boolean: {} } }),
        ...part("Switch", { ...COLOR_FIELD("color"), label: "Colour when on" }),
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [{ ...select("switch_glass", [["", "Plain track"], ...MATERIAL_OPTIONS]), label: "Switch material", group: "Switch" }],
    },
    {
      custom: "section",
      key: "pause",
      title: "Switching off for a while",
      secondary: c.pause_for ? "" : "Optional",
      schema: [
        {
          custom: "hint",
          text: "Three helpers of your own: a dropdown (input_select) with how long – e.g. 1 hour, Until tomorrow, Until a time, For good – a date and time when it comes back, and a time for “until a time”. The card shows and sets them; switching back on is a small automation in HA. See the documentation: Automation cards.",
        },
        { name: "pause_for", label: "How long (input_select)", selector: { entity: { domain: "input_select" } } },
        grid(
          { name: "resume_at", label: "Comes back at (input_datetime)", selector: { entity: { domain: "input_datetime" } } },
          { name: "pause_until", label: "Time for “until” (input_datetime)", selector: { entity: { domain: "input_datetime" } } },
        ),
      ],
    },
    PART_LOOK("Empty = the automation's name"),
    { custom: "section", key: "advanced", title: "Advanced", schema: [YAML("styles")] },
  ],
};

export const sunShadingSpec: EditorSpec = {
  parts: AUTOMATION_PARTS,
  defaults: { show_title: true, show_compass: true, show_details: true, layout: "side", compass_glass: "watch", sun_style: "icon", show_letters: true, show_ticks: true, size: 124, ring_width: 9 },
  form: (c) => [
    {
      custom: "section",
      key: "main",
      title: "What it shows",
      open: true,
      schema: [
        grid({ name: "sun", label: "Sun", selector: { entity: { domain: "sun" } } }, { name: "light", label: "Light outside (lx)", selector: { entity: { domain: "sensor" } } }),
        grid(
          { name: "shading", label: "Shading decision", helper: "A sensor: open / min / mid / max", selector: { entity: {} } },
          { name: "target_tilt", label: "Target tilt", selector: { entity: {} } },
        ),
        grid({ name: "show_compass", label: "Compass", selector: { boolean: {} } }, { name: "show_details", label: "Text beside it", selector: { boolean: {} } }),
        grid({ name: "title", label: "Title", helper: "Empty = Current state", selector: { text: {} } }, { name: "show_title", label: "Show the title", selector: { boolean: {} } }),
      ],
    },
    {
      custom: "section",
      key: "azimuth",
      title: "Shading azimuth",
      secondary: c.azimuth_from !== undefined ? "" : "Optional",
      schema: [
        {
          custom: "hint",
          text: "The sun's directions (azimuth) in which it shines into the room: 90° east, 180° south, 270° west. Inside this range the automation shades fully – also with a low sun, when the light sensor alone can't be relied on. Drawn on the compass as a sector.",
        },
        grid(
          { name: "azimuth_from", label: "From (°)", selector: { number: { min: 0, max: 360, step: 1, mode: "slider", unit_of_measurement: "°" } } },
          { name: "azimuth_to", label: "To (°)", selector: { number: { min: 0, max: 360, step: 1, mode: "slider", unit_of_measurement: "°" } } },
        ),
        expandable("When the sun is high", [
          { custom: "hint", text: "A high sun only glances off the glass from the side (a roof overhang, a balcony): above this height a narrower range applies. Leave empty if not needed." },
          { name: "azimuth_high_above", label: "Above (° of height)", selector: { number: { min: 0, max: 90, mode: "slider", unit_of_measurement: "°" } } },
          grid(
            { name: "azimuth_high_from", label: "From (°)", selector: { number: { min: 0, max: 360, mode: "slider", unit_of_measurement: "°" } } },
            { name: "azimuth_high_to", label: "To (°)", selector: { number: { min: 0, max: 360, mode: "slider", unit_of_measurement: "°" } } },
          ),
        ]),
        { name: "horizon", label: "Horizon (°)", helper: "Roofs or a hill: below this height the sun counts as set", selector: { number: { min: 0, max: 30, mode: "slider", unit_of_measurement: "°" } } },
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        grid(
          ...part("Compass", { ...select("compass_glass", [["watch", "Watch face (glass, glare)"], ...MATERIAL_OPTIONS]), label: "Compass material" }),
          { ...select("sun_style", [["icon", "Realistic sun"], ["dot", "Dot"]]), label: "Sun" },
        ),
        grid({ name: "show_letters", label: "Cardinal points (N E S W)", selector: { boolean: {} } }, { name: "show_ticks", label: "Ticks", selector: { boolean: {} } }),
        grid(
          { ...select("layout", [["side", "Text beside the compass"], ["below", "Text under the compass"]]), label: "Layout" },
          { name: "size", label: "Compass size", selector: { number: { min: 80, max: 240, mode: "slider", unit_of_measurement: "px" } } },
        ),
        { name: "ring_width", label: "Light ring width", selector: { number: { min: 2, max: 14, mode: "slider" } } },
        ...part("Compass", grid({ ...COLOR_FIELD("band_color"), label: "Shading azimuth colour" }, { ...COLOR_FIELD("light_color"), label: "Light ring colour" })),
        ...part("Compass", { ...COLOR_FIELD("sun_color"), label: "Sun colour (dot)" }),
      ],
    },
    {
      custom: "section",
      key: "advanced",
      title: "Advanced",
      schema: [
        { custom: "hint", text: "labels: the shading states in your words, e.g. { open: No shading, max: Strong shading }. thresholds_attribute: an attribute of the shading sensor with lux per level – marks on the light ring." },
        YAML("labels"),
        { name: "thresholds_attribute", selector: { text: {} } },
        YAML("styles"),
      ],
    },
  ],
};

export const valueGridSpec: EditorSpec = {
  parts: AUTOMATION_PARTS,
  defaults: { show_title: true, show_months: true, current_glass: "dark", field_glass: "flat" },
  form: (c) => [
    {
      custom: "section",
      key: "main",
      title: "Table",
      open: true,
      schema: [
        {
          custom: "hint",
          text: "Numbers (input_number) in a table with − / + on each. Columns are modes – e.g. Strong sun and Weak sun – rows the levels (Min, Medium, Max). The current column is marked: by its months, or by a sensor's state. The automation reads the numbers itself; the card only shows and sets them. See the documentation: Automation cards.",
        },
        grid({ name: "title", label: "Title", selector: { text: {} } }, { name: "unit", label: "Unit", helper: "e.g. %", selector: { text: {} } }),
        grid({ name: "show_title", label: "Show the title", selector: { boolean: {} } }, { name: "show_months", label: "Months on the card", selector: { boolean: {} } }),
      ],
    },
    {
      custom: "section",
      key: "columns",
      title: "Columns (modes)",
      secondary: `${(c.columns ?? []).length}`,
      schema: [
        { custom: "hint", text: "Each column: its months (from – to, 1–12; over New Year works too). The column without months is the rest of the year. Months in input_numbers can be changed right on the card." },
        { custom: "list", list: "columns" },
      ],
    },
    {
      custom: "section",
      key: "rows",
      title: "Rows",
      secondary: `${(c.rows ?? []).length}`,
      schema: [{ custom: "hint", text: "Each row: its numbers, one per column in the columns' order." }, { custom: "list", list: "rows" }],
    },
    {
      custom: "section",
      key: "active",
      title: "Current column by a state",
      secondary: c.active ? "" : "Optional",
      schema: [
        { custom: "hint", text: "Instead of months: a sensor whose state says the mode (e.g. summer / winter); each column then has the state it stands for." },
        { name: "active", label: "Sensor", selector: { entity: {} } },
      ],
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...part("Fields", grid({ ...select("current_glass", MATERIAL_OPTIONS), label: "Current column's fields material" }, { ...select("field_glass", MATERIAL_OPTIONS), label: "Other fields material" })),
        ...part("Fields", grid({ ...COLOR_FIELD("active_color"), label: "Current column colour" }, { ...COLOR_FIELD("cell_color"), label: "Other fields' colour" })),
      ],
    },
    { custom: "section", key: "advanced", title: "Advanced", schema: [YAML("styles")] },
  ],
  lists: [
    {
      name: "columns",
      title: "Columns (modes)",
      label: (x) => x.name ?? "Column",
      create: () => ({ name: "" }),
      item: () => [
        grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        grid(
          { name: "months_from", label: "From month (input_number)", selector: { entity: { domain: ["input_number", "number"] } } },
          { name: "months_to", label: "To month (input_number)", selector: { entity: { domain: ["input_number", "number"] } } },
        ),
        grid(
          { name: "from_month", label: "Or fixed: from month", selector: { number: { min: 1, max: 12, mode: "box" } } },
          { name: "to_month", label: "to month", selector: { number: { min: 1, max: 12, mode: "box" } } },
        ),
        { name: "state", label: "State (with a sensor)", helper: "Only with “Current column by a state”", selector: { text: {} } },
      ],
    },
    {
      name: "rows",
      title: "Rows",
      label: (r) => r.name ?? "Row",
      create: () => ({ name: "", entities: [] }),
      item: () => [
        { name: "name", selector: { text: {} } },
        { name: "entities", label: "Numbers, one per column", selector: { entity: { multiple: true, domain: ["input_number", "number"] } } },
      ],
    },
  ],
};

export const dockSpec: EditorSpec = {
  noGlass: true,
  parts: DOCK_PARTS,
  defaults: { indicator: "pill", show_icons: true, bare: false, scroll: false, fade: false, side: "bottom" },
  // an old `inline: true` is the fourth place: `side: inline` (cards/dock takes both)
  // the phone's own place and size (responsive.mobile) as fields of their own
  normalize: (c) => {
    const out: Record<string, any> =c.inline && c.side !== "inline" ? { ...c, side: "inline" } : { ...c };
    const m = c.responsive?.mobile ?? {};
    out.mobile_side = m.side ?? "same";
    if (m.compact !== undefined) out.mobile_compact = m.compact;
    if (m.labels !== undefined) out.mobile_labels = m.labels;
    if (m.status !== undefined) out.mobile_status = m.status;
    if (m.stretch !== undefined) out.mobile_stretch = m.stretch;
    if (m.size !== undefined) out.mobile_size = m.size;
    return out;
  },
  adjust: (next) => {
    const { inline: _old,
      mobile_side,
      mobile_compact,
      mobile_labels,
      mobile_stretch,
      mobile_size,
      mobile_status, ...rest } = next;
    const resp = { ...(rest.responsive ?? {}) };
    const m = { ...(resp.mobile ?? {}) };
    if (mobile_side && mobile_side !== "same") m.side = mobile_side;
    else delete m.side;
    if (mobile_compact !== undefined) m.compact = mobile_compact;
    if (mobile_labels !== undefined) m.labels = mobile_labels;
    if (mobile_stretch !== undefined) m.stretch = mobile_stretch;
    if (mobile_size) m.size = mobile_size;
    else delete m.size;
    if (
      mobile_status &&
      typeof mobile_status === "object" &&
      Object.keys(mobile_status).length
    )
      m.status = mobile_status;
    else delete m.status;
    if (Object.keys(m).length) resp.mobile = m;
    else delete resp.mobile;
    if (Object.keys(resp).length) rest.responsive = resp;
    else delete rest.responsive;
    return rest;
  },
  // only what applies where it is: at a side the names are tips and nothing scrolls under it,
  // in a panel it neither floats, shrinks nor fades
  form: (c) => {
    const where = c.inline || c.side === "inline" ? "inline" : c.side === "left" || c.side === "right" || c.side === "top" ? c.side : "bottom";
    const bottom = where === "bottom";
    const floating = bottom || where === "top";
    const PLACES: [string, string][] = [
      ["bottom", "At the bottom of the screen"],
      ["top", "At the top of the screen"],
      ["left", "A column at the left edge"],
      ["right", "A column at the right edge"],
      ["inline", "In a panel"],
    ];
    const n = (c.items ?? []).length;
    return [
      {
        custom: "section",
        key: "place",
        title: "Position",
        secondary: PLACES.find(([k]) => k === where)?.[1] ?? "",
        open: true,
        schema: [
          { ...select("side", PLACES), label: "Where" },
          ...(where === "inline" ? [{ name: "columns", label: "Buttons per row", helper: "More buttons make more rows in one rounded panel", selector: { number: { min: 1, max: 12, mode: "box" } } }] : []),
          ...(bottom
            ? [
                {
                  name: "collapse",
                  label: "Shrink after (s)",
                  helper: "Left alone this long, it shrinks to the open button – its name and pages stay; a tap opens it again. Empty = never",
                  selector: { number: { min: 0, max: 120, mode: "box", unit_of_measurement: "s" } },
                },
              ]
            : []),
          ...(where === "inline"
            ? []
            : [
                {
                  name: "offset",
                  label: "Distance from the screen's edge",
                  selector: { number: { min: 0, max: 200, mode: "box", unit_of_measurement: "px" } },
                },
                {
                  ...select("mobile_side", [
                    ["same", "As here"],
                    ["bottom", "At the bottom"],
                    ["top", "At the top"],
                  ]),
                  label: "On a phone",
                  helper:
                    "Where it floats on a phone's screen; the cards scroll under it",
                },]),
        ],
      },
      // how thick and how long: a row's height and width, a column's width and height
      ...(where === "inline"
        ? []
        : [
            {
              custom: "section",
              key: "size",
              title: "Size",
              secondary: [c.size ? `${c.size} px` : "", c.length ? `${c.length}${/^\d+$/.test(String(c.length)) ? " px" : ""}` : ""].filter(Boolean).join(" · ") || "Optional",
              schema: [
                grid(
                  { name: "size", label: floating ? "Height" : "Width", helper: "Its buttons and icons grow and shrink with it; empty: 66 px, small 54 px", selector: { number: { min: 36, max: 160, mode: "box", unit_of_measurement: "px" } } },
                  ...(floating && (c.stretch || c.scroll) ? [] : [{ name: "length", label: floating ? "Width" : "Height", helper: "px, or e.g. 60% of the screen – the buttons spread over it; empty: as long as its buttons", selector: { text: {} } }]),
                ),
                { name: "mobile_size", label: "Height on a phone", helper: "Empty: as here", selector: { number: { min: 36, max: 160, mode: "box", unit_of_measurement: "px" } } },
              ],
            },
          ]),
      { custom: "section", key: "buttons", title: "Buttons", guide: "dock", secondary: `${n}`, open: true, schema: [{ custom: "list", list: "items" }] },
      ...(floating
        ? [
            {
              custom: "section",
              key: "scrolling",
              title: "Scrolling",
              secondary: c.fade || c.scroll ? "" : "Optional",
              schema: [
                ...(bottom
                  ? [
                { name: "fade", label: "Fade what scrolls under it", helper: "The page fades into the wallpaper above the dock", selector: { boolean: {} } },
                    ]
                  : []),
                { name: "scroll", label: "The full width – for phones", selector: { boolean: {} } },
              ],
            },
          ]
        : []),
      ...(where === "inline" || where === "left" || where === "right"
        ? []
        : [
            {
              custom: "section",
              key: "status",
              title: "Status pill",
              secondary: c.status || c.mobile_status ? "" : "Optional",
              schema: [
                {
                  custom: "hint",
                  text: "A card in a capsule of its own after the buttons – e.g. a status bar with the layout “One at a time” (layout: rotate): secured, the power, one after another. Delete it to remove the pill.",
                },
                { ...YAML("status"), label: "Status card" },
                { ...YAML("mobile_status"), label: "Status card on a phone" },
              ],
            },]),
      {
        custom: "section",
        key: "pages",
        title: "Pages without pop-ups",
        secondary: c.group ? String(c.group) : "Optional",
        schema: [
          { custom: "hint", text: "Buttons with a page id pick it in this group; cards show for it with the condition “select”." },
          { name: "group", label: "Page group", selector: { text: {} } },
        ],
      },
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          ...part(
          "Dock",
          {
            ...select("indicator", [
              ["pill", "Dark segment under the open one"],
              ["light", "White segment under the open one"],
              ["dot", "White dot under the open one"],
              ["accent", "The dashboard's accent under the open one"],
            ]),
            label: "The open one",
          },
          { name: "bare", label: "Icons only, no glass capsule", selector: { boolean: {} },
            },
            {
              name: "compact",
              label: "Small",
              helper:
                "Smaller buttons; with names they sit small under the icons",
              selector: { boolean: {} }, },
          // at a side the names are tips
          ...(where === "left" || where === "right"
            ? []
            : [
                { name: "labels", label: "Names beside the icons", selector: { boolean: {} } },
                ...(c.labels ? [{ name: "show_icons", label: "Icons with the names", selector: { boolean: {} } }] : []),
              ]),
            ...(where === "inline"
              ? []
              : [
                  { name: "keep", label: "Stays while a pop-up is open", helper: "The pop-up's pages and periods show in its own header instead (on a phone only a dock at the top stays)", selector: { boolean: {} } },
                  grid(
                    {
                      name: "mobile_compact",
                      label: "Small on a phone",
                      selector: { boolean: {} },
                    },
                    {
                      name: "mobile_labels",
                      label: "Names on a phone",
                      selector: { boolean: {} },
                    },
        ),
                  ...(where === "top" || where === "bottom" || c.mobile_side === "top" || c.mobile_side === "bottom"
                    ? [grid(
                        { name: "stretch", label: "The screen's full width", helper: "Less 16 px a side; the buttons share it", selector: { boolean: {} } },
                        { name: "mobile_stretch", label: "Full width on a phone", selector: { boolean: {} } },
                      )]
                    : []),
                ]),
          ),
          ...part(
            "Dock",
            grid(
              {
                ...select("pill_glass", [["", "Default"], ...MATERIALS]),
                label: "The open one's material",
              },
              { ...COLOR_FIELD("pill_color"), label: "The open one's colour" },
            ),
          ),
          ...(c.status || c.mobile_status
            ? part(
                "Status pill",
                grid(
                  {
                    ...select("status_glass", [
                      ["", "As the dock"],
                      ["none", "None"],
                      ...MATERIALS,
                    ]),
                    label: "Status pill material",
                  },
                  {
                    ...COLOR_FIELD("status_color"),
                    label: "Status pill colour",
                  },
                ),
                { ...select("status_place", [["beside", "Beside the buttons"], ["edge", "At the screen's right edge"]]), label: "Status pill place" },
              )
            : []),
        ],
      },
      {
        custom: "section",
        key: "advanced",
        title: "Advanced",
        schema: [
          ...(where === "inline" ? [] : [{ name: "align", label: "Centred under the area", helper: "A dashboard area's name (e.g. main); empty = the screen", selector: { text: {} } }]),
          YAML("styles"),
        ],
      },
    ];
  },
  lists: [
    {
      name: "items",
      title: "Buttons",
      clip: true,
      label: (i) => i.name ?? i.id ?? i.link ?? i.icon ?? "Button",
      create: () => ({ icon: "mdi:circle-outline", link: "#" }),
      item: (i, p) => [
        grid({ name: "icon", selector: { icon: {} } }, { name: "name", selector: { text: {} } }),
        grid(POPUP_LINK("link"), { name: "home", selector: { boolean: {} } }),
        // a page id only means something with the dock's page group; a capsule of its own not in a panel
        ...(p?.group ? [{ name: "id", label: "Page id", selector: { text: {} } }] : []),
        ...(p?.inline || p?.side === "inline" ? [] : [{ name: "break", label: "A capsule of its own from this button on", selector: { boolean: {} } }]),
        {
          name: "badge",
          label: "Count important alerts",
          helper: "A number on the button while important messages of this notifications sensor wait (sensor.glass_notifications)",
          selector: { entity: { filter: { domain: "sensor" } } },
        },
        expandable("Actions", actionFields(i, ["tap_action"])),
      ],
    },
  ],
};

export const nowSpec: EditorSpec = {
  parts: NOW_PARTS,
  // the card hides itself while nothing is on unless told otherwise
  defaults: { hide_empty: true, density: "normal", dividers: true },
  form: (c) => {
    const lights = (c.lights ?? []).length;
    const items = (c.items ?? []).length;
    return [
      {
        custom: "section",
        key: "now-card",
        title: "Card",
        secondary: c.title ?? "",
        open: true,
        schema: [
          { name: "title", label: "Title", helper: "E.g. “Running now”; empty = no heading.", selector: { text: {} } },
          { name: "hide_empty", label: "Hide while nothing is on", helper: "Off: shows “Nothing on”.", selector: { boolean: {} } },
        ],
      },
      {
        custom: "section",
        key: "now-lights",
        title: "Lights",
        secondary: lights ? `${lights} ${t(lights === 1 ? "room" : "rooms")}` : "",
        open: true,
        schema: [
          { custom: "hint", text: "Lights that are on are counted in one row: “4 lights · Living room 2 · Bathroom”. Its button switches off one room or all." },
          { custom: "list", list: "lights" },
          grid({ name: "light_icon", label: "Icon", selector: { icon: {} } }, COLOR_FIELD("light_color")),
        ],
      },
      {
        custom: "section",
        key: "now-items",
        title: "Devices",
        secondary: items ? `${items}` : "",
        open: true,
        schema: [
          { custom: "hint", text: "One row each while it is on: players, consoles, machines – with a button to switch it off, or what a washer or robot is doing." },
          { custom: "list", list: "items" },
        ],
      },
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          grid(
            { group: "Rows", ...select("density", [
              ["compact", "Compact"],
              ["normal", "Normal"],
              ["roomy", "Roomy"],
            ]), label: "Row height" },
            { group: "Rows", name: "dividers", label: "Lines between rows", selector: { boolean: {} } },
          ),
          { group: "Rows", name: "icon_size", label: "Icon circle (empty = 36)", selector: { number: { min: 24, max: 64, mode: "box", unit_of_measurement: "px" } } },
          { name: "button_size", label: "Button size (empty = 36)", selector: { number: { min: 24, max: 64, mode: "box", unit_of_measurement: "px" } } },
        ],
      },
      { custom: "section", key: "advanced", title: "Advanced", schema: [YAML("styles")] },
    ];
  },
  lists: [
    {
      name: "lights",
      title: "Lights by room",
      label: (l) => l.name ?? "Room",
      create: () => ({ name: "", entities: [] }),
      item: () => [
        grid({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        { name: "entities", label: "Lights", helper: "A light group counts its members.", selector: { entity: { multiple: true } } },
      ],
    },
    {
      name: "items",
      title: "Devices",
      label: (i) => i.name ?? shortId(i.entity) ?? "Device",
      create: () => ({ entity: "" }),
      item: (i) => {
        const type = i.type ?? "entity";
        const robot = type === "mower" || type === "vacuum";
        return [
          select("type", [
            ["entity", "On / off (switched off with the button)"],
            ["washer", "Washer or dryer"],
            ["mower", "Robot mower"],
            ["vacuum", "Robot vacuum"],
          ]),
          { name: "entity", selector: { entity: {} } },
          grid(
            { name: "name", selector: { text: {} } },
            { name: "room", helper: type === "vacuum" ? "Text, or the entity of the room it is in" : undefined, selector: { text: {} } },
          ),
          grid({ name: "icon", selector: { icon: {} } }, COLOR_FIELD("color")),
          ...(type === "entity" ? [{ name: "detail", helper: "A value after the room, e.g. a CPU load.", selector: { entity: {} } }] : []),
          ...(type === "washer" ? [{ name: "completion", helper: "Empty = found from the job state's name.", selector: { entity: {} } }] : []),
          ...(robot
            ? [grid({ name: "progress", selector: { entity: {} } }, { name: "time_left", selector: { entity: {} } }), ...(type === "mower" ? [{ name: "area", selector: { entity: {} } }] : [])]
            : []),
          ...(type === "entity"
            ? [expandable("When it counts as on and how it switches off", [YAML("active"), YAML("off_action")])]
            : []),
          expandable("Actions", actionFields(i, ["tap_action"])),
        ];
      },
    },
  ],
};

/** The notification card's categories when it names none (cards/notifications DEFAULT_CATEGORIES). */
const NOTE_CATEGORIES = [
  { id: "security", name: "Security", icon: "mdi:shield-home-outline" },
  { id: "devices", name: "Devices", icon: "mdi:devices" },
  { id: "energy", name: "Energy", icon: "mdi:lightning-bolt-outline", color: "#e0a43a" },
];

export const notificationsSpec: EditorSpec = {
  parts: NOTIFICATIONS_PARTS,
  defaults: { entity: "sensor.glass_notifications", place: "between", size: 36, snooze: 3600, row_style: "lines", icon_tint: "category", badge: "important", badge_style: "count", overlay_position: "top" },
  form: (c, hass) => {
    const list = c.place === "list";
    const missing = !!hass && !hass.states[c.entity ?? "sensor.glass_notifications"];
    return [
      grid(
        {
          ...select("place", [
            ["between", "Inline – in the free space beside the cards before it"],
            ["block", "A line of its own"],
            ["overlay", "Over its panel"],
            ["list", "A list of every message"],
          ]),
          label: "Layout",
        },
        ...(list ? [] : [{ name: "size", selector: { number: { min: 24, max: 64, mode: "box", unit_of_measurement: "px" } } }]),
      ),
      ...(list
        ? []
        : [
            {
              custom: "hint",
              text: "One message shows: the most serious (Alert, then Warning, then Info), the newest of them. The others are counted beside it (+2) – a tap opens them all.",
            },
          ]),
      ...(c.place === "overlay"
        ? [{ custom: "spot", name: "overlay_position", label: "Where on the panel", default: "top", helper: "The middle column: across the panel; a side: a shorter pill there. The panel's other cards stay under it." }]
        : []),
      {
        custom: "section",
        key: "badge",
        title: "Badge",
        secondary: "On the dock's button that opens this pop-up",
        schema: [
          {
            custom: "hint",
            text: "In a glass pop-up: the dock's button that opens it shows a badge while messages wait – also while the pop-up is closed. Important: the alerts with Important on, and the messages an automation sends with important: true.",
          },
          grid(
            {
              ...select("badge", [
                ["important", "Important messages (default)"],
                ["all", "Every message"],
                ["none", "No badge"],
              ]),
              label: "Counts",
            },
            ...(c.badge === "none"
              ? []
              : [
                  {
                    ...select("badge_style", [
                      ["count", "The number (default)"],
                      ["dot", "A mark only"],
                    ]),
                    label: "Shows",
                  },
                ]),
          ),
        ],
      },
      ...(c.badge === "none"
        ? []
        : [
            {
              custom: "section",
              key: "look",
              schema: [
                { ...select("badge_glass", [["", "Solid (default)"], ...MATERIALS]), label: "Badge material", group: "Badge" },
                { ...COLOR_FIELD("badge_color"), label: "Badge colour", helper: "Default: red", group: "Badge" },
              ],
            },
          ]),
      {
        custom: "section",
        key: "sources",
        title: "Where the alerts come from",
        secondary: "Automations and your sensors",
        open: true,
        schema: [
          { custom: "hint", text: "Two kinds: messages your automations send (kept in a sensor), and alerts from your sensors below – shown while their condition holds." },
          { name: "entity", label: "Messages from automations", selector: { entity: { filter: { domain: "sensor" } } } },
          missing
            ? { custom: "hint", text: "This sensor does not exist yet: copy packages/glass_notifications.yaml into config/packages and restart Home Assistant. It adds the sensor and the scripts glass_notify and glass_notify_dismiss." }
            : { custom: "hint", text: "An automation sends one with the action script.glass_notify: id, level, category, title, message, icon, link, important. The same id replaces it." },
          { custom: "list", list: "alerts" },
          { name: "snooze", label: "Dismissed alert hidden for", selector: { number: { min: 60, max: 86400, step: 60, mode: "box", unit_of_measurement: "s" } } },
        ],
      },
      {
        custom: "section",
        key: "categories",
        title: "Categories",
        secondary: "The filters on top and each message's colour",
        schema: [
          { custom: "hint", text: "A message or an alert names its category by the id; the list shows a filter for each category it has messages in." },
          { custom: "list", list: "categories" },
        ],
      },
      ...(list
        ? [
            ...(c.filters === false
              ? []
              : [
                  {
                    name: "controls_in_header",
                    label: "Filters in the pop-up's header",
                    helper: "In a pop-up with a glass header: in its bar instead of over the list; on a phone as a drop-down. More room for them: switch off the name in the header",
                    selector: { boolean: {} },
                  },
                ]),
            grid({ name: "filters", label: "Filters on top", default: true, selector: { boolean: {} } }, {
              ...select("icon_tint", [
                ["category", "By category and level (default)"],
                ["level", "By level only"],
                ["none", "None"],
              ]),
              label: "Icon colour",
            }),
            {
              name: "filter_group",
              label: "Filter picked in a group",
              helper:
                "A Tabs card with this group picks the filter – e.g. a drop-down in the pop-up's header (turn the filters on top off then)",
              selector: { text: {} },
            },
            {
              custom: "section",
              key: "look",
              schema: [
                {
                  ...select("row_style", [
                    ["lines", "Lines between them (default)"],
                    ["tiles", "Each a glass tile"],
                  ]),
                  label: "Rows",
                  group: "Rows",
                },
                ...(c.row_style === "tiles"
                  ? [
                      { ...select("row_glass", [["", "Liquid glass (WebGL, default)"], ...MATERIALS]), label: "Rows material", group: "Rows" },
                      { ...COLOR_FIELD("row_color"), label: "Rows colour", group: "Rows" },
                    ]
                  : []),
                { ...select("icon_glass", [["", "A tinted circle (default)"], ...MATERIALS]), label: "Icons material", group: "Icons" },
                { ...COLOR_FIELD("icon_color"), label: "Icons colour", group: "Icons" },
                { ...select("filter_glass", [["", "Control glass (default)"], ...MATERIALS]), label: "Filters material", group: "Filter" },
                { ...COLOR_FIELD("filter_color"), label: "Filters colour", group: "Filter" },
              ],
            },
          ]
        : []),
      expandable("Advanced", [YAML("styles")]),
    ];
  },
  lists: [
    {
      name: "alerts",
      title: "Alerts from your sensors",
      hint: "Each shows while its sensor is in the state you pick (or above / below a number).",
      label: (a) => a.title || a.condition?.entity || t("New alert"),
      create: () => ({ id: `alert_${Date.now().toString(36)}`, level: "warning", condition: { entity: "", state: "on" } }),
      item: (_a, parent) => {
        const cats = (parent?.categories as { id: string; name?: string }[] | undefined) ?? NOTE_CATEGORIES;
        return [
          {
            type: "grid",
            name: "condition",
            schema: [
              { name: "entity", label: "Sensor", selector: { entity: {} } },
              { name: "state", label: "When its state is", selector: { state: {} }, context: { filter_entity: "entity" } },
              { name: "above", label: "Or above", selector: { number: { mode: "box", step: "any" } } },
              { name: "below", label: "Or below", selector: { number: { mode: "box", step: "any" } } },
            ],
          },
          grid({ name: "title", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
          { name: "message", label: "Message", helper: "{state} – the sensor's state", selector: { text: {} } },
          grid(
            {
              ...select("level", [
                ["info", "Info"],
                ["warning", "Warning"],
                ["alert", "Alert"],
              ]),
              label: "Level",
            },
            {
              name: "category",
              label: "Category",
              selector: { select: { mode: "dropdown", custom_value: true, options: cats.map((x) => ({ value: x.id, label: t(x.name ?? x.id) })) } },
            },
          ),
          grid(POPUP_LINK("link"), { name: "important", label: "Important – counted on the dock", selector: { boolean: {} } }),
          expandable("More", [{ name: "id", helper: "Dismissing it hides it everywhere for the snooze time", selector: { text: {} } }, { ...YAML("condition"), label: "Condition (YAML)", helper: "Several sensors: and / or / not" }]),
        ];
      },
    },
    {
      name: "categories",
      title: "Categories",
      label: (x) => t(x.name ?? x.id ?? "Category"),
      create: () => ({ id: `cat_${Date.now().toString(36)}`, name: "", icon: "mdi:tag-outline" }),
      initial: () => NOTE_CATEGORIES.map((x) => ({ ...x })),
      item: () => [
        grid({ name: "name", selector: { text: {} } }, { name: "id", helper: "What messages send as category", selector: { text: {} } }),
        grid({ name: "icon", selector: { icon: {} } }, COLOR_FIELD("color")),
        { ...POPUP_LINK("link"), helper: "A tap on its messages goes there – those with no link of their own" },
      ],
    },
  ],
};
