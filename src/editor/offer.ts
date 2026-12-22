/*
 * After an install an admin is offered the demo home, once, in a Home Assistant notification; its
 * link installs it. This part runs with the cards – the demos and the studio come with the editor.
 */

import { loadLang, syncLang, tr } from "../i18n";
import { loadEditor } from "./lazy";

type Hass = { callWS<T>(m: Record<string, unknown>): Promise<T>; user?: { is_admin?: boolean } };

const SEEN = "glass-cards-starter";

function haHass(): Hass | undefined {
  return (document.querySelector("home-assistant") as any)?.hass;
}

function navigate(path: string) {
  history.pushState(null, "", path);
  window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
}

/**
 * Once per admin, the first time Glass Cards load on one of their dashboards: a Home Assistant
 * notification (the bell – on every page, the built-in Overview too) offering the demo home, with
 * a link that installs it and one that opens Dashboard Studio. Not when a Glass dashboard is there
 * already, and never again once made (closed without a click, it stays closed – updates included).
 * `?glass-setup` in the address makes it again.
 */
export async function offerStarter() {
  let hass: Hass | undefined;
  for (let i = 0; i < 40 && !(hass = haHass())?.user; i++) await new Promise((r) => setTimeout(r, 500));
  if (!hass?.user?.is_admin) return;
  if (!new URLSearchParams(location.search).has("glass-setup")) {
    const [seen, list] = await Promise.all([
      hass.callWS<{ value?: unknown }>({ type: "frontend/get_user_data", key: SEEN }).catch(() => undefined),
      hass.callWS<any[]>({ type: "lovelace/dashboards/list" }).catch(() => undefined),
    ]);
    if (!seen || !list) return;
    // offered before (the notification, or the bar of older versions)
    if (seen.value) return;
    // someone with a Glass dashboard uses Glass Cards already: nothing to offer
    if (list.some((d) => /glass/i.test(`${d.url_path} ${d.title ?? ""}`))) return;
  }
  syncLang(hass as any);
  await loadLang();
  // the links lead back here: a dashboard, where Glass Cards run
  const here = location.pathname;
  const message = [
    tr("If you want to see what they can do, there's a demo dashboard where you can try them out on dummy entities and devices."),
    "",
    `**[${tr("Install the demo dashboard")} →](${here}?${INSTALL})**`,
    "",
    `[${tr("Open Dashboard Studio")}](${here}?glass-studio) · [${tr("Videos on YouTube")}](${VIDEOS})`,
  ].join("\n");
  await (hass as any).callService?.("persistent_notification", "create", { notification_id: NOTE, title: tr("Glass Cards are installed"), message }).catch(() => undefined);
  await hass.callWS({ type: "frontend/set_user_data", key: SEEN, value: { notified: new Date().toISOString() } }).catch(() => undefined);
}

const NOTE = "glass_cards_demo";
/** The YouTube playlist of Glass Cards videos. */
const VIDEOS = "https://www.youtube.com/playlist?list=PLIpSbG71Ky3o";
const INSTALL = "glass-demo=install";
/** The hidden demo added along (the studio tells about it once it's open). */
export const ALSO_KEY = "glass-demo-also";

/** The notification's link: the demo home installed, then opened in Dashboard Studio. */
async function installFromUrl() {
  const q = new URLSearchParams(location.search);
  if (q.get("glass-demo") !== "install") return;
  q.delete("glass-demo");
  history.replaceState(history.state, "", `${location.pathname}${q.toString() ? `?${q}` : ""}${location.hash}`);
  let hass: Hass | undefined;
  for (let i = 0; i < 40 && !(hass = haHass())?.user; i++) await new Promise((r) => setTimeout(r, 500));
  if (!hass?.user?.is_admin) return;
  syncLang(hass as any);
  await loadLang();
  try {
    const { url, also } = await (await loadEditor()).addDemos(hass, "rooms");
    await (hass as any).callService?.("persistent_notification", "dismiss", { notification_id: NOTE }).catch(() => undefined);
    if (also) sessionStorage.setItem(ALSO_KEY, also.url);
    navigate(`/${url}/0?glass-studio=${url}`);
  } catch (e: any) {
    await (hass as any).callService?.("persistent_notification", "create", {
      notification_id: NOTE,
      title: tr("Glass Cards are installed"),
      message: `${tr("The dashboard could not be created:")} ${e?.message ?? e}`,
    });
  }
}
installFromUrl();
window.addEventListener("location-changed", () => setTimeout(installFromUrl, 0));
