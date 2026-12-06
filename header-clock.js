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
 * The date can be customised with a token pattern, e.g.
 *
 *   header_clock:
 *     date_format: "dddd Do MMMM"
 *     show_date: true        # false shows the time only
 *     time_font_size: 22     # px, or any CSS size such as "1.5rem"
 *     date_font_size: 13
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

const DATE_TOKENS = /\[([^\]]*)\]|dddd|ddd|Do|DD|D|MMMM|MMM|MM|M|YYYY|YY/g;

function ordinal(n) {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  return n + ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
}

/**
 * Build a date formatter from a token pattern such as "dddd D MMMM".
 * Names come from the given language; text in [brackets] is kept as-is.
 */
function patternFormatter(pattern, lang, tz) {
  const fmt = (options) =>
    new Intl.DateTimeFormat(lang, { ...options, timeZone: tz });
  const partOf = (formatter, type, date) =>
    formatter.formatToParts(date).find((p) => p.type === type)?.value ?? "";

  const weekdayLong = fmt({ weekday: "long" });
  const weekdayShort = fmt({ weekday: "short" });
  const monthLong = fmt({ month: "long" });
  const monthShort = fmt({ month: "short" });
  const numeric = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    timeZone: tz,
  });

  return {
    format(date) {
      const day = Number(partOf(numeric, "day", date));
      const month = Number(partOf(numeric, "month", date));
      const year = partOf(numeric, "year", date);
      return pattern.replace(DATE_TOKENS, (token, literal) => {
        if (literal !== undefined) return literal;
        switch (token) {
          case "dddd": return weekdayLong.format(date);
          case "ddd": return weekdayShort.format(date);
          case "Do": return ordinal(day);
          case "DD": return String(day).padStart(2, "0");
          case "D": return String(day);
          case "MMMM": return partOf(monthLong, "month", date);
          case "MMM": return partOf(monthShort, "month", date);
          case "MM": return String(month).padStart(2, "0");
          case "M": return String(month);
          case "YYYY": return year;
          case "YY": return year.slice(-2);
          default: return token;
        }
      });
    },
  };
}

function formatters(hass, config) {
  const lang = hass?.locale?.language || hass?.language || navigator.language;
  const tz =
    hass?.locale?.time_zone === "server" ? hass?.config?.time_zone : undefined;
  const datePattern =
    typeof config.date_format === "string" ? config.date_format.trim() : "";
  return {
    time: new Intl.DateTimeFormat(lang, {
      hour: "numeric",
      minute: "2-digit",
      hour12: hour12From(hass),
      timeZone: tz,
    }),
    date: datePattern
      ? patternFormatter(datePattern, lang, tz)
      : new Intl.DateTimeFormat(lang, {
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

/** A font size option as CSS: numbers are pixels, strings are used as-is. */
function cssSize(value) {
  if (typeof value === "number" && value > 0) return `${value}px`;
  if (typeof value === "string") return value.trim();
  return "";
}

/** Apply the size and visibility options, touching the DOM only on change. */
function applyAppearance(clock, timeEl, dateEl, config) {
  const timeSize = cssSize(config.time_font_size);
  const dateSize = cssSize(config.date_font_size);
  const showDate = config.show_date !== false;
  const key = JSON.stringify([timeSize, dateSize, showDate]);
  if (clock.dataset.appearance === key) return;
  clock.dataset.appearance = key;
  timeEl.style.fontSize = timeSize;
  dateEl.style.fontSize = dateSize;
  dateEl.hidden = !showDate;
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
  const formatKey = JSON.stringify([
    hass?.locale,
    hass?.config?.time_zone,
    config.date_format,
  ]);
  if (formatKey !== cachedFormatKey) {
    cachedFormatKey = formatKey;
    cachedFormatters = formatters(hass, config);
  }

  const timeEl = clock.querySelector(".time");
  const dateEl = clock.querySelector(".date");
  applyAppearance(clock, timeEl, dateEl, config);

  const now = new Date();
  const time = cachedFormatters.time.format(now);
  if (timeEl.textContent !== time) timeEl.textContent = time;
  if (!dateEl.hidden) {
    const date = cachedFormatters.date.format(now);
    if (dateEl.textContent !== date) dateEl.textContent = date;
  }
}

// A once-a-second check keeps the time current and re-attaches the clock
// after navigation or a header re-render. It does nothing when unchanged.
setInterval(tick, 1000);
window.addEventListener("location-changed", () => setTimeout(tick, 0));
tick();

console.info(`%c HEADER-CLOCK %c v${VERSION} `,
  "color:white;background:#03a9f4;font-weight:700",
  "color:#03a9f4;background:white;font-weight:700");
