# Header Clock

Puts the time and date in the top-right corner of a Home Assistant dashboard header.
It is meant for wall displays, so it has almost nothing to configure.

- Turned on per dashboard. Other dashboards are unaffected.
- Uses your Home Assistant profile's language, 12/24-hour setting and time zone.
- Uses the header's text colour, so it matches your theme.
- Hidden while the dashboard is in edit mode.

## Install

### Manual

1. Copy `header-clock.js` to `/config/www/header-clock.js`.
2. Go to **Settings → Dashboards → ⋮ → Resources → Add resource**:
   - URL: `/local/header-clock.js`
   - Type: JavaScript module
3. Refresh the browser.

### Marketplace (HACS)

[![Open your Home Assistant instance and open this repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=jwheeler91&repository=ha-header-clock&category=plugin)

Click the button above, then install **Header Clock**. The button opens the Marketplace on Home Assistant 2026.11 and later, and HACS on older versions.

You can also add this repository by hand as a custom repository of type **Dashboard**.

## Enable on a dashboard

Open the dashboard, then **Edit → ⋮ → Raw configuration editor**, and add this top-level key:

```yaml
header_clock: {}
views:
  - ...
```

To turn it off, remove the key or set `header_clock: false`.

## Options

| Option           | Default                    | Description                                   |
| ---------------- | -------------------------- | --------------------------------------------- |
| `date_format`    | your language's short date | Token pattern for the date line.              |
| `show_date`      | `true`                     | Set to `false` to show only the time.         |
| `time_font_size` | `22px`                     | Size of the time. A number means pixels.      |
| `date_font_size` | `13px`                     | Size of the date. A number means pixels.      |
| `weather_entity` | none                       | A `weather.*` entity. Shows an icon for its current condition to the right of the clock. |
| `weather_icon_size` | `42px`                  | Size of the weather icon. A number means pixels. |
| `weather_tap_action` | none                   | What happens when you tap the weather icon. See below. |

Font sizes can be a number (`24`) or any CSS size (`"1.5rem"`, `"24px"`).

```yaml
header_clock:
  date_format: "dddd Do MMMM"   # Sunday 6th December
  time_font_size: 26
  date_font_size: 14
  weather_entity: weather.home
```

The weather icon follows the entity's current condition (sunny, rainy and so on) and updates when the entity does. Hover over it to see the condition as text. If the entity is missing or unavailable, the icon is hidden.

### Weather tap action

`weather_tap_action` uses the same format as a card's `tap_action`. Without it, tapping the icon does nothing.

```yaml
header_clock:
  weather_entity: weather.home
  weather_tap_action:
    action: perform-action
    perform_action: script.turn_on
    target:
      entity_id: script.weather_report
    data: {}
```

| `action`         | Other keys                                   | What it does                                        |
| ---------------- | -------------------------------------------- | --------------------------------------------------- |
| `perform-action` | `perform_action`, optional `target`, `data`  | Runs a Home Assistant action, e.g. `light.toggle`.  |
| `more-info`      | optional `entity` (defaults to the weather entity) | Opens the entity's more-info dialog.          |
| `navigate`       | `navigation_path`                            | Goes to another dashboard or view, e.g. `/lovelace/weather`. |
| `url`            | `url_path`                                   | Opens a web page in a new tab.                      |
| `none`           |                                              | Does nothing.                                       |

The older `call-service` / `service` / `service_data` names also work.

The header is 56px tall, so a large time with the date underneath may not fit. If you hide the date, there is room for a bigger time.

### Date format tokens

| Token  | Example   | Meaning                          |
| ------ | --------- | -------------------------------- |
| `dddd` | Sunday    | Weekday name                     |
| `ddd`  | Sun       | Short weekday name               |
| `D`    | 6         | Day of the month                 |
| `DD`   | 06        | Day of the month, two digits     |
| `Do`   | 6th       | Day with ordinal (English only)  |
| `MMMM` | December  | Month name                       |
| `MMM`  | Dec       | Short month name                 |
| `M`    | 12        | Month number                     |
| `MM`   | 12        | Month number, two digits         |
| `YYYY` | 2026      | Year                             |
| `YY`   | 26        | Two-digit year                   |

Weekday and month names follow your Home Assistant language. Any other characters are shown as they are. To show a letter that is also a token, put it in square brackets, for example `[Day] D`.

More examples:

| Pattern          | Result               |
| ---------------- | -------------------- |
| `ddd D MMM`      | Sun 6 Dec            |
| `dddd D MMMM`    | Sunday 6 December    |
| `DD/MM/YYYY`     | 06/12/2026           |
| `ddd, MMM Do`    | Sun, Dec 6th         |

## Updating

When you replace `header-clock.js`, change the resource URL (for example `/local/header-clock.js?v=2`) or clear your browser cache. Otherwise the old version may stay cached.

## License

[MIT](LICENSE) © 2026 James Jennett-Wheeler
