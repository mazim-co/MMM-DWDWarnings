/* MagicMirror² Module: MMM-DWDWarnings
 * Shows official DWD (Deutscher Wetterdienst) weather warnings.
 * One warning at a time, rotating vertically; description runs as a ticker.
 * Data: Deutscher Wetterdienst, https://www.dwd.de (CC BY 4.0)
 */
Module.register("MMM-DWDWarnings", {
	defaults: {
		warnCellId: "", // REQUIRED: DWD warn cell ID, e.g. "112000000"
		updateInterval: 10 * 60 * 1000, // fetch every 10 minutes
		maxWarnings: 5, // max number of warnings in the rotation
		minLevel: 1, // 1 = Wetterwarnung ... 4 = extremes Unwetter
		showTime: true,
		showCounter: true, // "1/3" in the meta line when several warnings
		showLevelBars: true, // 1-4 signal bars showing the severity level
		pulseExtreme: true, // level 4 (extreme) icon and bar pulse slowly
		showDescription: true,
		showInstruction: false,
		scrollDescription: true, // description runs as a ticker
		scrollDirection: "rtl", // "rtl" = right to left, "ltr" = left to right
		scrollSpeed: 50, // pixels per second
		width: 380, // module width in px (also ticker width)
		rotateInterval: 8000, // ms per warning when no ticker is shown
		rotateDirection: "down", // "down": new warning enters from top, old leaves at bottom; "up": reverse
		showWhenNoWarnings: true,
		language: "de",
		animationSpeed: 1000
	},

	levelNames: {
		de: { 1: "Wetterwarnung", 2: "Markante Wetterwarnung", 3: "Unwetterwarnung", 4: "Extreme Unwetterwarnung" },
		en: { 1: "Weather warning", 2: "Significant weather warning", 3: "Severe weather warning", 4: "Extreme weather warning" }
	},

	getStyles() {
		return ["MMM-DWDWarnings.css"];
	},

	start() {
		this.warnings = null;
		this.error = null;
		this.index = 0;
		this.rotateTimer = null;
		this.stage = null;
		this.sendSocketNotification("DWD_CONFIG", this.config);
	},

	stop() {
		clearTimeout(this.rotateTimer);
	},

	socketNotificationReceived(notification, payload) {
		if (notification === "DWD_WARNINGS") {
			this.warnings = payload.slice(0, this.config.maxWarnings);
			this.updated = Date.now();
			this.error = null;
			this.updateDom(this.config.animationSpeed);
		} else if (notification === "DWD_ERROR") {
			this.error = payload;
			this.updateDom(this.config.animationSpeed);
		}
	},

	formatTime(ms) {
		return new Date(ms).toLocaleString(this.config.language === "de" ? "de-DE" : "en-GB", {
			weekday: "short",
			hour: "2-digit",
			minute: "2-digit",
			day: "2-digit",
			month: "2-digit"
		});
	},

	// Builds the DOM for one warning. Returns { el, duration } (duration in ms until rotation).
	buildItem(w, position, total) {
		const cfg = this.config;
		const item = document.createElement("div");
		item.className = `dwd-item dwd-level-${w.level}`;

		const head = document.createElement("div");
		head.className = "dwd-head bright";
		head.appendChild(this.makeIcon("warn"));
		head.appendChild(document.createTextNode(w.headline || w.event));
		item.appendChild(head);

		const meta = document.createElement("div");
		meta.className = "dwd-meta dim xsmall";
		const levelName = (this.levelNames[cfg.language] || this.levelNames.de)[w.level] || "";
		let text = levelName;
		if (cfg.showTime && w.start) {
			text += ` · ${this.formatTime(w.start)}` + (w.end ? ` – ${this.formatTime(w.end)}` : "");
		}
		if (cfg.showCounter && total > 1) text += ` · ${position + 1}/${total}`;
		if (cfg.showLevelBars && w.level >= 1 && w.level <= 4) {
			const bars = document.createElement("span");
			bars.className = `dwd-bars dwd-n${w.level}`;
			for (let b = 0; b < 4; b++) bars.appendChild(document.createElement("i"));
			meta.appendChild(bars);
		}
		const metaText = document.createElement("span");
		metaText.textContent = text;
		meta.appendChild(metaText);
		item.appendChild(meta);

		if (cfg.pulseExtreme && w.level === 4) item.classList.add("dwd-pulse");

		let duration = cfg.rotateInterval;
		let body = "";
		if (cfg.showDescription && w.description) body = w.description;
		if (cfg.showInstruction && w.instruction) body += (body ? "  +++  " : "") + w.instruction;

		if (body) {
			if (cfg.scrollDescription) {
				const ticker = document.createElement("div");
				ticker.className = `dwd-ticker dwd-${cfg.scrollDirection}`;
				ticker.style.width = `${cfg.width}px`;
				ticker.style.setProperty("--dwd-w", `${cfg.width}px`);
				const span = document.createElement("span");
				span.textContent = body;
				// rough text width estimate (~7.5px per character) -> constant scroll speed
				const seconds = Math.max(8, (body.length * 7.5 + cfg.width) / cfg.scrollSpeed);
				span.style.animationDuration = `${Math.round(seconds)}s`;
				// several warnings: one pass, then rotate. single warning: loop forever.
				span.style.animationIterationCount = total > 1 ? "1" : "infinite";
				ticker.appendChild(span);
				item.appendChild(ticker);
				duration = Math.round(seconds) * 1000 + 300;
			} else {
				const d = document.createElement("div");
				d.className = "dwd-desc xsmall";
				d.textContent = body;
				item.appendChild(d);
			}
		}
		return { el: item, duration };
	},

	// Inline SVG icons: look the same on every system (no font glyphs).
	makeIcon(type) {
		const ns = "http://www.w3.org/2000/svg";
		const svg = document.createElementNS(ns, "svg");
		svg.setAttribute("viewBox", "0 0 24 24");
		svg.setAttribute("class", `dwd-icon dwd-icon-${type}`);
		const add = (tag, attrs) => {
			const el = document.createElementNS(ns, tag);
			Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
			svg.appendChild(el);
		};
		if (type === "warn") {
			// rounded triangle in the level color (currentColor) with a dark exclamation mark
			add("path", {
				d: "M12 3.2 L22 20.5 H2 Z",
				fill: "currentColor",
				stroke: "currentColor",
				"stroke-width": "2",
				"stroke-linejoin": "round"
			});
			add("line", { x1: "12", y1: "9.5", x2: "12", y2: "14.5", stroke: "#000", "stroke-width": "2.2", "stroke-linecap": "round" });
			add("circle", { cx: "12", cy: "17.6", r: "1.2", fill: "#000" });
		} else {
			add("path", {
				d: "M5.5 12.5 L10 17 L18.5 8",
				fill: "none",
				stroke: "#fff",
				"stroke-width": "3",
				"stroke-linecap": "round",
				"stroke-linejoin": "round"
			});
		}
		return svg;
	},

	// "All clear" card: same structure and height as a warning card.
	buildCalmItem() {
		const de = this.config.language === "de";
		const item = document.createElement("div");
		item.className = "dwd-item dwd-calm";

		const head = document.createElement("div");
		head.className = "dwd-head bright";
		const badge = document.createElement("span");
		badge.className = "dwd-badge";
		badge.appendChild(this.makeIcon("check"));
		head.appendChild(badge);
		head.appendChild(document.createTextNode(de ? "Keine Wetterwarnungen" : "No weather warnings"));
		item.appendChild(head);

		const meta = document.createElement("div");
		meta.className = "dwd-meta dim xsmall";
		const time = new Date(this.updated || Date.now()).toLocaleTimeString(de ? "de-DE" : "en-GB", {
			hour: "2-digit",
			minute: "2-digit"
		});
		meta.textContent = de ? `Alles ruhig · Stand ${time}` : `All clear · updated ${time}`;
		item.appendChild(meta);

		const foot = document.createElement("div");
		foot.className = "dwd-calm-foot xsmall dim";
		foot.textContent = de ? "Quelle: Deutscher Wetterdienst" : "Source: German Weather Service (DWD)";
		item.appendChild(foot);
		return item;
	},

	showItem(animate) {
		const list = this.warnings;
		if (!this.stage || !list || list.length === 0) return;
		this.index = this.index % list.length;

		const { el, duration } = this.buildItem(list[this.index], this.index, list.length);
		const old = this.stage.querySelector(".dwd-item:not(.dwd-leaving)");
		const dir = this.config.rotateDirection === "up" ? "up" : "down";

		if (old && animate) {
			old.classList.add("dwd-leaving", `dwd-out-${dir}`);
			el.classList.add(`dwd-in-${dir}`);
			this.stage.appendChild(el);
			setTimeout(() => old.remove(), 700);
		} else {
			this.stage.innerHTML = "";
			this.stage.appendChild(el);
		}

		clearTimeout(this.rotateTimer);
		if (list.length > 1) {
			this.rotateTimer = setTimeout(() => {
				this.index = (this.index + 1) % list.length;
				this.showItem(true);
			}, duration);
		}
	},

	getDom() {
		const wrapper = document.createElement("div");
		wrapper.className = "dwd-warnings small";
		wrapper.style.width = `${this.config.width}px`;
		const de = this.config.language === "de";
		clearTimeout(this.rotateTimer);
		this.stage = null;

		if (!this.config.warnCellId) {
			wrapper.textContent = "MMM-DWDWarnings: warnCellId fehlt / missing";
			return wrapper;
		}
		if (this.error) {
			wrapper.className += " dim";
			wrapper.textContent = (de ? "DWD-Warnungen nicht verfügbar: " : "DWD warnings unavailable: ") + this.error;
			return wrapper;
		}
		if (this.warnings === null) {
			wrapper.className += " dim";
			wrapper.textContent = de ? "Lade Warnungen …" : "Loading warnings …";
			return wrapper;
		}
		if (this.warnings.length === 0) {
			if (!this.config.showWhenNoWarnings) {
				wrapper.style.display = "none";
				return wrapper;
			}
			wrapper.appendChild(this.buildCalmItem());
			return wrapper;
		}

		this.stage = document.createElement("div");
		this.stage.className = "dwd-stage";
		wrapper.appendChild(this.stage);
		this.showItem(false);
		return wrapper;
	}
});
