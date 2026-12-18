// jetstream://chat: public and private chat rooms with profiles (username, picture, description).
//
// Jetstream has no server of its own, so chat goes through a public MQTT relay (lib/mqtt.js).
// Everything about it is designed for a relay that anyone can write to:
//  * Each browser makes an ECDSA key pair. Your user ID is a hash of the public key, and your
//    profile and every message you send are signed with it, so nobody can pose as you.
//  * Profiles are kept by the relay as "retained" messages at  <P>/u/<userId>.
//  * Each person's recent messages in a room are one retained message at
//    <room>/h/<userId> (at most MAX_KEEP), so people joining later see the conversation.
//    Only the owner can write a valid one, and it replaces their earlier list (so deleting works).
//  * Who's here: everyone in a room says "here" on <room>/here every 25 seconds.
//  * Public rooms: a few built-in ones, plus rooms people create, listed at <P>/rooms/<id>.
//  * Direct messages: each browser also has an ECDH key, whose public half is in its signed
//    profile. Two people derive the same secret from their keys; it names the conversation's
//    topic (<P>/d/<hash>) and encrypts it, so only those two can find or read it. Sending one
//    leaves a signed notice at <P>/inbox/<them>/<you> so they see it in their list.
//  * Private rooms aren't listed. Their invite code is the secret: the relay topic is a hash of
//    it and everything in the room is encrypted (AES-GCM) with a key made from it, so only
//    people with the code can find the room or read it.
"use strict";

