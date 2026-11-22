const NodeHelper = require("node_helper");

const URL_DE = "https://www.dwd.de/DWD/warnungen/warnapp/json/warnings.json";
const URL_EN = "https://www.dwd.de/DWD/warnungen/warnapp/json/warnings_en.json";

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

	async fetchWarnings() {
		const cfg = this.config;
		try {
			const res = await fetch(cfg.language === "en" ? URL_EN : URL_DE, {
				headers: { "User-Agent": "MMM-DWDWarnings" }
			});
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const raw = await res.text();

			// The file is JSONP: warnWetter.loadWarnings({...});
			const start = raw.indexOf("(");
			const end = raw.lastIndexOf(")");
			if (start === -1 || end === -1) throw new Error("Unexpected format");
			const data = JSON.parse(raw.slice(start + 1, end));

			const cell = String(cfg.warnCellId);
			const list = (data.warnings && data.warnings[cell]) || [];
			const result = list
				.filter((w) => (w.level || 0) >= cfg.minLevel)
				.sort((a, b) => b.level - a.level || a.start - b.start);

			this.sendSocketNotification("DWD_WARNINGS", result);
		} catch (err) {
			console.error("[MMM-DWDWarnings]", err);
			this.sendSocketNotification("DWD_ERROR", err.message);
		}
	}
});