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
 *     weather_entity: weather.home   # icon to the right of the clock
 *     weather_icon_size: 42
 *     weather_tap_action:            # optional, standard dashboard action
 *       action: perform-action
 *       perform_action: script.turn_on
 *       target:
 *         entity_id: script.weather_report
 */

const VERSION = "1.0.0";
const ELEMENT_ID = "ha-header-clock";

const STYLE = `
  #${ELEMENT_ID} {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 12px;
    line-height: 1.15;
    color: var(--app-header-text-color, var(--primary-text-color));
    white-space: nowrap;
    user-select: none;
    font-variant-numeric: tabular-nums;
  }
  #${ELEMENT_ID} .text {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    justify-content: center;
  }
  #${ELEMENT_ID} .weather {
    --mdc-icon-size: 42px;
    display: flex;
  }
  #${ELEMENT_ID} .weather.clickable {
    cursor: pointer;
  }
  #${ELEMENT_ID} [hidden] {
    display: none;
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
  el.innerHTML = `
    <div class="text"><div class="time"></div><div class="date"></div></div>
    <ha-icon class="weather" hidden></ha-icon>`;
  el.querySelector(".weather").addEventListener("click", (ev) => {
    ev.stopPropagation();
    handleTapAction(el, getHass(), currentConfig);
  });
  return el;
}

/** The configured weather_tap_action, or null when there is nothing to do. */
function getTapAction(config) {
  const action = config?.weather_tap_action;
  if (!action || typeof action !== "object") return null;
  if (!action.action || action.action === "none") return null;
  return action;
}

function fireEvent(node, type, detail) {
  node.dispatchEvent(
    new CustomEvent(type, { detail, bubbles: true, composed: true })
  );
}

/**
 * Run the weather icon's tap action. Supports the standard dashboard action
 * types: perform-action (or the older call-service), more-info, navigate, url.
 */
function handleTapAction(node, hass, config) {
  const action = getTapAction(config);
  if (!action || !hass) return;

  switch (action.action) {
    case "perform-action":
    case "call-service": {
      const service = action.perform_action || action.service;
      if (typeof service !== "string" || !service.includes(".")) return;
      const [domain, name] = service.split(".", 2);
      hass.callService(
        domain,
        name,
        action.data ?? action.service_data,
        action.target
      );
      break;
    }
    case "more-info": {
      const entityId = action.entity || config.weather_entity;
      if (entityId) fireEvent(node, "hass-more-info", { entityId });
      break;
    }
    case "navigate":
      if (action.navigation_path) {
        history.pushState(null, "", action.navigation_path);
        fireEvent(window, "location-changed", { replace: false });
      }
      break;
    case "url":
      if (action.url_path) window.open(action.url_path);
      break;
  }
}

/** Icons for the standard weather conditions, as Home Assistant uses them. */
const WEATHER_ICONS = {
  "clear-night": "mdi:weather-night",
  cloudy: "mdi:weather-cloudy",
  exceptional: "mdi:alert-circle-outline",
  fog: "mdi:weather-fog",
  hail: "mdi:weather-hail",
  lightning: "mdi:weather-lightning",
  "lightning-rainy": "mdi:weather-lightning-rainy",
  partlycloudy: "mdi:weather-partly-cloudy",
  pouring: "mdi:weather-pouring",
  rainy: "mdi:weather-rainy",
  snowy: "mdi:weather-snowy",
  "snowy-rainy": "mdi:weather-snowy-rainy",
  sunny: "mdi:weather-sunny",
  windy: "mdi:weather-windy",
  "windy-variant": "mdi:weather-windy-variant",
};

/** Show the icon for the weather entity's current condition, if any. */
function updateWeather(weatherEl, hass, config) {
  const entityId =
    typeof config.weather_entity === "string" ? config.weather_entity : "";
  const stateObj = entityId ? hass?.states?.[entityId] : undefined;
  const icon = stateObj ? WEATHER_ICONS[stateObj.state] : undefined;

  if (!icon) {
    weatherEl.hidden = true;
    return;
  }
  if (weatherEl.icon !== icon) weatherEl.icon = icon;
  const label = hass.formatEntityState?.(stateObj) ?? stateObj.state;
  if (weatherEl.title !== label) weatherEl.title = label;
  weatherEl.classList.toggle("clickable", getTapAction(config) !== null);
  weatherEl.hidden = false;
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
function applyAppearance(clock, timeEl, dateEl, weatherEl, config) {
  const timeSize = cssSize(config.time_font_size);
  const dateSize = cssSize(config.date_font_size);
  const iconSize = cssSize(config.weather_icon_size);
  const showDate = config.show_date !== false;
  const key = JSON.stringify([timeSize, dateSize, iconSize, showDate]);
  if (clock.dataset.appearance === key) return;
  clock.dataset.appearance = key;
  timeEl.style.fontSize = timeSize;
  dateEl.style.fontSize = dateSize;
  weatherEl.style.setProperty("--mdc-icon-size", iconSize);
  dateEl.hidden = !showDate;
}

let cachedFormatKey = null;
let cachedFormatters = null;
let currentConfig = null;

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
  currentConfig = config;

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
  const weatherEl = clock.querySelector(".weather");
  applyAppearance(clock, timeEl, dateEl, weatherEl, config);
  updateWeather(weatherEl, hass, config);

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
