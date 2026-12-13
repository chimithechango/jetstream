// A small MQTT 3.1.1 client over WebSocket, used by jetstream://chat.
// GitHub Pages can't run a chat server, so chat goes through a public MQTT broker (a relay that
// passes messages between everyone subscribed to the same topic and can keep the last message
// on each topic, "retained"). Only what chat needs is here: QoS 0 publish (with retain),
// subscribe, unsubscribe and keep-alive, plus reconnecting and trying the next broker.
"use strict";

(() => {
	const enc = new TextEncoder();
	const dec = new TextDecoder();

	function str(s) {
		const b = enc.encode(s);
		return [b.length >> 8, b.length & 255, ...b];
	}
	function packet(type, body) {
		const len = [];
		let n = body.length;
		do {
			let d = n % 128;
			n = Math.floor(n / 128);
			if (n > 0) d |= 128;
			len.push(d);
		} while (n > 0);
		const out = new Uint8Array(1 + len.length + body.length);
		out[0] = type;
		out.set(len, 1);
		out.set(body, 1 + len.length);
		return out;
	}
	function concat(a, b) {
		const out = new Uint8Array(a.length + b.length);
		out.set(a);
		out.set(b, a.length);
		return out;
	}
	// Does an MQTT filter ("a/+/c", "a/#") match a topic?
	function matches(filter, topic) {
		const f = filter.split("/");
		const t = topic.split("/");
		for (let i = 0; i < f.length; i++) {
			if (f[i] === "#") return true;
			if (i >= t.length) return false;
			if (f[i] !== "+" && f[i] !== t[i]) return false;
		}
		return f.length === t.length;
	}

	class MqttClient {
		// urls: brokers to try in order. Events: onmessage(topic, bytes, retained), onstatus(state, url).
		constructor(urls) {
			this.urls = urls;
			this.index = 0;
			this.subs = new Map(); // filter -> number of listeners
			this.handlers = new Set();
			this.onstatus = () => {};
			this.state = "idle";
			this.packetId = 1;
			this.buf = new Uint8Array(0);
			this.queue = [];
			this.retryMs = 1000;
			this.closed = false;
		}
		get url() {
			return this.urls[this.index % this.urls.length];
		}
		setStatus(s) {
			this.state = s;
			this.onstatus(s, this.url);
		}
		connect() {
			this.closed = false;
			this.open();
		}
		open() {
			clearTimeout(this.retryTimer);
			let ws;
			try {
				ws = new WebSocket(this.url, ["mqtt"]);
			} catch {
				return this.failed();
			}
			ws.binaryType = "arraybuffer";
			this.ws = ws;
			this.buf = new Uint8Array(0);
			this.setStatus("connecting");
			const giveUp = setTimeout(() => ws.readyState !== WebSocket.CLOSED && ws.close(), 8000);
			ws.onopen = () => {
				const id = "jetstream-" + Math.random().toString(36).slice(2, 12);
				// Protocol "MQTT" level 4, clean session, 60 s keep-alive.
				ws.send(packet(0x10, [...str("MQTT"), 4, 0x02, 0, 60, ...str(id)]));
			};
			ws.onmessage = (e) => {
				this.buf = concat(this.buf, new Uint8Array(e.data));
				this.drain();
			};
			ws.onclose = () => {
				clearTimeout(giveUp);
				clearInterval(this.ping);
				if (this.ws !== ws) return;
				this.ws = null;
				const wasUp = this.state === "connected";
				if (this.closed) return this.setStatus("closed");
				if (!wasUp) this.index++; // this broker didn't answer: try the next one
				this.failed();
			};
			ws.onerror = () => {};
			this.connackTimer = giveUp;
		}
		failed() {
			this.setStatus("offline");
			if (this.closed) return;
			this.retryTimer = setTimeout(() => this.open(), this.retryMs);
			this.retryMs = Math.min(this.retryMs * 2, 15000);
		}
		close() {
			this.closed = true;
			clearTimeout(this.retryTimer);
			clearInterval(this.ping);
			if (this.ws) {
				try {
					this.ws.send(new Uint8Array([0xe0, 0]));
				} catch {}
				this.ws.close();
			}
		}
		drain() {
			for (;;) {
				const b = this.buf;
				if (b.length < 2) return;
				let mult = 1, len = 0, i = 1, d;
				do {
					if (i >= b.length) return;
					d = b[i++];
					len += (d & 127) * mult;
					mult *= 128;
				} while (d & 128);
				if (b.length < i + len) return;
				this.handle(b[0], b.subarray(i, i + len));
				this.buf = b.slice(i + len);
			}
		}
		handle(head, body) {
			const type = head >> 4;
			if (type === 2) {
				// CONNACK
				clearTimeout(this.connackTimer);
				if (body[1] !== 0) return this.ws.close();
				this.retryMs = 1000;
				this.setStatus("connected");
				this.ping = setInterval(() => this.send(new Uint8Array([0xc0, 0])), 30000);
				// Subscriptions don't survive a reconnect (clean session): make them again.
				if (this.subs.size) this.send(this.subscribePacket([...this.subs.keys()]));
				for (const p of this.queue.splice(0)) this.send(p);
			} else if (type === 3) {
				// PUBLISH
				const qos = (head >> 1) & 3;
				const retained = !!(head & 1);
				const tlen = (body[0] << 8) | body[1];
				const topic = dec.decode(body.subarray(2, 2 + tlen));
				let p = 2 + tlen;
				if (qos > 0) {
					const pid = [body[p], body[p + 1]];
					p += 2;
					if (qos === 1) this.send(new Uint8Array([0x40, 2, ...pid])); // PUBACK
				}
				const payload = body.slice(p);
				for (const h of this.handlers) {
					if (matches(h.filter, topic)) {
						try {
							h.fn(topic, payload, retained);
						} catch (err) {
							console.error(err);
						}
					}
				}
			}
			// SUBACK, UNSUBACK and PINGRESP need nothing.
		}
		send(bytes) {
			if (this.state === "connected" && this.ws?.readyState === WebSocket.OPEN) {
				this.ws.send(bytes);
				return true;
			}
			return false;
		}
		nextId() {
			this.packetId = (this.packetId % 65535) + 1;
			return [this.packetId >> 8, this.packetId & 255];
		}
		subscribePacket(filters) {
			const body = [...this.nextId()];
			for (const f of filters) body.push(...str(f), 0);
			return packet(0x82, body);
		}
		// Listen on a topic filter; returns a function that stops listening.
		subscribe(filter, fn) {
			const h = { filter, fn };
			this.handlers.add(h);
			const n = this.subs.get(filter) || 0;
			this.subs.set(filter, n + 1);
			if (!n) this.send(this.subscribePacket([filter]));
			return () => {
				if (!this.handlers.delete(h)) return;
				const left = this.subs.get(filter) - 1;
				if (left > 0) return this.subs.set(filter, left);
				this.subs.delete(filter);
				this.send(packet(0xa2, [...this.nextId(), ...str(filter)]));
			};
		}
		// Publish (QoS 0). A retained message is kept by the broker and handed to later
		// subscribers; an empty retained message deletes it. Sent once connected if offline.
		publish(topic, payload, { retain = false } = {}) {
			const data = typeof payload === "string" ? enc.encode(payload) : payload;
			const p = packet(0x30 | (retain ? 1 : 0), concat(Uint8Array.from(str(topic)), data));
			if (!this.send(p)) this.queue.push(p);
		}
	}

	window.MqttClient = MqttClient;
})();