(() => {
	let J = null;
	try {
		J = parent.Jetstream || null;
	} catch {}
	const $ = (id) => document.getElementById(id);
	const enc = new TextEncoder();
	const dec = new TextDecoder();

	const P = "jetstream-chat/v1";
	const BROKERS = [
		{ url: "wss://broker.emqx.io:8084/mqtt", name: "EMQX (broker.emqx.io)" },
		{ url: "wss://broker.hivemq.com:8884/mqtt", name: "HiveMQ (broker.hivemq.com)" },
		{ url: "wss://test.mosquitto.org:8081/", name: "Mosquitto (test.mosquitto.org)" },
	];
	const BUILT_IN = [
		{ id: "general", name: "General", desc: "Talk about anything" },
		{ id: "games", name: "Games", desc: "Games, high scores and recommendations" },
		{ id: "music", name: "Music", desc: "Share what you're listening to" },
		{ id: "help", name: "Help", desc: "Questions about [jetstream] and the proxy" },
	];
	const MAX_KEEP = 50; // messages kept per person per room
	const MAX_TEXT = 1000;
	const MAX_AGE = 14 * 86400e3; // older messages aren't shown
	const HERE_EVERY = 25e3;
	const STORE = "jetstream:chat";

	// ---------- Saved state ----------
	const state = (() => {
		try {
			return JSON.parse(localStorage.getItem(STORE)) || {};
		} catch {
			return {};
		}
	})();
	state.rooms ||= []; // private rooms you joined: { code, name, desc }
	state.muted ||= [];
	state.own ||= {}; // public rooms you created: id -> true
	state.dms ||= []; // direct messages: [{ id, t }] (t: newest message)
	state.dmRead ||= {}; // id -> time of the newest message you've seen
	state.dmClosed ||= {}; // id -> when you closed the conversation
	const save = () => localStorage.setItem(STORE, JSON.stringify(state));

	// ---------- Bytes and crypto ----------
	const b64u = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
	const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
	const sha = async (data) => new Uint8Array(await crypto.subtle.digest("SHA-256", typeof data === "string" ? enc.encode(data) : data));
	const idFromPub = async (pubB64) => b64u(await sha(unb64u(pubB64))).slice(0, 16);
	const EC = { name: "ECDSA", namedCurve: "P-256" };
	const SIG = { name: "ECDSA", hash: "SHA-256" };
	const ECDH = { name: "ECDH", namedCurve: "P-256" };

	let me = null; // { id, pub, priv }
	async function loadIdentity() {
		let priv, pubKey;
		if (state.key) {
			try {
				priv = await crypto.subtle.importKey("jwk", state.key.priv, EC, true, ["sign"]);
				pubKey = await crypto.subtle.importKey("jwk", state.key.pub, EC, true, ["verify"]);
			} catch {
				priv = null;
			}
		}
		if (!priv) {
			const pair = await crypto.subtle.generateKey(EC, true, ["sign", "verify"]);
			priv = pair.privateKey;
			pubKey = pair.publicKey;
			state.key = { priv: await crypto.subtle.exportKey("jwk", priv), pub: await crypto.subtle.exportKey("jwk", pubKey) };
			save();
		}
		const pub = b64u(await crypto.subtle.exportKey("raw", pubKey));
		me = { id: await idFromPub(pub), pub, priv };
		// The key for direct messages (added later than the signing key, so made separately).
		let dhPriv = null, dhPub = null;
		if (state.dhKey) {
			try {
				dhPriv = await crypto.subtle.importKey("jwk", state.dhKey.priv, ECDH, true, ["deriveBits"]);
				dhPub = await crypto.subtle.importKey("jwk", state.dhKey.pub, ECDH, true, []);
			} catch {
				dhPriv = null;
			}
		}
		if (!dhPriv) {
			const pair = await crypto.subtle.generateKey(ECDH, true, ["deriveBits"]);
			dhPriv = pair.privateKey;
			dhPub = pair.publicKey;
			state.dhKey = { priv: await crypto.subtle.exportKey("jwk", dhPriv), pub: await crypto.subtle.exportKey("jwk", dhPub) };
			save();
		}
		me.dhPriv = dhPriv;
		me.dh = b64u(await crypto.subtle.exportKey("raw", dhPub));
	}
	const sign = async (parts) => b64u(await crypto.subtle.sign(SIG, me.priv, enc.encode(JSON.stringify(parts))));
	const pubKeys = new Map();
	async function verify(pubB64, sig, parts) {
		try {
			let key = pubKeys.get(pubB64);
			if (!key) {
				key = await crypto.subtle.importKey("raw", unb64u(pubB64), EC, false, ["verify"]);
				pubKeys.set(pubB64, key);
			}
			return await crypto.subtle.verify(SIG, key, unb64u(sig), enc.encode(JSON.stringify(parts)));
		} catch {
			return false;
		}
	}
	const randomCode = () => b64u(crypto.getRandomValues(new Uint8Array(18)));

	// ---------- Connection ----------
	function brokerList() {
		if (state.server) return [state.server];
		return BROKERS.map((b) => b.url);
	}
	let mq = null;
	function connect() {
		mq?.close();
		mq = new MqttClient(brokerList());
		mq.onstatus = (s, url) => {
			const el = $("status");
			el.classList.toggle("on", s === "connected");
			el.classList.toggle("off", s === "offline");
			let host = url;
			try {
				host = new URL(url).hostname;
			} catch {}
			el.querySelector("span").textContent = s === "connected" ? `Connected · ${host}` : s === "offline" ? "Offline, retrying…" : `Connecting to ${host}…`;
			el.title = url;
			if (s === "connected") {
				if (state.profile) publishProfile();
				if (current) sayHere("hello");
			}
		};
		mq.connect();
		mq.subscribe(`${P}/rooms/+`, onRoomListing);
		mq.subscribe(`${P}/inbox/${me.id}/+`, onInbox);
		for (const id of watchedProfiles) mq.subscribe(`${P}/u/${id}`, onProfile);
		for (const id of watchedKeys) mq.subscribe(`${P}/k/${id}`, onKey);
		if (current) enterRoom(current, { reconnect: true });
	}

	// ---------- Profiles ----------
	const profiles = new Map(); // id -> { name, bio, avatar, t }
	const watchedProfiles = new Set();
	function watchProfile(id) {
		if (watchedProfiles.has(id)) return;
		watchedProfiles.add(id);
		mq.subscribe(`${P}/u/${id}`, onProfile);
	}
	const okAvatar = (a) => typeof a === "string" && a.length <= 60000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(a);
	async function onProfile(topic, bytes) {
		const id = topic.split("/").pop();
		let p;
		try {
			p = JSON.parse(dec.decode(bytes));
		} catch {
			return;
		}
		if (!p || typeof p.name !== "string" || typeof p.pub !== "string") return;
		const bio = typeof p.bio === "string" ? p.bio.slice(0, 200) : "";
		const avatar = okAvatar(p.avatar) ? p.avatar : "";
		if ((await idFromPub(p.pub)) !== id) return;
		if (!(await verify(p.pub, p.sig, ["profile", p.name, p.bio || "", p.avatar || "", p.t]))) return;
		// The direct-message key counts only if signed by the same person. It's kept even when the
		// rest of the profile is no newer (republishing it doesn't change the profile's time).
		const dh = await checkedDh(p.pub, p.dh, p.dhSig);
		const old = profiles.get(id);
		if (dh && old && !old.dh) old.dh = dh;
		if (old && old.t >= p.t) return dh && refreshPeople();
		profiles.set(id, { name: cleanName(p.name) || "Someone", bio, avatar, t: p.t, dh: dh || old?.dh || "" });
		if (id === me.id && !state.profile) {
			// This browser's profile came back from the relay (e.g. saved data was partly cleared).
			state.profile = { name: p.name, bio, avatar, t: p.t };
			save();
		}
		refreshPeople();
	}
	const checkedDh = async (pub, dh, sig) => (typeof dh === "string" && dh.length < 200 && (await verify(pub, sig, ["dh", dh])) ? dh : "");
	// The direct-message key also has a topic of its own, <P>/k/<id>, so a Chat tab still
	// running an older version (which republishes the profile without it) can't wipe it out.
	const keyCache = new Map();
	async function onKey(topic, bytes) {
		const id = topic.split("/").pop();
		let k;
		try {
			k = JSON.parse(dec.decode(bytes));
		} catch {
			return;
		}
		if (!k || typeof k.pub !== "string" || (await idFromPub(k.pub)) !== id) return;
		const dh = await checkedDh(k.pub, k.dh, k.sig);
		if (dh) keyCache.set(id, dh);
	}
	const cleanName = (s) => String(s).replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, "").trim().slice(0, 24);
	async function publishProfile() {
		const p = state.profile;
		if (!p || !mq) return;
		const sig = await sign(["profile", p.name, p.bio, p.avatar, p.t]);
		const dhSig = await sign(["dh", me.dh]);
		mq.publish(`${P}/k/${me.id}`, JSON.stringify({ pub: me.pub, dh: me.dh, sig: dhSig }), { retain: true });
		mq.publish(`${P}/u/${me.id}`, JSON.stringify({ pub: me.pub, name: p.name, bio: p.bio, avatar: p.avatar, t: p.t, sig, dh: me.dh, dhSig }), { retain: true });
	}
	const profileOf = (id) => (id === me.id && state.profile ? state.profile : profiles.get(id)) || null;
	const nameOf = (id) => profileOf(id)?.name || "Someone";
	const tagOf = (id) => "#" + id.slice(0, 4);

	function hue(id) {
		let h = 0;
		for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 360;
		return h;
	}
	function avatarEl(id, size) {
		const p = profileOf(id);
		let el;
		if (p?.avatar) {
			el = document.createElement("img");
			el.src = p.avatar;
			el.alt = "";
		} else {
			el = document.createElement("span");
			el.textContent = (p?.name || "?").trim().charAt(0).toUpperCase() || "?";
			el.style.setProperty("--h", hue(id));
		}
		el.className = "av";
		if (size) el.style.setProperty("--size", size + "px");
		return el;
	}
	function setAvatarSlot(slot, id) {
		slot.replaceChildren(avatarEl(id));
	}

	function renderMe() {
		setAvatarSlot($("me-av"), me.id);
		$("me-name").textContent = state.profile ? state.profile.name : "Set up your profile";
		$("me-sub").textContent = state.profile ? `${tagOf(me.id)} · Edit profile` : "Pick a name and picture";
	}

	// ---------- Profile editor ----------
	let draftAvatar = "";
	function openProfile(first = false) {
		const p = state.profile || { name: "", bio: "", avatar: "" };
		draftAvatar = p.avatar || "";
		$("pf-name").value = p.name;
		$("pf-bio").value = p.bio;
		$("pf-count").textContent = `${p.bio.length} / 200`;
		$("pf-err").textContent = "";
		$("profile-title").textContent = first ? "Create your profile" : "Your profile";
		$("profile-intro").hidden = !first;
		$("pf-cancel").hidden = first;
		drawDraftAvatar();
		$("profile-dlg").showModal();
		$("pf-name").focus();
	}
	function drawDraftAvatar() {
		const name = $("pf-name").value.trim() || state.profile?.name || "?";
		let el;
		if (draftAvatar) {
			el = document.createElement("img");
			el.src = draftAvatar;
			el.alt = "Your picture";
		} else {
			el = document.createElement("span");
			el.textContent = name.charAt(0).toUpperCase();
			el.style.setProperty("--h", hue(me.id));
		}
		el.className = "av";
		$("pf-av").replaceChildren(el);
		$("pf-remove").hidden = !draftAvatar;
	}
	// Square-crop and shrink a picture so it fits in a profile (about 5–15 KB).
	async function shrinkPicture(file) {
		const bmp = await createImageBitmap(file);
		const side = Math.min(bmp.width, bmp.height);
		const out = 160;
		const c = document.createElement("canvas");
		c.width = c.height = out;
		const g = c.getContext("2d");
		g.imageSmoothingQuality = "high";
		g.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, out, out);
		bmp.close?.();
		for (const q of [0.85, 0.7, 0.55, 0.4]) {
			const url = c.toDataURL("image/jpeg", q);
			if (url.length < 40000) return url;
		}
		throw new Error("too big");
	}
	$("pf-upload").onclick = () => $("pf-file").click();
	$("pf-file").onchange = async () => {
		const f = $("pf-file").files[0];
		$("pf-file").value = "";
		if (f) useAvatar(f);
	};
	$("pf-paste").onclick = () => JetPaste.button(useAvatar, (msg) => ($("pf-err").textContent = msg));
	$("profile-dlg").addEventListener("paste", (e) => {
		const f = JetPaste.fromEvent(e);
		if (!f) return;
		e.preventDefault();
		useAvatar(f);
	});
	async function useAvatar(f) {
		try {
			draftAvatar = await shrinkPicture(f);
			$("pf-err").textContent = "";
		} catch {
			$("pf-err").textContent = "That picture couldn't be opened. Try a JPEG or PNG.";
		}
		drawDraftAvatar();
	}
	$("pf-remove").onclick = () => {
		draftAvatar = "";
		drawDraftAvatar();
	};
	$("pf-name").oninput = drawDraftAvatar;
	$("pf-bio").oninput = () => ($("pf-count").textContent = `${$("pf-bio").value.length} / 200`);
	$("pf-cancel").onclick = () => $("profile-dlg").close();
	$("profile-dlg").addEventListener("cancel", (e) => {
		if (!state.profile) e.preventDefault(); // a profile is needed before chatting
	});
	$("profile-form").onsubmit = (e) => {
		e.preventDefault();
		const name = cleanName($("pf-name").value);
		if (name.length < 2) {
			$("pf-err").textContent = "Pick a username of at least 2 characters.";
			return $("pf-name").focus();
		}
		state.profile = { name, bio: $("pf-bio").value.trim().slice(0, 200), avatar: draftAvatar, t: Date.now() };
		save();
		publishProfile();
		$("profile-dlg").close();
		renderMe();
		refreshPeople();
		toast("Profile saved");
		if (!current) enterRoom(roomFromHash() || publicRoom(BUILT_IN[0]));
	};
	$("me").onclick = () => openProfile(!state.profile);

	// ---------- Rooms ----------
	// A room: { key, kind: "public"|"private", id|code, name, desc, base (topic), aes (private) }
	const listed = new Map(); // public rooms people created: id -> { id, name, desc, by, t }
	function publicRoom(r) {
		return { key: "pub:" + r.id, kind: "public", id: r.id, name: r.name, desc: r.desc || "", by: r.by, base: `${P}/r/${r.id}` };
	}
	async function privateRoom(code, name = "Private room", desc = "") {
		const tag = b64u(await sha("jetstream-chat-topic:" + code)).slice(0, 22);
		const raw = await sha("jetstream-chat-key:" + code);
		const aes = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
		return { key: "priv:" + tag, kind: "private", code, name, desc, base: `${P}/p/${tag}`, aes };
	}
	async function seal(room, obj) {
		const text = enc.encode(JSON.stringify(obj));
		if (!room.aes) return text;
		const iv = crypto.getRandomValues(new Uint8Array(12));
		const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, room.aes, text);
		return enc.encode(JSON.stringify({ iv: b64u(iv), ct: b64u(ct) }));
	}
	async function unseal(room, bytes) {
		try {
			let obj = JSON.parse(dec.decode(bytes));
			if (room.aes) {
				const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64u(obj.iv) }, room.aes, unb64u(obj.ct));
				obj = JSON.parse(dec.decode(pt));
			}
			return obj;
		} catch {
			return null;
		}
	}

	// ---------- Direct messages ----------
	const knownDh = (id) => keyCache.get(id) || profiles.get(id)?.dh || "";
	const watchedKeys = new Set();
	async function theirDhKey(id) {
		watchProfile(id);
		if (!watchedKeys.has(id)) {
			watchedKeys.add(id);
			mq.subscribe(`${P}/k/${id}`, onKey);
		}
		for (let i = 0; i < 25 && !knownDh(id); i++) await new Promise((r) => setTimeout(r, 200));
		return knownDh(id);
	}
	async function dmRoom(other) {
		if (other === me.id) return null;
		const dh = await theirDhKey(other);
		if (!dh) return null;
		try {
			const theirs = await crypto.subtle.importKey("raw", unb64u(dh), ECDH, false, []);
			const bits = await crypto.subtle.deriveBits({ name: "ECDH", public: theirs }, me.dhPriv, 256);
			const secret = b64u(bits) + "|" + [me.id, other].sort().join(":");
			const tag = b64u(await sha("jetstream-chat-dm-topic:" + secret)).slice(0, 22);
			const aes = await crypto.subtle.importKey("raw", await sha("jetstream-chat-dm-key:" + secret), "AES-GCM", false, ["encrypt", "decrypt"]);
			return { key: "dm:" + other, kind: "dm", other, name: nameOf(other), desc: "", base: `${P}/d/${tag}`, aes };
		} catch {
			return null;
		}
	}
	const dmEntry = (id) => state.dms.find((d) => d.id === id);
	const isUnread = (d) => d.t > (state.dmRead[d.id] || 0);
	const viewingDm = (id) => current?.kind === "dm" && current.other === id && !document.hidden;
	function noteDm(id, t) {
		let d = dmEntry(id);
		if (!d) state.dms.push((d = { id, t: 0 }));
		d.t = Math.max(d.t, t);
		delete state.dmClosed[id];
		state.dms.sort((a, b) => b.t - a.t);
	}
	// Someone sent you a direct message (or did earlier, while you were away).
	async function onInbox(topic, bytes) {
		const from = topic.split("/").pop();
		if (!bytes.length || from === me.id || state.muted.includes(from)) return;
		let n;
		try {
			n = JSON.parse(dec.decode(bytes));
		} catch {
			return;
		}
		if (!n || typeof n.pub !== "string" || typeof n.t !== "number" || n.t > Date.now() + 300e3) return;
		if ((await idFromPub(n.pub)) !== from) return;
		if (!(await verify(n.pub, n.sig, ["dm", me.id, n.t]))) return;
		if (n.t <= (state.dmClosed[from] || 0) || n.t <= (dmEntry(from)?.t || 0)) return;
		watchProfile(from);
		noteDm(from, n.t);
		if (viewingDm(from)) state.dmRead[from] = n.t;
		else if (isUnread(dmEntry(from)) && Date.now() - n.t < 60e3) setTimeout(() => toast(`New message from ${nameOf(from)}`), 400);
		save();
		renderRooms();
	}
	async function notifyDm(room, t) {
		const sig = await sign(["dm", room.other, t]);
		mq.publish(`${P}/inbox/${room.other}/${me.id}`, JSON.stringify({ pub: me.pub, t, sig }), { retain: true });
		noteDm(room.other, t);
		state.dmRead[room.other] = t;
		save();
		renderRooms();
	}
	async function openDm(id) {
		if (id === me.id) return;
		$("user-dlg").close();
		if (current?.kind === "dm" && current.other === id) return;
		let room = null;
		try {
			room = await dmRoom(id);
		} catch (err) {
			console.error(err);
		}
		if (!room) {
			// They're on an older version of Chat (no direct-message key yet). Leave them a request:
			// it shows up in their list once they reload Chat, and opening it from there works.
			const t = Date.now();
			mq.publish(`${P}/inbox/${id}/${me.id}`, JSON.stringify({ pub: me.pub, t, sig: await sign(["dm", id, t]) }), { retain: true });
			noteDm(id, t);
			state.dmRead[id] = t;
			save();
			renderRooms();
			return toast(`${nameOf(id)} needs to reload Chat first. They'll see your request in their direct messages when they do.`);
		}
		if (!dmEntry(id)) noteDm(id, 0);
		delete state.dmClosed[id];
		save();
		enterRoom(room);
	}
	document.addEventListener("visibilitychange", () => {
		if (current?.kind !== "dm" || document.hidden) return;
		const d = dmEntry(current.other);
		if (d && isUnread(d)) {
			state.dmRead[d.id] = d.t;
			save();
			renderRooms();
		}
	});

	async function onRoomListing(topic, bytes) {
		const id = topic.split("/").pop();
		if (!bytes.length) {
			listed.delete(id);
			return renderRooms();
		}
		let r;
		try {
			r = JSON.parse(dec.decode(bytes));
		} catch {
			return;
		}
		if (!r || r.id !== id || typeof r.name !== "string" || typeof r.pub !== "string") return;
		const by = await idFromPub(r.pub);
		if (!(await verify(r.pub, r.sig, ["room", r.id, r.name, r.desc || "", r.t]))) return;
		listed.set(id, { id, name: cleanRoomName(r.name), desc: String(r.desc || "").slice(0, 120), by, t: r.t });
		watchProfile(by);
		renderRooms();
	}
	const cleanRoomName = (s) => String(s).replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, "").trim().slice(0, 40) || "Room";

	function roomLink(room, active) {
		const a = document.createElement("a");
		a.className = "room" + (active ? " active" : "");
		a.tabIndex = 0;
		a.title = room.desc || room.name;
		const icon = document.createElement("span");
		icon.className = "hash";
		if (room.kind === "dm") icon.append(avatarEl(room.other, 20));
		else icon.textContent = room.kind === "private" ? "🔒" : "#";
		const name = document.createElement("span");
		name.className = "rname";
		name.textContent = room.name;
		a.append(icon, name);
		if (room.unread) {
			a.classList.add("unread");
			const dot = document.createElement("i");
			dot.className = "dot";
			dot.title = "New messages";
			a.append(dot);
		}
		return a;
	}
	function renderRooms() {
		const pub = $("public-rooms");
		pub.replaceChildren();
		const rooms = [...BUILT_IN.map(publicRoom), ...[...listed.values()].sort((a, b) => b.t - a.t).map(publicRoom)];
		for (const r of rooms) {
			const a = roomLink(r, current?.key === r.key);
			a.onclick = () => enterRoom(r);
			a.onkeydown = (e) => e.key === "Enter" && enterRoom(r);
			pub.append(a);
		}
		const priv = $("private-rooms");
		priv.replaceChildren();
		if (!state.rooms.length) {
			const n = document.createElement("div");
			n.className = "none";
			n.textContent = "None yet";
			priv.append(n);
		}
		for (const s of state.rooms) {
			const fake = { kind: "private", name: s.name, desc: s.desc };
			const a = roomLink(fake, current?.kind === "private" && current.code === s.code);
			const go = async () => enterRoom(await privateRoom(s.code, s.name, s.desc));
			a.onclick = go;
			a.onkeydown = (e) => e.key === "Enter" && go();
			priv.append(a);
		}
		const dms = $("dm-list");
		dms.replaceChildren();
		const list = state.dms.filter((d) => !state.muted.includes(d.id));
		if (!list.length) {
			const n = document.createElement("div");
			n.className = "none";
			n.textContent = "Click someone's name to message them";
			dms.append(n);
		}
		for (const d of list) {
			const a = roomLink({ kind: "dm", other: d.id, name: nameOf(d.id), unread: isUnread(d) && !viewingDm(d.id) }, current?.key === "dm:" + d.id);
			a.title = `${nameOf(d.id)} ${tagOf(d.id)}`;
			a.onclick = () => openDm(d.id);
			a.onkeydown = (e) => e.key === "Enter" && openDm(d.id);
			dms.append(a);
		}
	}

	// ---------- Being in a room ----------
	let current = null;
	let unsubs = [];
	let messages = new Map(); // author id -> [{ id, t, text }]
	let mine = []; // my messages in this room
	let deleted = new Set();
	let here = new Map(); // id -> last seen
	let hereTimer = null;
	let lastHello = 0;

	function leaveCurrent() {
		if (!current) return;
		if (mq) sayHere("bye", current);
		for (const u of unsubs) u();
		unsubs = [];
		clearInterval(hereTimer);
	}

	async function enterRoom(room, { reconnect = false } = {}) {
		if (!state.profile) return openProfile(true);
		if (!reconnect) {
			if (current?.key === room.key) return;
			leaveCurrent();
			current = room;
			messages = new Map();
			mine = [];
			deleted = new Set();
			here = new Map();
			try {
				history.replaceState(null, "", room.kind === "public" ? `#room=${room.id}` : room.kind === "dm" ? `#dm=${room.other}` : "#");
			} catch {}
			state.last = room.kind === "public" ? { id: room.id } : room.kind === "dm" ? { dm: room.other } : { code: room.code };
			if (room.kind === "dm") {
				const d = dmEntry(room.other);
				if (d) state.dmRead[d.id] = Math.max(state.dmRead[d.id] || 0, d.t);
			}
			save();
		} else {
			for (const u of unsubs) u();
			unsubs = [];
			clearInterval(hereTimer);
		}
		const r = current;
		renderHeader();
		renderRooms();
		renderMessages(true);
		unsubs.push(mq.subscribe(`${r.base}/h/+`, (t, b) => onHistory(r, t, b)));
		unsubs.push(mq.subscribe(`${r.base}/here`, (t, b) => onHere(r, b)));
		if (r.kind === "private") unsubs.push(mq.subscribe(`${r.base}/meta`, (t, b) => onMeta(r, b)));
		sayHere("hello");
		hereTimer = setInterval(() => {
			sayHere("here");
			renderOnline();
		}, HERE_EVERY);
		if (!reconnect) $("text").focus();
	}

	async function onMeta(room, bytes) {
		const m = await unseal(room, bytes);
		if (!m || room !== current || typeof m.name !== "string") return;
		room.name = cleanRoomName(m.name);
		room.desc = String(m.desc || "").slice(0, 120);
		const saved = state.rooms.find((s) => s.code === room.code);
		if (saved && (saved.name !== room.name || saved.desc !== room.desc)) {
			saved.name = room.name;
			saved.desc = room.desc;
			save();
			renderRooms();
		}
		renderHeader();
	}

	async function onHistory(room, topic, bytes) {
		const author = topic.split("/").pop();
		if (!bytes.length) {
			messages.delete(author);
			return room === current && renderMessages();
		}
		const h = await unseal(room, bytes);
		if (room !== current || !h || typeof h.pub !== "string" || !Array.isArray(h.msgs)) return;
		if ((await idFromPub(h.pub)) !== author) return;
		const now = Date.now();
		const good = [];
		for (const m of h.msgs.slice(-MAX_KEEP)) {
			if (!m || typeof m.text !== "string" || typeof m.id !== "string" || typeof m.t !== "number") continue;
			if (m.text.length > MAX_TEXT || m.t > now + 300e3 || m.t < now - MAX_AGE) continue;
			if (await verify(h.pub, m.sig, ["msg", room.base, m.id, m.t, m.text])) good.push({ id: m.id, t: m.t, text: m.text, sig: m.sig });
		}
		if (room !== current) return;
		if (author === me.id) {
			// The relay's copy of my list (from another tab or device, or an earlier visit): merge it in.
			const have = new Set(mine.map((m) => m.id));
			for (const m of good) if (!have.has(m.id) && !deleted.has(m.id)) mine.push(m);
			mine.sort((a, b) => a.t - b.t);
			mine = mine.slice(-MAX_KEEP);
			messages.set(author, mine.slice());
		} else {
			messages.set(author, good);
			here.set(author, Math.max(here.get(author) || 0, ...good.map((m) => m.t).filter((t) => now - t < 60e3)));
		}
		watchProfile(author);
		renderMessages();
		renderOnline();
	}

	async function onHere(room, bytes) {
		const m = await unseal(room, bytes);
		if (room !== current || !m || typeof m.id !== "string" || m.id.length !== 16) return;
		if (m.bye) here.delete(m.id);
		else here.set(m.id, Date.now());
		watchProfile(m.id);
		// Someone new: say we're here too, so they see us straight away.
		if (m.hello && m.id !== me.id && Date.now() - lastHello > 5000) {
			lastHello = Date.now();
			setTimeout(() => sayHere("here"), 300 + Math.random() * 1500);
		}
		renderOnline();
	}
	// kind: "hello" (just arrived: others answer), "here" (still here) or "bye" (left).
	async function sayHere(kind, room = current) {
		if (!room || !mq) return;
		const msg = { id: me.id };
		if (kind === "hello") msg.hello = 1;
		if (kind === "bye") msg.bye = 1;
		else here.set(me.id, Date.now());
		mq.publish(`${room.base}/here`, await seal(room, msg));
		if (room === current && kind !== "bye") renderOnline();
	}

	let lastSend = 0;
	async function send(text) {
		text = text.replace(/\s+$/, "").replace(/^\s*\n/, "").slice(0, MAX_TEXT);
		if (!text.trim() || !current) return false;
		if (Date.now() - lastSend < 600) {
			toast("Slow down a little");
			return false;
		}
		lastSend = Date.now();
		const room = current;
		const m = { id: b64u(crypto.getRandomValues(new Uint8Array(9))), t: Date.now(), text };
		m.sig = await sign(["msg", room.base, m.id, m.t, m.text]);
		mine.push(m);
		mine = mine.slice(-MAX_KEEP);
		messages.set(me.id, mine.slice());
		renderMessages(true);
		await publishMine(room);
		if (room.kind === "dm") notifyDm(room, m.t);
		return true;
	}
	async function publishMine(room) {
		const payload = await seal(room, { pub: me.pub, msgs: mine });
		mq.publish(`${room.base}/h/${me.id}`, payload, { retain: true });
	}
	async function deleteMine(id) {
		deleted.add(id);
		mine = mine.filter((m) => m.id !== id);
		messages.set(me.id, mine.slice());
		renderMessages();
		if (mine.length) await publishMine(current);
		else mq.publish(`${current.base}/h/${me.id}`, new Uint8Array(0), { retain: true });
	}

	// ---------- Drawing ----------
	function renderHeader() {
		const r = current;
		if (r.kind === "dm") r.name = nameOf(r.other);
		$("room-name").textContent = (r.kind === "private" ? "🔒 " : r.kind === "dm" ? "@ " : "# ") + r.name;
		let desc = r.desc || "";
		if (r.kind === "public" && r.by) desc = (desc ? desc + " · " : "") + `created by ${nameOf(r.by)}`;
		if (r.kind === "private") desc = (desc ? desc + " · " : "") + "Private and encrypted: only people with the invite code can see it";
		if (r.kind === "dm") desc = `Direct message with ${r.name} ${tagOf(r.other)} · encrypted, only you two can read it`;
		$("room-desc").textContent = desc;
		$("invite-btn").hidden = r.kind !== "private";
		$("leave-btn").hidden = r.kind === "public";
		$("leave-btn").textContent = r.kind === "dm" ? "Close" : "Leave";
		$("leave-btn").title = r.kind === "dm" ? "Remove this conversation from your list (it comes back if they message you)" : "";
		$("delete-room-btn").hidden = !(r.kind === "public" && r.by === me.id);
		$("text").placeholder = `Message ${r.kind === "public" ? "#" : r.kind === "dm" ? "@" : ""}${r.name}`;
		document.title = `Chat · ${r.name}`;
	}

	function renderOnline() {
		const now = Date.now();
		const ids = [...here].filter(([, t]) => now - t < HERE_EVERY * 2.4).map(([id]) => id).filter((id) => !state.muted.includes(id));
		$("online-btn").textContent = `${ids.length} online`;
		const list = $("online-list");
		if (list.hidden) return;
		list.replaceChildren(
			...ids.map((id) => {
				const b = document.createElement("button");
				b.append(avatarEl(id), document.createTextNode(nameOf(id) + (id === me.id ? " (you)" : "")));
				b.onclick = () => showUser(id);
				return b;
			}),
		);
	}
	$("online-btn").onclick = () => {
		$("online-list").hidden = !$("online-list").hidden;
		renderOnline();
	};

	const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
	const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
	const when = (t) => (new Date(t).toDateString() === new Date().toDateString() ? timeFmt.format(t) : dayFmt.format(t));

	// Text with web addresses turned into links (opened in a Jetstream tab).
	function richText(el, text) {
		const re = /\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/gi;
		let at = 0;
		for (const m of text.matchAll(re)) {
			if (m.index > at) el.append(text.slice(at, m.index));
			const a = document.createElement("a");
			a.textContent = m[0];
			a.href = m[0];
			a.onclick = (e) => {
				e.preventDefault();
				if (J?.open) J.open(m[0], { newTab: true });
				else window.open(m[0], "_blank", "noopener");
			};
			el.append(a);
			at = m.index + m[0].length;
		}
		if (at < text.length) el.append(text.slice(at));
	}

	function renderMessages(toBottom = false) {
		const box = $("messages");
		const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
		const all = [];
		for (const [author, list] of messages) {
			if (state.muted.includes(author)) continue;
			for (const m of list) all.push({ ...m, author });
		}
		all.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
		const frag = document.createDocumentFragment();
		if (!all.length) {
			const e = document.createElement("div");
			e.className = "empty";
			e.textContent = current?.kind === "dm" ? `This is the start of your conversation with ${nameOf(current.other)}. Only you two can read it.` : current?.kind === "private" ? "No messages yet. Share the invite code (top right) with the people you want here, then say hi." : "No messages yet. Say hi!";
			frag.append(e);
		}
		let prev = null;
		for (const m of all) {
			const first = !prev || prev.author !== m.author || m.t - prev.t > 5 * 60e3;
			prev = m;
			const row = document.createElement("div");
			row.className = "msg" + (first ? " first" : "") + (m.author === me.id ? " mine" : "");
			const gutter = document.createElement("div");
			gutter.className = "gutter";
			const body = document.createElement("div");
			body.className = "body";
			if (first) {
				const pic = document.createElement("button");
				pic.title = nameOf(m.author);
				pic.append(avatarEl(m.author));
				pic.onclick = () => showUser(m.author);
				gutter.append(pic);
				const who = document.createElement("div");
				who.className = "who";
				const name = document.createElement("button");
				name.className = "link";
				name.textContent = nameOf(m.author);
				name.onclick = () => showUser(m.author);
				const tag = document.createElement("span");
				tag.className = "tag";
				tag.textContent = tagOf(m.author);
				const time = document.createElement("span");
				time.className = "time";
				time.textContent = when(m.t);
				who.append(name, tag, time);
				body.append(who);
			} else {
				const time = document.createElement("span");
				time.className = "time";
				time.textContent = timeFmt.format(m.t);
				gutter.append(time);
			}
			const text = document.createElement("div");
			text.className = "text";
			richText(text, m.text);
			body.append(text);
			row.append(gutter, body);
			if (m.author === me.id) {
				const del = document.createElement("button");
				del.className = "del danger";
				del.textContent = "Delete";
				del.onclick = () => deleteMine(m.id);
				row.append(del);
			}
			frag.append(row);
		}
		box.replaceChildren(frag);
		if (toBottom || nearBottom) box.scrollTop = box.scrollHeight;
	}

	// A profile changed or arrived: redraw what shows names and pictures.
	let peopleQueued = false;
	function refreshPeople() {
		if (peopleQueued) return;
		peopleQueued = true;
		requestAnimationFrame(() => {
			peopleQueued = false;
			renderMe();
			renderRooms();
			if (current) {
				renderMessages();
				renderOnline();
				renderHeader();
			}
			if ($("user-dlg").open && shownUser) showUser(shownUser);
		});
	}

	let shownUser = null;
	function showUser(id) {
		shownUser = id;
		const p = profileOf(id);
		setAvatarSlot($("u-av"), id);
		$("u-name").textContent = p?.name || "Someone";
		$("u-tag").textContent = tagOf(id) + (id === me.id ? " · you" : "");
		$("u-bio").textContent = p?.bio || "";
		const muted = state.muted.includes(id);
		$("u-mute").hidden = id === me.id;
		$("u-dm").hidden = id === me.id;
		$("u-dm").onclick = () => openDm(id);
		$("u-mute").textContent = muted ? "Unmute" : "Mute";
		$("u-mute").onclick = () => {
			state.muted = muted ? state.muted.filter((x) => x !== id) : [...state.muted, id];
			save();
			toast(muted ? `${nameOf(id)} unmuted` : `${nameOf(id)} muted: their messages are hidden`);
			$("user-dlg").close();
			renderMessages();
			renderOnline();
			renderRooms();
		};
		if (!$("user-dlg").open) $("user-dlg").showModal();
	}

	// ---------- Composer ----------
	const ta = $("text");
	function fit() {
		ta.style.height = "auto";
		ta.style.height = Math.min(ta.scrollHeight + 2, 180) + "px";
	}
	ta.addEventListener("input", fit);
	ta.addEventListener("keydown", (e) => {
		if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
			e.preventDefault();
			$("composer").requestSubmit();
		}
	});
	$("composer").onsubmit = async (e) => {
		e.preventDefault();
		if (!state.profile) return openProfile(true);
		if (await send(ta.value)) {
			ta.value = "";
			fit();
		}
	};

	// ---------- Room actions ----------
	function openRoomDialog(kind) {
		$("room-form").reset();
		$("room-form").elements.kind.value = kind;
		$("rm-err").textContent = "";
		$("room-dlg").showModal();
		$("rm-name").focus();
	}
	$("new-public").onclick = () => openRoomDialog("public");
	$("new-private").onclick = () => openRoomDialog("private");
	$("room-form").onsubmit = async (e) => {
		e.preventDefault();
		if (!state.profile) return openProfile(true);
		const name = cleanRoomName($("rm-name").value);
		const desc = $("rm-desc").value.trim().slice(0, 120);
		if (!$("rm-name").value.trim()) return ($("rm-err").textContent = "Give the room a name.");
		const kind = $("room-form").elements.kind.value;
		$("room-dlg").close();
		if (kind === "public") {
			const id = b64u(crypto.getRandomValues(new Uint8Array(6)));
			const t = Date.now();
			const sig = await sign(["room", id, name, desc, t]);
			mq.publish(`${P}/rooms/${id}`, JSON.stringify({ id, name, desc, pub: me.pub, t, sig }), { retain: true });
			const r = { id, name, desc, by: me.id, t };
			listed.set(id, r);
			state.own[id] = true;
			save();
			enterRoom(publicRoom(r));
			toast("Public room created");
		} else {
			const code = randomCode();
			const room = await privateRoom(code, name, desc);
			mq.publish(`${room.base}/meta`, await seal(room, { name, desc }), { retain: true });
			state.rooms.push({ code, name, desc });
			save();
			await enterRoom(room);
			copyInvite();
		}
	};
	$("join-private").onclick = () => {
		$("join-form").reset();
		$("join-err").textContent = "";
		$("join-dlg").showModal();
	};
	$("join-form").onsubmit = async (e) => {
		e.preventDefault();
		const code = $("join-code").value.trim().replace(/^.*invite code:?\s*/i, "").replace(/\s+/g, "");
		if (!/^[A-Za-z0-9_-]{16,64}$/.test(code)) return ($("join-err").textContent = "That doesn't look like an invite code. Copy the whole code and try again.");
		$("join-dlg").close();
		let saved = state.rooms.find((s) => s.code === code);
		if (!saved) {
			saved = { code, name: "Private room", desc: "" };
			state.rooms.push(saved);
			save();
		}
		enterRoom(await privateRoom(code, saved.name, saved.desc));
	};
	async function copyInvite() {
		if (current?.kind !== "private") return;
		try {
			await navigator.clipboard.writeText(current.code);
			toast("Invite code copied. Send it to the people you want in the room.");
		} catch {
			prompt("Copy this invite code and send it to the people you want in the room:", current.code);
		}
	}
	$("invite-btn").onclick = copyInvite;
	$("leave-btn").onclick = () => {
		if (current?.kind === "dm") {
			const id = current.other;
			state.dms = state.dms.filter((d) => d.id !== id);
			state.dmClosed[id] = Date.now();
			save();
			leaveCurrent();
			current = null;
			return enterRoom(publicRoom(BUILT_IN[0]));
		}
		if (current?.kind !== "private") return;
		if (!confirm(`Leave "${current.name}"? You'll need the invite code to come back.`)) return;
		state.rooms = state.rooms.filter((s) => s.code !== current.code);
		save();
		leaveCurrent();
		current = null;
		enterRoom(publicRoom(BUILT_IN[0]));
	};
	$("delete-room-btn").onclick = () => {
		const r = current;
		if (r?.kind !== "public" || r.by !== me.id) return;
		if (!confirm(`Delete the room "${r.name}"? It disappears from the list for everyone.`)) return;
		mq.publish(`${P}/rooms/${r.id}`, new Uint8Array(0), { retain: true });
		mq.publish(`${r.base}/h/${me.id}`, new Uint8Array(0), { retain: true });
		listed.delete(r.id);
		delete state.own[r.id];
		save();
		leaveCurrent();
		current = null;
		enterRoom(publicRoom(BUILT_IN[0]));
		toast("Room deleted");
	};
	for (const b of document.querySelectorAll("dialog [data-close]")) b.onclick = () => b.closest("dialog").close();

	// ---------- Server ----------
	for (const b of BROKERS) $("sv-pick").add(new Option(b.name, b.url));
	$("sv-pick").add(new Option("Custom…", "custom"));
	$("sv-pick").onchange = () => ($("sv-custom-wrap").hidden = $("sv-pick").value !== "custom");
	$("server-btn").onclick = () => {
		const s = state.server || "";
		const known = !s || BROKERS.some((b) => b.url === s);
		$("sv-pick").value = known ? s : "custom";
		$("sv-custom").value = known ? "" : s;
		$("sv-custom-wrap").hidden = known;
		$("server-dlg").showModal();
	};
	$("server-form").onsubmit = (e) => {
		e.preventDefault();
		let v = $("sv-pick").value;
		if (v === "custom") {
			v = $("sv-custom").value.trim();
			if (!/^wss?:\/\/\S+$/i.test(v)) return $("sv-custom").focus();
		}
		state.server = v;
		save();
		$("server-dlg").close();
		connect();
	};

	// ---------- Toast ----------
	let toastTimer;
	function toast(msg) {
		const t = $("toast");
		t.textContent = msg;
		t.classList.add("show");
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
	}

	function roomFromHash() {
		const m = location.hash.match(/room=([A-Za-z0-9_-]{1,32})/);
		if (!m) return null;
		const b = BUILT_IN.find((r) => r.id === m[1]);
		return publicRoom(b || listed.get(m[1]) || { id: m[1], name: "Room" });
	}

	// ---------- Start ----------
	window.addEventListener("pagehide", () => {
		leaveCurrent();
		mq?.close();
	});
	(async () => {
		await loadIdentity();
		renderMe();
		renderRooms();
		connect();
		if (!state.profile) return openProfile(true);
		let start = roomFromHash();
		if (!start && state.last?.code && state.rooms.some((s) => s.code === state.last.code)) {
			const s = state.rooms.find((x) => x.code === state.last.code);
			start = await privateRoom(s.code, s.name, s.desc);
		}
		const dmId = location.hash.match(/dm=([A-Za-z0-9_-]{16})/)?.[1] || (!start && state.last?.dm);
		if (!start && dmId && dmId !== me.id) start = await dmRoom(dmId);
		if (!start && state.last?.id) start = publicRoom(BUILT_IN.find((r) => r.id === state.last.id) || { id: state.last.id, name: "Room" });
		enterRoom(start || publicRoom(BUILT_IN[0]));
	})();

	// Listed rooms (and their names) arrive after the room was opened from a saved ID: fill in the name.
	const fillName = setInterval(() => {
		if (current?.kind === "public" && current.name === "Room" && listed.has(current.id)) {
			Object.assign(current, publicRoom(listed.get(current.id)));
			renderHeader();
			renderRooms();
		}
	}, 1000);
	setTimeout(() => clearInterval(fillName), 20000);
})();
