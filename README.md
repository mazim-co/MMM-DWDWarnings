# MMM-DWDWarnings

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![MagicMirror²](https://img.shields.io/badge/MagicMirror²-module-black.svg)](https://magicmirror.builders/)

A [MagicMirror²](https://magicmirror.builders/) module that shows official weather warnings from the German weather service (**Deutscher Wetterdienst, DWD**) for your region.

![Preview](docs/preview.gif)

## Features

- One warning at a time, rotating vertically: the next warning slides in from the top
- The description runs as a ticker (right to left by default)
- Severity shown by color, icon and 1 to 4 signal bars; extreme warnings (level 4) pulse
- A calm "no warnings" card of the same size, or hide the module completely
- German and English
- No API key needed

## Installation

```bash
cd ~/MagicMirror/modules
git clone https://github.com/mazim-co/MMM-DWDWarnings.git
```

Requires Node.js 18 or newer (uses the built-in `fetch`). No `npm install` needed.

## Configuration

Add to `config/config.js`:

```js
{
	module: "MMM-DWDWarnings",
	position: "top_left",
	config: {
		warnCellId: "YOUR_WARN_CELL_ID",
		language: "de"
	}
}
```

Only `warnCellId` is required.

### Options

| Option | Default | Description |
|---|---|---|
| `warnCellId` | `""` | **Required.** DWD warn cell ID of your region (see below). |
| `language` | `"de"` | `"de"` or `"en"`. |
| `updateInterval` | `600000` | Fetch interval in ms (10 minutes). |
| `minLevel` | `1` | Minimum severity: 1 = Wetterwarnung, 2 = Markante, 3 = Unwetter, 4 = Extreme. |
| `maxWarnings` | `5` | Maximum number of warnings in the rotation. |
| `width` | `380` | Module width in px (also the ticker width). |
| `showTime` | `true` | Show start and end time. |
| `showCounter` | `true` | Show "1/3" when several warnings are active. |
| `showLevelBars` | `true` | Show 1 to 4 signal bars for the severity level. |
| `pulseExtreme` | `true` | Level 4 (extreme) icon and bar pulse slowly. |
| `showDescription` | `true` | Show the warning description. |
| `showInstruction` | `false` | Append the safety instructions to the description. |
| `scrollDescription` | `true` | Run the description as a ticker. `false` shows it as static text. |
| `scrollDirection` | `"rtl"` | `"rtl"` (right to left) or `"ltr"`. |
| `scrollSpeed` | `50` | Ticker speed in pixels per second. |
| `rotateInterval` | `8000` | Time per warning in ms when no ticker is shown. |
| `rotateDirection` | `"down"` | `"down"`: new warning enters from the top. `"up"`: reverse. |
| `showWhenNoWarnings` | `true` | `false` hides the module when there are no warnings. |
| `demo` | `false` | Show fake warnings of all four levels, for screenshots and testing. |

With several warnings and the ticker enabled, the next warning is shown once the description has scrolled through once.

## Severity levels

| Level | DWD name | Color |
|---|---|---|
| 1 | Wetterwarnung | yellow |
| 2 | Markante Wetterwarnung | orange |
| 3 | Unwetterwarnung | red |
| 4 | Extreme Unwetterwarnung | vivid red, pulsing |

## Finding your warn cell ID

The DWD identifies regions by "Warnzellen-IDs". Look up your district or municipality in the DWD list:
<https://www.dwd.de/DE/leistungen/opendata/help/warnungen/cap_warncellids_csv.html>

To check that an ID works, open
<https://www.dwd.de/DWD/warnungen/warnapp/json/warnings.json>
while a warning is active in your area and search for the ID. It should appear as a key of the `warnings` object. The ID only appears there while a warning is active.

## Trying it without a real warning

Set `demo: true` in the config. The module then shows four fake warnings, one per level, and does not contact the DWD.

## Data source and disclaimer

Data: [Deutscher Wetterdienst](https://www.dwd.de), licensed under CC BY 4.0. This module reads the DWD's public `warnings.json`, which is not a documented, guaranteed API and may change. This project is not affiliated with or endorsed by the DWD.

**For safety-critical decisions always consult <https://www.dwd.de/warnungen> or the official WarnWetter app.**

## License

MIT, see [LICENSE](LICENSE).
