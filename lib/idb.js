// Tiny IndexedDB key-value store, for things too big for localStorage (e.g. a custom background).
"use strict";

window.JetDB = (() => {
	let dbp = null;
	function db() {
		return (dbp ||= new Promise((resolve, reject) => {
			const req = indexedDB.open("jetstream", 1);
			req.onupgradeneeded = () => req.result.createObjectStore("kv");
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => reject(req.error);
		}));
	}
	async function run(mode, fn) {
		const d = await db();
		return new Promise((resolve, reject) => {
			const tx = d.transaction("kv", mode);
			const req = fn(tx.objectStore("kv"));
			tx.oncomplete = () => resolve(req && req.result);
			tx.onerror = () => reject(tx.error);
		});
	}
	return {
		get: (key) => run("readonly", (s) => s.get(key)),
		set: (key, value) => run("readwrite", (s) => s.put(value, key)),
		del: (key) => run("readwrite", (s) => s.delete(key)),
	};
})();
