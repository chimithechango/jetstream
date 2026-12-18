// "View page source": shows the HTML Jetstream fetched for a page, with line numbers and simple
// colouring. The text comes from Jetstream (parent.Jetstream.sourceFor) under the id in the #hash.
"use strict";

const $ = (id) => document.getElementById(id);
let data = null;
try {
	data = parent.Jetstream.sourceFor(location.hash.slice(1));
} catch {}
// The bar follows Jetstream's font; the code stays monospaced.
try {
	parent.JetFonts.apply(document, parent.Jetstream.settings);
	document.documentElement.style.setProperty("--app-font", parent.getComputedStyle(parent.document.body).fontFamily);
} catch {}

const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

// Colour one line: comments, tags, attribute names and values. Good enough to read, not a parser.
function colour(line) {
	// One pass, so nothing matches the markup it adds.
	return esc(line).replace(
		/(&lt;!--.*?(?:--&gt;|$))|(&lt;\/?)([a-zA-Z][\w:-]*)|(\s)([\w:@.-]+)(=)("[^"]*"|'[^']*')/g,
		(m, comment, open, tag, sp, name, eq, value) =>
			comment ? `<span class="m">${comment}</span>`
			: tag ? `${open}<span class="t">${tag}</span>`
			: `${sp}<span class="a">${name}</span>${eq}<span class="v">${value}</span>`,
	);
}

if (!data) {
	$("out").innerHTML = '<div class="empty">This source isn\'t available any more. Right-click the page and choose View page source again.</div>';
	$("copy").disabled = true;
} else {
	document.title = "Source: " + data.url;
	$("url").textContent = "view-source:" + data.url;
	const lines = data.html.replace(/\r\n?/g, "\n").split("\n");
	// Very long pages: colour only the first part so it stays quick.
	const rows = lines.map((l, i) => `<tr><td class="n">${i + 1}</td><td class="c">${i < 5000 && l.length < 5000 ? colour(l) : esc(l)}</td></tr>`);
	$("out").innerHTML = `<table>${rows.join("")}</table>`;
	$("copy").addEventListener("click", () => navigator.clipboard.writeText(data.html).then(() => ($("copy").textContent = "Copied")));
}
$("wrap").addEventListener("change", () => document.body.classList.toggle("wrap", $("wrap").checked));
