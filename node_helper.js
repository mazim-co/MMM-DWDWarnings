const NodeHelper = require("node_helper");

const URL_DE = "https://www.dwd.de/DWD/warnungen/warnapp/json/warnings.json";
const URL_EN = "https://www.dwd.de/DWD/warnungen/warnapp/json/warnings_en.json";
const URL_WFS_MUNICIPALITY = "https://maps.dwd.de/geoserver/dwd/ows";
const WFS_PROPERTIES = [
	"WARNCELLID",
	"NAME",
	"AREADESC",
	"IDENTIFIER",
	"STATUS",
	"MSGTYPE",
	"EVENT",
	"SEVERITY",
	"EFFECTIVE",
	"ONSET",
	"EXPIRES",
	"HEADLINE",
	"DESCRIPTION",
	"INSTRUCTION"
].join(",");

const SEVERITY_TO_LEVEL = {
	Minor: 1,
	Moderate: 2,
	Severe: 3,
	Extreme: 4
};

// DWD warn cell IDs starting with 7 (boroughs/districts of cities, municipal unions)
// or 8 (municipalities) are only published in the WFS municipality layer, while
// district/lake/coast IDs (1, 2, 5, 9) are published in warnings.json.
function isMunicipalityCell(cellId) {
	return /^[78]/.test(cellId);
}

function parseTimestamp(value) {
	if (!value) return null;
	const ms = Date.parse(value);
	return Number.isNaN(ms) ? null : ms;
}

module.exports = NodeHelper.create({
	start() {
		this.timer = null;
		this.config = null;
	},

	socketNotificationReceived(notification, payload) {
		if (notification === "DWD_CONFIG") {
			this.config = payload;
			if (this.timer) clearInterval(this.timer);
			this.fetchWarnings();
			this.timer = setInterval(() => this.fetchWarnings(), this.config.updateInterval);
		}
	},

	async fetchDistrictWarnings(cell, language) {
		const res = await fetch(language === "en" ? URL_EN : URL_DE, {
			headers: { "User-Agent": "MMM-DWDWarnings" }
		});
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const raw = await res.text();

		// The file is JSONP: warnWetter.loadWarnings({...});
		const start = raw.indexOf("(");
		const end = raw.lastIndexOf(")");
		if (start === -1 || end === -1) throw new Error("Unexpected format");
		const data = JSON.parse(raw.slice(start + 1, end));

		return (data.warnings && data.warnings[cell]) || [];
	},

	async fetchMunicipalityWarnings(cell) {
		if (!/^\d+$/.test(cell)) throw new Error(`Invalid warnCellId: ${cell}`);

		const params = new URLSearchParams({
			service: "WFS",
			version: "2.0.0",
			request: "GetFeature",
			typeName: "dwd:Warnungen_Gemeinden",
			outputFormat: "application/json",
			propertyName: WFS_PROPERTIES,
			CQL_FILTER: `WARNCELLID=${cell}`
		});

		const res = await fetch(`${URL_WFS_MUNICIPALITY}?${params}`, {
			headers: { "User-Agent": "MMM-DWDWarnings" }
		});
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const data = await res.json();
		if (!Array.isArray(data.features)) throw new Error("Unexpected WFS format");

		const seen = new Set();
		const list = [];
		for (const feature of data.features) {
			const p = feature && feature.properties;
			if (!p) continue;
			if (p.STATUS && p.STATUS !== "Actual") continue;
			if (p.MSGTYPE === "Cancel") continue;
			if (p.IDENTIFIER) {
				if (seen.has(p.IDENTIFIER)) continue;
				seen.add(p.IDENTIFIER);
			}

			list.push({
				level: SEVERITY_TO_LEVEL[p.SEVERITY] || 0,
				headline: p.HEADLINE || "",
				event: p.EVENT || "",
				description: p.DESCRIPTION || "",
				instruction: p.INSTRUCTION || "",
				regionName: p.NAME || p.AREADESC || "",
				start: parseTimestamp(p.ONSET || p.EFFECTIVE),
				end: parseTimestamp(p.EXPIRES)
			});
		}
		return list;
	},

	async fetchWarnings() {
		const cfg = this.config;
		const cell = String((cfg && cfg.warnCellId) || "").trim();
		if (!cell) return;

		try {
			const list = isMunicipalityCell(cell)
				? await this.fetchMunicipalityWarnings(cell)
				: await this.fetchDistrictWarnings(cell, cfg.language);

			const result = list
				.filter((w) => (w.level || 0) >= cfg.minLevel)
				.sort((a, b) => b.level - a.level || (a.start || 0) - (b.start || 0));

			this.sendSocketNotification("DWD_WARNINGS", result);
		} catch (err) {
			console.error("[MMM-DWDWarnings]", err);
			this.sendSocketNotification("DWD_ERROR", err.message);
		}
	}
});