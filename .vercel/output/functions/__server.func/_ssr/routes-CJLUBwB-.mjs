import { o as __toESM } from "../_runtime.mjs";
import { K as require_react, b as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { i as ChevronDown, n as Eye, r as EyeOff } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-CJLUBwB-.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var DEFAULT_SETTINGS = {
	host: "df6b1ebb.ala.us-east-1.emqxsl.com",
	port: "8084",
	user: "borgeseaguilar@gmail.com",
	pass: "@Borges-2026",
	ms: 800
};
var PRESETS = [
	200,
	500,
	800,
	1500,
	3e3
];
var KEY = "acionador.settings.v1";
function clampMs(value) {
	const n = typeof value === "number" ? value : Number(value);
	if (!Number.isFinite(n)) return DEFAULT_SETTINGS.ms;
	return Math.max(50, Math.min(15e3, Math.round(n)));
}
function cleanHost(host) {
	return host.trim().replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").replace(/\/.*$/, "").trim();
}
function formatMs(ms) {
	if (ms >= 1e3) {
		const seconds = ms / 1e3;
		return `${Number.isInteger(seconds) ? String(seconds) : seconds.toFixed(1).replace(".", ",")} s`;
	}
	return `${ms} ms`;
}
function presetLabel(ms) {
	if (ms >= 1e3) return formatMs(ms).replace(" ", "");
	return String(ms);
}
function loadSettings() {
	if (typeof window === "undefined") return DEFAULT_SETTINGS;
	try {
		const raw = localStorage.getItem(KEY);
		if (!raw) return DEFAULT_SETTINGS;
		const parsed = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object") return DEFAULT_SETTINGS;
		const bag = parsed;
		return {
			host: typeof bag.host === "string" && bag.host.trim() ? bag.host : DEFAULT_SETTINGS.host,
			port: typeof bag.port === "string" && bag.port.trim() ? bag.port : DEFAULT_SETTINGS.port,
			user: typeof bag.user === "string" ? bag.user : DEFAULT_SETTINGS.user,
			pass: typeof bag.pass === "string" ? bag.pass : DEFAULT_SETTINGS.pass,
			ms: clampMs(bag.ms)
		};
	} catch {
		return DEFAULT_SETTINGS;
	}
}
function saveSettings(settings) {
	if (typeof window === "undefined") return;
	localStorage.setItem(KEY, JSON.stringify(settings));
}
var TOPICS = ["acionador/online", "acionador/status"];
function describe(cmd) {
	if (cmd.op === "press" && cmd.mode === "timed") return `Dedo ${cmd.id + 1} · aperta, segura ${formatMs(cmd.ms)} e volta`;
	if (cmd.op === "press") return `Segurar dedo ${cmd.id + 1}`;
	if (cmd.op === "release") {
		if (cmd.id === "all") return "Soltar os dois";
		return `Soltar dedo ${cmd.id + 1}`;
	}
	return "Relé · alternar";
}
function humanError(message, pass) {
	let text = message;
	if (pass.length > 2) text = text.split(pass).join("••••");
	const folded = text.toLowerCase();
	if (folded.includes("not authorized") || folded.includes("bad user name") || folded.includes("banned")) return "Usuário ou senha recusados";
	if (folded.includes("timeout")) return "O servidor não respondeu";
	if (folded.includes("enotfound") || folded.includes("getaddrinfo") || folded.includes("failed to connect")) return "Servidor não encontrado";
	return text || "Erro de conexão";
}
function payloadText(buf) {
	if (typeof buf === "string") return buf;
	if (buf instanceof Uint8Array) return new TextDecoder().decode(buf);
	return String(buf ?? "");
}
function readStatus(msg) {
	try {
		const parsed = JSON.parse(msg);
		if (!parsed || typeof parsed !== "object") return null;
		const bag = parsed;
		const jobs = ["—", "—"];
		if (Array.isArray(bag.motors)) for (const item of bag.motors) {
			if (!item || typeof item !== "object") continue;
			const motor = item;
			const job = typeof motor.job === "string" ? motor.job : "";
			if ((motor.id === 0 || motor.id === 1) && job) jobs[motor.id] = job;
		}
		const relay = bag.relay;
		return {
			ssid: typeof bag.ssid === "string" ? bag.ssid : "",
			ip: typeof bag.ip === "string" ? bag.ip : "",
			portal: bag.portal === true,
			relay: relay === true || relay === 1 || relay === "1" || relay === "on",
			stroke: typeof bag.stroke === "number" ? bag.stroke : null,
			stepMs: typeof bag.stepMs === "number" ? bag.stepMs : null,
			safetyS: typeof bag.safetyS === "number" ? bag.safetyS : null,
			motors: jobs
		};
	} catch {
		return null;
	}
}
function summarize(info) {
	const net = info.ssid || "sem wi-fi";
	const relay = info.relay ? "relé ligado" : "relé desligado";
	const portal = info.portal ? " · portal aberto" : "";
	return `${net} · dedo 1 ${info.motors[0]} · dedo 2 ${info.motors[1]} · ${relay}${portal}`;
}
function useAcionador() {
	const [settings, setSettings] = (0, import_react.useState)(DEFAULT_SETTINGS);
	const [broker, setBroker] = (0, import_react.useState)("off");
	const [brokerLabel, setBrokerLabel] = (0, import_react.useState)("Desconectado");
	const [board, setBoard] = (0, import_react.useState)("unknown");
	const [relay, setRelay] = (0, import_react.useState)("unknown");
	const [boardInfo, setBoardInfo] = (0, import_react.useState)(null);
	const [hold, setHold] = (0, import_react.useState)([false, false]);
	const [pulse, setPulse] = (0, import_react.useState)(null);
	const [log, setLog] = (0, import_react.useState)([]);
	const [last, setLast] = (0, import_react.useState)("");
	const settingsRef = (0, import_react.useRef)(settings);
	const clientRef = (0, import_react.useRef)(null);
	const connectRef = (0, import_react.useRef)(() => {});
	const genRef = (0, import_react.useRef)(0);
	const armRef = (0, import_react.useRef)(null);
	const dropRef = (0, import_react.useRef)(false);
	const holdRef = (0, import_react.useRef)([false, false]);
	const faultRef = (0, import_react.useRef)("");
	const logId = (0, import_react.useRef)(0);
	const wakeRef = (0, import_react.useRef)(null);
	const armedWake = (0, import_react.useRef)(false);
	const onlineRef = (0, import_react.useRef)(null);
	const summaryRef = (0, import_react.useRef)(null);
	const aliveRef = (0, import_react.useRef)(true);
	const pushLog = (0, import_react.useCallback)((text) => {
		const t = (/* @__PURE__ */ new Date()).toLocaleTimeString("pt-BR", {
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit"
		});
		const id = ++logId.current;
		setLog((prev) => [{
			id,
			t,
			text
		}, ...prev].slice(0, 40));
	}, []);
	const syncHold = (0, import_react.useCallback)((next) => {
		holdRef.current = next;
		setHold(next);
	}, []);
	const flash = (0, import_react.useCallback)((which) => {
		setPulse(which);
		window.setTimeout(() => {
			setPulse((current) => current === which ? null : current);
		}, 260);
	}, []);
	const keepAwake = (0, import_react.useCallback)(async () => {
		try {
			if (wakeRef.current) return;
			const lock = await navigator.wakeLock?.request("screen");
			if (!lock) return;
			wakeRef.current = lock;
			lock.addEventListener("release", () => {
				if (wakeRef.current === lock) wakeRef.current = null;
			});
		} catch {}
	}, []);
	const applyLocal = (0, import_react.useCallback)((cmd) => {
		setLast(describe(cmd));
		if (cmd.op === "press" && cmd.mode === "hold") {
			const next = [holdRef.current[0], holdRef.current[1]];
			next[cmd.id] = true;
			syncHold(next);
			return;
		}
		if (cmd.op === "press" && cmd.mode === "timed") {
			const next = [holdRef.current[0], holdRef.current[1]];
			next[cmd.id] = false;
			syncHold(next);
			flash(cmd.id === 0 ? "f0" : "f1");
			return;
		}
		if (cmd.op === "release") {
			if (cmd.id === "all") syncHold([false, false]);
			else {
				const next = [holdRef.current[0], holdRef.current[1]];
				next[cmd.id] = false;
				syncHold(next);
			}
			return;
		}
		setRelay((current) => current === "on" ? "off" : current === "off" ? "on" : "unknown");
		flash("relay");
	}, [flash, syncHold]);
	const wire = (0, import_react.useCallback)((client, cmd) => {
		client.publish("acionador/cmd", JSON.stringify(cmd), {
			qos: 0,
			retain: false
		}, (err) => {
			if (!aliveRef.current) return;
			if (err) pushLog(`Falha · ${err.message}`);
			else pushLog(`Enviado · ${describe(cmd)}`);
		});
	}, [pushLog]);
	const sendMany = (0, import_react.useCallback)((cmds, quiet = false) => {
		if (!quiet) {
			armedWake.current = true;
			keepAwake();
			for (const cmd of cmds) applyLocal(cmd);
			if (cmds.some((cmd) => cmd.op === "press")) try {
				navigator.vibrate?.(cmds.some((cmd) => cmd.op === "press" && cmd.mode === "hold") ? 16 : 8);
			} catch {}
		}
		const client = clientRef.current;
		if (!client?.connected) {
			if (!armRef.current && !quiet) pushLog("Sem conexão — o comando sai quando conectar.");
			armRef.current = cmds;
			if (!client) connectRef.current();
			return;
		}
		armRef.current = null;
		for (const cmd of cmds) wire(client, cmd);
	}, [
		applyLocal,
		keepAwake,
		pushLog,
		wire
	]);
	(0, import_react.useEffect)(() => {
		aliveRef.current = true;
		const saved = loadSettings();
		settingsRef.current = saved;
		setSettings(saved);
		const start = () => {
			const current = settingsRef.current;
			const host = cleanHost(current.host);
			const port = current.port.trim() || "8084";
			if (!host || !/^\d+$/.test(port)) {
				setBroker("error");
				setBrokerLabel("Host ou porta inválidos");
				return;
			}
			if (holdRef.current[0] || holdRef.current[1]) {
				dropRef.current = true;
				syncHold([false, false]);
			}
			const my = ++genRef.current;
			const prev = clientRef.current;
			clientRef.current = null;
			try {
				prev?.end(true);
			} catch {}
			faultRef.current = "";
			setBroker("wait");
			setBrokerLabel("Conectando…");
			setBoard("unknown");
			onlineRef.current = null;
			const url = `wss://${host}:${port}/mqtt`;
			const pass = current.pass;
			import("../_libs/mqtt.mjs").then((n) => /* @__PURE__ */ __toESM(n.t())).then((mod) => {
				if (!aliveRef.current || my !== genRef.current) return;
				const bag = mod;
				const connectFn = bag.connect ?? bag.default?.connect;
				if (!connectFn) {
					setBroker("error");
					setBrokerLabel("MQTT indisponível");
					return;
				}
				let client;
				try {
					client = connectFn(url, {
						username: current.user,
						password: pass,
						clientId: `web-${Math.random().toString(16).slice(2, 10)}`,
						clean: true,
						reconnectPeriod: 4e3,
						connectTimeout: 1e4
					});
				} catch (err) {
					setBroker("error");
					setBrokerLabel("Erro ao iniciar");
					pushLog(err instanceof Error ? err.message : "Erro ao iniciar");
					return;
				}
				if (!aliveRef.current || my !== genRef.current) {
					try {
						client.end(true);
					} catch {}
					return;
				}
				clientRef.current = client;
				client.on("connect", () => {
					if (!aliveRef.current || my !== genRef.current) return;
					faultRef.current = "";
					setBroker("on");
					setBrokerLabel("Servidor conectado");
					for (const topic of TOPICS) client.subscribe(topic);
					if (dropRef.current) {
						dropRef.current = false;
						armRef.current = null;
						wire(client, {
							op: "release",
							id: "all"
						});
						pushLog("Soltei os dois ao reconectar.");
						return;
					}
					const pending = armRef.current;
					armRef.current = null;
					if (pending) for (const cmd of pending) wire(client, cmd);
				});
				client.on("reconnect", () => {
					if (!aliveRef.current || my !== genRef.current) return;
					faultRef.current = "";
					setBroker("wait");
					setBrokerLabel("Reconectando…");
				});
				client.on("close", () => {
					if (!aliveRef.current || my !== genRef.current) return;
					if (holdRef.current[0] || holdRef.current[1]) {
						dropRef.current = true;
						syncHold([false, false]);
						pushLog("A conexão caiu no aperto. Solto ao reconectar.");
					}
					if (!faultRef.current) {
						setBroker("off");
						setBrokerLabel("Desconectado");
					}
				});
				client.on("error", (...args) => {
					if (!aliveRef.current || my !== genRef.current) return;
					const raw = args[0];
					const nice = humanError(raw instanceof Error ? raw.message : String(raw ?? "Erro"), pass);
					if (faultRef.current !== nice) pushLog(nice);
					faultRef.current = nice;
					setBroker("error");
					setBrokerLabel(nice);
				});
				client.on("message", (...args) => {
					if (!aliveRef.current || my !== genRef.current) return;
					const topic = String(args[0] ?? "");
					const msg = payloadText(args[1]);
					if (topic === "acionador/online") {
						const on = msg === "1";
						setBoard(on ? "on" : "off");
						if (onlineRef.current !== msg) {
							onlineRef.current = msg;
							pushLog(on ? "Placa no ar" : "Placa offline");
						}
						return;
					}
					const relayBit = readStatus(msg);
					if (!relayBit) {
						pushLog(`Estado · ${msg.slice(0, 140)}`);
						return;
					}
					setRelay(relayBit.relay ? "on" : "off");
					const summary = summarize(relayBit);
					if (summaryRef.current === summary) return;
					summaryRef.current = summary;
					setBoardInfo(relayBit);
					pushLog(summary);
				});
			}).catch((err) => {
				if (!aliveRef.current || my !== genRef.current) return;
				setBroker("error");
				setBrokerLabel("Não foi possível conectar");
				pushLog(err instanceof Error ? err.message : "Falha ao carregar MQTT");
			});
		};
		connectRef.current = start;
		start();
		const onVis = () => {
			if (document.visibilityState === "hidden") {
				if (holdRef.current[0] || holdRef.current[1]) sendMany([{
					op: "release",
					id: "all"
				}]);
				return;
			}
			if (armedWake.current) keepAwake();
		};
		const onBlur = () => {
			if (holdRef.current[0] || holdRef.current[1]) sendMany([{
				op: "release",
				id: "all"
			}]);
		};
		document.addEventListener("visibilitychange", onVis);
		window.addEventListener("blur", onBlur);
		return () => {
			aliveRef.current = false;
			genRef.current += 1;
			document.removeEventListener("visibilitychange", onVis);
			window.removeEventListener("blur", onBlur);
			try {
				clientRef.current?.end(true);
			} catch {}
			clientRef.current = null;
			wakeRef.current?.release();
		};
	}, [
		keepAwake,
		pushLog,
		sendMany,
		syncHold,
		wire
	]);
	return {
		settings,
		updateSettings: (0, import_react.useCallback)((partial) => {
			setSettings((prev) => {
				const next = {
					...prev,
					...partial,
					ms: partial.ms === void 0 ? prev.ms : clampMs(partial.ms)
				};
				settingsRef.current = next;
				saveSettings(next);
				return next;
			});
		}, []),
		broker,
		brokerLabel,
		board,
		relay,
		boardInfo,
		hold,
		pulse,
		log,
		last,
		reconnect: (0, import_react.useCallback)(() => {
			connectRef.current();
		}, []),
		pressTimed: (0, import_react.useCallback)((id) => {
			sendMany([{
				op: "press",
				id,
				mode: "timed",
				ms: clampMs(settingsRef.current.ms),
				home: true
			}]);
		}, [sendMany]),
		holdDown: (0, import_react.useCallback)((id) => {
			if (holdRef.current[id]) return;
			sendMany([{
				op: "press",
				id,
				mode: "hold"
			}]);
		}, [sendMany]),
		holdUp: (0, import_react.useCallback)((id) => {
			if (!holdRef.current[id]) return;
			sendMany([{
				op: "release",
				id
			}]);
		}, [sendMany]),
		releaseAll: (0, import_react.useCallback)(() => {
			sendMany([{
				op: "release",
				id: "all"
			}]);
		}, [sendMany]),
		toggleRelay: (0, import_react.useCallback)(() => {
			sendMany([{
				op: "relay",
				on: "toggle"
			}]);
		}, [sendMany])
	};
}
function Remote() {
	const remote = useAcionador();
	const [connOpen, setConnOpen] = (0, import_react.useState)(false);
	const [logOpen, setLogOpen] = (0, import_react.useState)(false);
	const [showPass, setShowPass] = (0, import_react.useState)(false);
	const holding = remote.hold[0] || remote.hold[1];
	const host = cleanHost(remote.settings.host);
	const port = remote.settings.port.trim() || "8084";
	const url = host ? `wss://${host}:${port}/mqtt` : "Endereço incompleto";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "page",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "mast",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs font-semibold tracking-widest text-brass",
					children: "MQTT"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display mt-2 text-4xl leading-none lg:mt-3 lg:text-6xl",
					children: "Acionador"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-pretty text-sm text-muted lg:hidden",
					children: "Comandos de qualquer lugar, via MQTT"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 hidden max-w-md text-pretty text-lg text-muted lg:block",
					children: "O dedo vai até a botoeira, segura o tempo escolhido e o motor volta à origem."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
					className: "mt-8 hidden max-w-md space-y-4 text-sm lg:block",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-display text-brass",
								children: "01"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Apertar avança o curso, segura e recua sozinho." })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-display text-brass",
								children: "02"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Segurar deixa o dedo na botoeira até você soltar — aí ele volta." })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-display text-brass",
								children: "03"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Se a tela apagar ou a rede cair, os dois soltam e voltam." })]
						})
					]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "deck mt-5 lg:mt-0",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "chip-row mb-3",
					role: "status",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "chip",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: dotClass(remote.broker) }), remote.brokerLabel]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "chip",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: boardDot(remote.board) }), remote.board === "on" ? "Placa no ar" : remote.board === "off" ? "Placa offline" : "Placa sem sinal"]
						}),
						remote.broker !== "on" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "linkish",
							onClick: remote.reconnect,
							children: "Conectar"
						}) : null
					]
				}),
				remote.boardInfo ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mb-1 text-sm text-pretty text-paper",
					children: [
						remote.boardInfo.ssid || "Sem wi-fi",
						" · ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MotorWord, {
							n: 1,
							job: remote.boardInfo.motors[0]
						}),
						" · ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MotorWord, {
							n: 2,
							job: remote.boardInfo.motors[1]
						})
					]
				}) : null,
				remote.boardInfo?.portal ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mb-1 text-sm text-brass",
					children: "Portal da placa está aberto."
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mb-4 min-h-6 text-sm text-pretty text-muted",
					"aria-live": "polite",
					children: remote.last ? `Último · ${remote.last}` : "Nenhum comando ainda"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FingerButton, {
							id: 0,
							ms: remote.settings.ms,
							hot: remote.pulse === "f0",
							onFire: () => remote.pressTimed(0)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FingerButton, {
							id: 1,
							ms: remote.settings.ms,
							hot: remote.pulse === "f1",
							onFire: () => remote.pressTimed(1)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HoldButton, {
							id: 0,
							hot: remote.hold[0],
							onDown: () => remote.holdDown(0),
							onUp: () => remote.holdUp(0)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HoldButton, {
							id: 1,
							hot: remote.hold[1],
							onDown: () => remote.holdDown(1),
							onUp: () => remote.holdUp(1)
						})
					]
				}),
				remote.boardInfo?.safetyS != null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-3 text-center text-xs text-pretty text-muted",
					children: [
						"A placa solta sozinha em ",
						remote.boardInfo.safetyS,
						" s."
					]
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 grid grid-cols-2 gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "pad pad-ghost pad-stop",
						"data-hot": holding ? "true" : "false",
						onClick: remote.releaseAll,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "pad-kicker",
							children: holding ? "Agora" : "Segurança"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "pad-name",
							children: "Soltar os dois"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "pad pad-ghost pad-relay",
						"data-on": remote.relay === "on" ? "true" : "false",
						"data-hot": remote.pulse === "relay" ? "true" : "false",
						onClick: remote.toggleRelay,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "pad-kicker",
							children: "Relé"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "pad-name",
							children: remote.relay === "on" ? "Ligado" : remote.relay === "off" ? "Desligado" : "Alternar"
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "section",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 flex items-end justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "lbl mt-0",
								htmlFor: "ms",
								children: "Tempo na botoeira"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "ms",
								className: "ms",
								type: "number",
								inputMode: "numeric",
								min: 50,
								max: 15e3,
								value: remote.settings.ms,
								onChange: (event) => {
									const next = Number(event.target.value);
									if (Number.isFinite(next)) remote.updateSettings({ ms: next });
								}
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: "dial",
							type: "range",
							min: 50,
							max: 15e3,
							step: 50,
							"aria-label": "Tempo na botoeira",
							value: remote.settings.ms,
							onChange: (event) => remote.updateSettings({ ms: Number(event.target.value) })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-5 gap-2",
							children: PRESETS.map((ms) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "preset",
								"data-on": remote.settings.ms === ms ? "true" : "false",
								onClick: () => remote.updateSettings({ ms }),
								children: presetLabel(ms)
							}, ms))
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "section",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "disc",
						"aria-expanded": connOpen,
						onClick: () => setConnOpen((open) => !open),
						children: [
							"Conexão",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-medium text-muted",
								children: remote.broker === "on" ? "online" : remote.broker === "wait" ? "conectando" : remote.broker === "error" ? "erro" : "offline"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
								className: connOpen ? "chev chev-open" : "chev",
								"aria-hidden": "true"
							})
						]
					}), connOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: (event) => {
							event.preventDefault();
							remote.reconnect();
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								id: "host",
								label: "Host",
								value: remote.settings.host,
								autoComplete: "off",
								onChange: (host) => remote.updateSettings({ host })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								id: "port",
								label: "Porta WebSocket (TLS)",
								value: remote.settings.port,
								inputMode: "numeric",
								onChange: (port) => remote.updateSettings({ port })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								id: "user",
								label: "Usuário",
								value: remote.settings.user,
								autoComplete: "username",
								onChange: (user) => remote.updateSettings({ user })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "lbl",
								htmlFor: "pass",
								children: "Senha"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pass-wrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "pass",
									className: "field field-pass",
									type: showPass ? "text" : "password",
									autoComplete: "current-password",
									value: remote.settings.pass,
									onChange: (event) => remote.updateSettings({ pass: event.target.value })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "eye",
									"aria-label": showPass ? "Ocultar senha" : "Mostrar senha",
									onClick: () => setShowPass((open) => !open),
									children: showPass ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "size-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "size-5" })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-3 break-all text-xs text-muted",
								children: url
							}),
							remote.boardInfo ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-2 text-pretty text-xs text-muted",
								children: [
									"Placa ",
									remote.boardInfo.ip || "sem IP",
									remote.boardInfo.stroke != null ? ` · curso ${remote.boardInfo.stroke}` : "",
									remote.boardInfo.stepMs != null ? ` · passo ${remote.boardInfo.stepMs} ms` : ""
								]
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 text-pretty text-xs text-muted",
								children: "A senha fica salva neste aparelho. Se publicar o link, troque a senha do broker."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "pad pad-primary pad-compact",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "pad-name",
									children: "Salvar e conectar"
								})
							})
						]
					}) : null]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "section",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "disc",
						"aria-expanded": logOpen,
						onClick: () => setLogOpen((open) => !open),
						children: ["Registro", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
							className: logOpen ? "chev chev-open" : "chev",
							"aria-hidden": "true"
						})]
					}), logOpen ? remote.log.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "pb-1 text-sm text-muted",
						children: "Nada enviado ainda."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "space-y-1 pb-1",
						children: remote.log.map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex gap-3 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "shrink-0 tabular-nums text-muted",
								children: line.t
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "min-w-0 break-words text-paper",
								children: line.text
							})]
						}, line.id))
					}) : null]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-pretty text-xs text-muted",
					children: "No iPhone: Safari → Compartilhar → Adicionar à Tela de Início."
				})
			]
		})]
	});
}
function MotorWord({ n, job }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: job !== "parado" && job !== "—" ? "text-brass" : void 0,
		children: [
			"dedo ",
			n,
			" ",
			job
		]
	});
}
function dotClass(broker) {
	if (broker === "on") return "dot dot-on";
	if (broker === "wait") return "dot dot-wait";
	return "dot";
}
function boardDot(board) {
	if (board === "on") return "dot dot-on";
	if (board === "unknown") return "dot dot-idle";
	return "dot";
}
function FingerButton({ id, ms, hot, onFire }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		className: "pad pad-primary",
		"data-hot": hot ? "true" : "false",
		onClick: onFire,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "pad-kicker",
				children: "Aperta e volta"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "pad-title",
				children: ["Dedo ", id + 1]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "pad-meta tabular-nums",
				children: ["segura ", formatMs(ms)]
			})
		]
	});
}
function HoldButton({ id, hot, onDown, onUp }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		className: "pad pad-hold",
		"data-hot": hot ? "true" : "false",
		"aria-pressed": hot,
		onContextMenu: (event) => event.preventDefault(),
		onPointerDown: (event) => {
			if (event.pointerType === "mouse" && event.button !== 0) return;
			event.preventDefault();
			event.currentTarget.setPointerCapture(event.pointerId);
			onDown();
		},
		onPointerUp: (event) => {
			event.preventDefault();
			onUp();
		},
		onPointerCancel: onUp,
		onLostPointerCapture: onUp,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "pad-kicker",
				children: hot ? "Segurando" : "Segure"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "pad-title",
				children: ["Dedo ", id + 1]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "pad-meta",
				children: hot ? "Na botoeira" : "Solte para voltar"
			})
		]
	});
}
function Field({ id, label, value, onChange, autoComplete, inputMode }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
		className: "lbl",
		htmlFor: id,
		children: label
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
		id,
		className: "field",
		value,
		autoComplete,
		inputMode,
		onChange: (event) => onChange(event.target.value)
	})] });
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Remote, {});
}
//#endregion
export { Home as component };
