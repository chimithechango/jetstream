// Pasted pictures: used wherever Jetstream takes an uploaded one (start page background, tab icon,
// chat profile picture).
"use strict";

window.JetPaste = {
	// The picture in a paste event, or null. Text being pasted into a text box stays text, even
	// when the clipboard also holds a picture of it (as Word and Excel do).
	fromEvent(e) {
		const data = e.clipboardData;
		if (!data) return null;
		const file = [...data.files].find((f) => f.type.startsWith("image/"));
		if (!file) return null;
		const box = e.target.closest?.("input, textarea, [contenteditable]");
		if (box && data.getData("text/plain")) return null;
		return file;
	},
	// For Paste buttons: reads the clipboard (the browser may ask first). Returns null when there's
	// no picture in it, and throws when the browser doesn't allow reading it.
	async read() {
		for (const item of await navigator.clipboard.read()) {
			const type = item.types.find((t) => t.startsWith("image/"));
			if (type) return item.getType(type);
		}
		return null;
	},
	// What a Paste button does: calls use(picture), or tell(message) when there isn't one.
	async button(use, tell) {
		let blob;
		try {
			blob = await this.read();
		} catch {
			return tell("The browser didn't allow reading the clipboard. Press Ctrl+V instead.");
		}
		if (!blob) return tell("There's no picture on the clipboard. Copy one first.");
		return use(blob);
	},
};
