MMM-DWDWarnings

A MagicMirror² module that shows official weather warnings from the German weather service (Deutscher Wetterdienst, DWD) for your region.

One warning at a time, rotating vertically (the next one slides in from the top)
Description runs as a ticker (right to left by default)
Color bar by severity (yellow, orange, red, dark red)
Shows "Keine Wetterwarnungen" when everything is calm, or hides itself completely
German and English
No API key needed
Installation
bash
cd ~/MagicMirror/modules
git clone https://github.com/YOUR_USERNAME/MMM-DWDWarnings.git

Requires Node.js 18 or newer (uses the built-in fetch). No npm install needed.

Configuration

Add to config/config.js:

js
{
	module: "MMM-DWDWarnings",
	position: "top_left",
	config: {
		warnCellId: "YOUR_WARN_CELL_ID",
		language: "de"
	}
}
Options
Option	Default	Description
warnCellId	""	Required. DWD warn cell ID of your region (see below).
language	"de"	"de" or "en".
updateInterval	600000	Fetch interval in ms (10 minutes).
minLevel	1	Minimum severity: 1 = Wetterwarnung, 2 = Markante, 3 = Unwetter, 4 = Extreme.
maxWarnings	5	Maximum number of warnings in the rotation.
showTime	true	Show start and end time.
showCounter	true	Show "1/3" when several warnings are active.
showLevelBars	true	Show 1 to 4 signal bars for the severity level.
pulseExtreme	true	Level 4 (extreme) icon and bar pulse slowly.
showDescription	true	Show the warning description.
showInstruction	false	Append the safety instructions to the description.
scrollDescription	true	Run the description as a ticker. false shows it as static text.
scrollDirection	"rtl"	"rtl" (right to left) or "ltr".
scrollSpeed	50	Ticker speed in pixels per second.
width	380	Module width in px (also the ticker width).
rotateInterval	8000	Time per warning in ms when no ticker is shown.
rotateDirection	"down"	"down": new warning enters from the top. "up": reverse.
showWhenNoWarnings	true	false hides the module when there are no warnings.

With several warnings and the ticker enabled, the module shows the next warning once the description has scrolled through once.

Finding your warn cell ID

The DWD identifies regions by "Warnzellen-IDs". Look up your district or municipality in the DWD list: https://www.dwd.de/DE/leistungen/opendata/help/warnungen/cap_warncellids_csv.html

To check that an ID works with this module, open https://www.dwd.de/DWD/warnungen/warnapp/json/warnings.json while a warning is active in your area and search for the ID. It should appear as a key of the warnings object.

Data source and disclaimer

Data: Deutscher Wetterdienst, licensed under CC BY 4.0. This module reads the DWD's public warnings.json, which is not a documented, guaranteed API and may change. This project is not affiliated with or endorsed by the DWD.

For safety-critical decisions always consult https://www.dwd.de/warnungen or the official WarnWetter app.

License

MIT, see LICENSE.