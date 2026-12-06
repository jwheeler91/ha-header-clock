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

## Updating

When you replace `header-clock.js`, change the resource URL (for example `/local/header-clock.js?v=2`) or clear your browser cache. Otherwise the old version may stay cached.

## License

[MIT](LICENSE) © 2026 James Jennett-Wheeler
