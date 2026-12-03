/**
 * A service call that gets through with Home Assistant's connection closed.
 *
 * The frontend closes its websocket after the page has been hidden for 5 minutes (the profile's
 * "close the connection when hidden") and opens it again only when the page shows. A media key pressed
 * meanwhile (the window minimised, Home Assistant in a tab behind) would fail ("Connection lost") or do
 * nothing. Then the call goes over the REST API with the frontend's own token – the page stays as it is.
 */
import type { HassEntity, HomeAssistant } from "./types";

interface Auth {
  accessToken: string;
  expired?: boolean;
  refreshAccessToken?: () => Promise<void>;
  data?: { hassUrl?: string };
}
type Hass = HomeAssistant & { auth?: Auth; connected?: boolean; connection?: { connected?: boolean } };

/** The websocket is open (a call through it gets there). */
export function online(hass: HomeAssistant | undefined): boolean {
  const h = hass as Hass | undefined;
  return !!h && h.connected !== false && h.connection?.connected !== false;
}

async function rest(hass: HomeAssistant, path: string, body?: unknown): Promise<Response> {
  const a = (hass as Hass).auth;
  if (!a) throw new Error("no auth");
  if (a.expired && a.refreshAccessToken) await a.refreshAccessToken();
  const base = a.data?.hassUrl ?? location.origin;
  const r = await fetch(`${base}/api/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${a.accessToken}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r;
}

/** As hass.callService – over REST while the websocket is closed. */
export function callService(hass: HomeAssistant | undefined, domain: string, service: string, data: Record<string, unknown> = {}): Promise<unknown> | undefined {
  if (!hass) return undefined;
  if (online(hass)) return hass.callService(domain, service, data);
  return rest(hass, `services/${domain}/${service}`, data).catch((e) => console.warn("glass-cards: service call failed", e));
}

/** An entity's state now from the server (the page's may be minutes old while the websocket is closed). */
export async function freshState(hass: HomeAssistant | undefined, id: string): Promise<HassEntity | undefined> {
  if (!hass) return undefined;
  if (online(hass)) return hass.states[id];
  try {
    return (await (await rest(hass, `states/${id}`)).json()) as HassEntity;
  } catch {
    return hass.states[id];
  }
}
