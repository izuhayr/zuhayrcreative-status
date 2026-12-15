(function() {
	//#region cloud/watch-worker/src/status.ts
	const D = new Intl.DateTimeFormat("en-GB", {
		timeZone: "UTC",
		day: "numeric",
		month: "long",
		year: "numeric"
	});
	const DM = new Intl.DateTimeFormat("en-GB", {
		timeZone: "UTC",
		day: "numeric",
		month: "long"
	});
	const HM = new Intl.DateTimeFormat("en-GB", {
		timeZone: "UTC",
		hour: "2-digit",
		minute: "2-digit",
		hour12: false
	});
	const d = (t) => new Date(t);
	/** the two state lines, as HTML */
	function stateLines(v, now) {
		if (v.down) return `<p class="st down" role="status"><i></i>The Portal can't be reached right now.</p><p>Try again in a moment. It has been unreachable since ${DM.format(d(v.since))} at ${HM.format(d(v.since))} UTC; this page says when it is back.</p>`;
		if (v.upAt && v.since && now - v.upAt < 864e5) return `<p class="st"><i></i>The Portal is running.</p><p>${DM.format(d(v.since)) === DM.format(d(v.upAt)) ? `It could not be reached on ${DM.format(d(v.since))} from ${HM.format(d(v.since))} to ${HM.format(d(v.upAt))} UTC.` : `It could not be reached from ${DM.format(d(v.since))} at ${HM.format(d(v.since))} to ${DM.format(d(v.upAt))} at ${HM.format(d(v.upAt))} UTC.`}</p>`;
		return `<p class="st"><i></i>The Portal is running.</p><p>No interruption is known at present.</p>`;
	}
	const metaLine = (v) => v.checkedAt ? `Last checked ${D.format(d(v.checkedAt))} at ${HM.format(d(v.checkedAt))} UTC. Checked every five minutes.` : `Checked every five minutes.`;
	//#endregion
	//#region cloud/status-page/client.ts
	const PRIMARY = "https://zashfire-watch.zashfire-portal-worker.workers.dev/status.json";
	const STALE = 18e5;
	async function read(url) {
		try {
			const r = await fetch(url, {
				cache: "no-store",
				signal: AbortSignal.timeout(6e3)
			});
			if (!r.ok) return null;
			const j = await r.json();
			if (typeof j?.checkedAt !== "number") return null;
			return {
				down: j.status === "down",
				since: typeof j.since === "number" ? j.since : 0,
				upAt: typeof j.upAt === "number" ? j.upAt : 0,
				checkedAt: j.checkedAt
			};
		} catch {
			return null;
		}
	}
	async function draw() {
		const now = Date.now();
		const first = await read(PRIMARY);
		const second = first && now - first.checkedAt < STALE ? null : await read("status.json?t=" + now);
		const fresh = (v) => v && now - v.checkedAt < STALE ? v : null;
		const v = fresh(first) ?? fresh(second);
		const meta = document.getElementById("meta"), state = document.getElementById("state");
		if (!meta || !state) return;
		if (!v) {
			meta.textContent = "Checked every five minutes.";
			state.innerHTML = `<p class="st wait" role="status"><i></i>The Portal's status can't be read right now.</p><p>Try again in a moment.</p>`;
			return;
		}
		meta.textContent = metaLine(v) + (v === first ? "" : " Read from our second monitor.");
		state.innerHTML = stateLines(v, now);
	}
	draw();
	setInterval(() => {
		draw();
	}, 6e4);
	//#endregion
})();
