// jetstream://history
"use strict";

const J = parent.Jetstream;
const $ = (id) => document.getElementById(id);
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const selected = new Set();
let limit = 200;

document.documentElement.style.setProperty("--accent", J.settings.accent);
if (!J.settings.saveHistory) $("lead").textContent = "History is turned off in Settings, so new visits aren't being saved.";

function dayLabel(t) {
	const d = new Date(t);
	const today = new Date();
	const yest = new Date(Date.now() - 864e5);
	if (d.toDateString() === today.toDateString()) return "Today";
	if (d.toDateString() === yest.toDateString()) return "Yesterday";
	return d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: d.getFullYear() === today.getFullYear() ? undefined : "numeric" });
}

function render() {
	const q = $("q").value.trim().toLowerCase();
	const all = J.history.filter((h) => !q || h.url.toLowerCase().includes(q) || h.title.toLowerCase().includes(q));
	const shown = all.slice(0, limit);
	let html = "";
	let lastDay = "";
	for (const h of shown) {
		const day = dayLabel(h.time);
		if (day !== lastDay) {
			html += `<div class="day">${day}</div>`;
			lastDay = day;
		}
		let host = h.url;
		try {
			host = new URL(h.url).hostname;
		} catch {}
		html += `<div class="item" data-time="${h.time}" data-url="${escapeHtml(h.url)}">
			<input type="checkbox" ${selected.has(h.time) ? "checked" : ""} />
			<span class="time">${new Date(h.time).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</span>
			<div class="grow"><span class="title">${escapeHtml(h.title || host)}</span><span class="sub">${escapeHtml(h.url)}</span></div>
			<div class="actions"><button data-a="del" title="Remove">✕</button></div>
		</div>`;
	}
	$("list").innerHTML = html || `<div class="empty">${q ? "Nothing matches your search." : "No history yet."}</div>`;
	$("more").hidden = all.length <= limit;
	$("del").disabled = !selected.size;
	$("del").textContent = selected.size ? `Delete selected (${selected.size})` : "Delete selected";
}

$("list").addEventListener("click", (e) => {
	const item = e.target.closest(".item");
	if (!item) return;
	const time = +item.dataset.time;
	if (e.target.closest("button[data-a=del]")) {
		J.deleteHistory([time]);
		selected.delete(time);
		return render();
	}
	if (e.target.matches("input[type=checkbox]")) {
		e.target.checked ? selected.add(time) : selected.delete(time);
		return render();
	}
	J.open(item.dataset.url, { newTab: e.ctrlKey || e.metaKey });
});
$("list").addEventListener("auxclick", (e) => {
	const item = e.target.closest(".item");
	if (item && e.button === 1) J.open(item.dataset.url, { newTab: true });
});
$("q").addEventListener("input", () => {
	limit = 200;
	render();
});
$("more").addEventListener("click", () => {
	limit += 200;
	render();
});
$("del").addEventListener("click", () => {
	J.deleteHistory([...selected]);
	selected.clear();
	render();
});
$("clear").addEventListener("click", () => {
	if (!confirm("Delete all of your [jetstream] history?")) return;
	J.clearHistory();
	selected.clear();
	render();
});
addEventListener("focus", render);
render();
$("q").focus();
