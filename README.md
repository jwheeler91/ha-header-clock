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

### HACS

Add this repository as a custom repository of type **Dashboard**, then install **Header Clock**.

## Enable on a dashboard

Open the dashboard, then **Edit → ⋮ → Raw configuration editor**, and add this top-level key:

```yaml
header_clock: {}
views:
  - ...
```

To turn it off, remove the key or set `header_clock: false`.

## Options

| Option        | Default                    | Description                         |
| ------------- | -------------------------- | ----------------------------------- |
| `date_format` | your language's short date | Token pattern for the date line.    |

```yaml
header_clock:
  date_format: "dddd Do MMMM"   # Sunday 6th December
```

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
