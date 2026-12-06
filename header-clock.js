/**
 * ha-header-clock
 *
 * Puts the current time and date in the top-right corner of a Home Assistant
 * dashboard header. Enabled per dashboard by adding a `header_clock:` key to
 * the dashboard's raw configuration:
 *
 *   header_clock: {}
 *
 * Formatting follows the user's Home Assistant profile (language and 12/24h).
 */

const VERSION = "0.0.1";
const ELEMENT_ID = "ha-header-clock";

const STYLE = `
  #${ELEMENT_ID} {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    justify-content: center;
    padding: 0 12px;
    line-height: 1.15;
    color: var(--app-header-text-color, var(--primary-text-color));
    white-space: nowrap;
    user-select: none;
    font-variant-numeric: tabular-nums;
  }
  #${ELEMENT_ID} .time {
    font-size: 22px;
    font-weight: 500;
  }
  #${ELEMENT_ID} .date {
    font-size: 13px;
    opacity: 0.85;
  }
`;

/** Walk the frontend's shadow DOM to the active dashboard's <hui-root>. */
function findHuiRoot() {
  const ha = document.querySelector("home-assistant");
  const main = ha?.shadowRoot?.querySelector("home-assistant-main");
  const resolver = main?.shadowRoot?.querySelector("partial-panel-resolver");
  const panel = resolver?.querySelector("ha-panel-lovelace");
  return panel?.shadowRoot?.querySelector("hui-root") ?? null;
}

function getHass() {
  return document.querySelector("home-assistant")?.hass ?? null;
}

/** The `header_clock` section of the dashboard config, or null if absent. */
function getClockConfig(huiRoot) {
  const value = huiRoot?.lovelace?.config?.header_clock;
  if (value === undefined || value === null || value === false) return null;
  return typeof value === "object" ? value : {};
}

function hour12From(hass) {
  // hass.locale.time_format is "12", "24", "language" or "system".
  const fmt = hass?.locale?.time_format;
  if (fmt === "12") return true;
  if (fmt === "24") return false;
  return undefined; // let the locale decide
}

function formatters(hass) {
  const lang = hass?.locale?.language || hass?.language || navigator.language;
  const tz =
    hass?.locale?.time_zone === "server" ? hass?.config?.time_zone : undefined;
  return {
    time: new Intl.DateTimeFormat(lang, {
      hour: "numeric",
      minute: "2-digit",
      hour12: hour12From(hass),
      timeZone: tz,
    }),
    date: new Intl.DateTimeFormat(lang, {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: tz,
    }),
  };
}

function createClock() {
  const el = document.createElement("div");
  el.id = ELEMENT_ID;
  el.innerHTML = `<div class="time"></div><div class="date"></div>`;
  return el;
}

/** Where in the header the clock goes: before the action icons. */
function findMountPoint(root) {
  const actions = root.querySelector(".action-items");
  if (actions) return { parent: actions, before: actions.firstChild };
  const toolbar = root.querySelector(".toolbar");
  if (toolbar) return { parent: toolbar, before: null };
  return null;
}

function ensureStyle(root) {
  if (root.querySelector(`style[data-${ELEMENT_ID}]`)) return;
  const style = document.createElement("style");
  style.setAttribute(`data-${ELEMENT_ID}`, "");
  style.textContent = STYLE;
  root.appendChild(style);
}

let cachedFormatKey = null;
let cachedFormatters = null;

function tick() {
  const huiRoot = findHuiRoot();
  const root = huiRoot?.shadowRoot;
  if (!root) return;

  const existing = root.getElementById(ELEMENT_ID);
  const config = getClockConfig(huiRoot);

  // Not enabled on this dashboard, or the dashboard is being edited.
  if (!config || huiRoot.lovelace?.editMode) {
    existing?.remove();
    return;
  }

  let clock = existing;
  if (!clock || !clock.isConnected) {
    const mount = findMountPoint(root);
    if (!mount) return;
    ensureStyle(root);
    clock = createClock();
    mount.parent.insertBefore(clock, mount.before);
  }

  const hass = getHass();
  const formatKey = JSON.stringify([hass?.locale, hass?.config?.time_zone]);
  if (formatKey !== cachedFormatKey) {
    cachedFormatKey = formatKey;
    cachedFormatters = formatters(hass);
  }

  const now = new Date();
  const time = cachedFormatters.time.format(now);
  const date = cachedFormatters.date.format(now);
  const timeEl = clock.querySelector(".time");
  const dateEl = clock.querySelector(".date");
  if (timeEl.textContent !== time) timeEl.textContent = time;
  if (dateEl.textContent !== date) dateEl.textContent = date;
}

// A once-a-second check keeps the time current and re-attaches the clock
// after navigation or a header re-render. It does nothing when unchanged.
setInterval(tick, 1000);
window.addEventListener("location-changed", () => setTimeout(tick, 0));
tick();

console.info(`%c HEADER-CLOCK %c v${VERSION} `,
  "color:white;background:#03a9f4;font-weight:700",
  "color:#03a9f4;background:white;font-weight:700");
