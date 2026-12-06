import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_SETTINGS,
  clampMs,
  cleanHost,
  formatMs,
  loadSettings,
  saveSettings,
  type Settings,
} from "@/lib/acionador/settings";

export type FingerId = 0 | 1;

export type Command =
  | { op: "press"; id: FingerId; mode: "timed"; ms: number; home: true }
  | { op: "press"; id: FingerId; mode: "hold" }
  | { op: "release"; id: FingerId | "all" }
  | { op: "relay"; on: "toggle" };

export type BrokerState = "off" | "wait" | "on" | "error";
export type BoardState = "unknown" | "on" | "off";
export type RelayState = "unknown" | "on" | "off";
export type Pulse = "f0" | "f1" | "relay" | null;
export type BoardInfo = {
  ssid: string;
  ip: string;
  portal: boolean;
  relay: boolean;
  stroke: number | null;
  stepMs: number | null;
  safetyS: number | null;
  motors: [string, string];
};

export type LogLine = { id: number; t: string; text: string };

type LooseClient = {
  connected: boolean;
  on: (event: string, cb: (...args: unknown[]) => void) => void;
  subscribe: (topic: string) => void;
  publish: (
    topic: string,
    payload: string,
    options: { qos: 0; retain: false },
    cb?: (err?: Error | null) => void,
  ) => void;
  end: (force?: boolean) => void;
};

const TOPICS = ["acionador/online", "acionador/status"] as const;

function describe(cmd: Command): string {
  if (cmd.op === "press" && cmd.mode === "timed") {
    return `Dedo ${cmd.id + 1} · aperta, segura ${formatMs(cmd.ms)} e volta`;
  }
  if (cmd.op === "press") return `Segurar dedo ${cmd.id + 1}`;
  if (cmd.op === "release") {
    if (cmd.id === "all") return "Soltar os dois";
    return `Soltar dedo ${cmd.id + 1}`;
  }
  return "Relé · alternar";
}

function humanError(message: string, pass: string): string {
  let text = message;
  if (pass.length > 2) text = text.split(pass).join("••••");
  const folded = text.toLowerCase();
  if (
    folded.includes("not authorized") ||
    folded.includes("bad user name") ||
    folded.includes("banned")
  ) {
    return "Usuário ou senha recusados";
  }
  if (folded.includes("timeout")) return "O servidor não respondeu";
  if (
    folded.includes("enotfound") ||
    folded.includes("getaddrinfo") ||
    folded.includes("failed to connect")
  ) {
    return "Servidor não encontrado";
  }
  return text || "Erro de conexão";
}

function payloadText(buf: unknown): string {
  if (typeof buf === "string") return buf;
  if (buf instanceof Uint8Array) return new TextDecoder().decode(buf);
  return String(buf ?? "");
}

function readStatus(msg: string): BoardInfo | null {
  try {
    const parsed: unknown = JSON.parse(msg);
    if (!parsed || typeof parsed !== "object") return null;
    const bag = parsed as Record<string, unknown>;
    const jobs: [string, string] = ["—", "—"];
    if (Array.isArray(bag.motors)) {
      for (const item of bag.motors) {
        if (!item || typeof item !== "object") continue;
        const motor = item as Record<string, unknown>;
        const job = typeof motor.job === "string" ? motor.job : "";
        if ((motor.id === 0 || motor.id === 1) && job) jobs[motor.id] = job;
      }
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
      motors: jobs,
    };
  } catch {
    return null;
  }
}

function summarize(info: BoardInfo): string {
  const net = info.ssid || "sem wi-fi";
  const relay = info.relay ? "relé ligado" : "relé desligado";
  const portal = info.portal ? " · portal aberto" : "";
  return `${net} · dedo 1 ${info.motors[0]} · dedo 2 ${info.motors[1]} · ${relay}${portal}`;
}

export function useAcionador() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [broker, setBroker] = useState<BrokerState>("off");
  const [brokerLabel, setBrokerLabel] = useState("Desconectado");
  const [board, setBoard] = useState<BoardState>("unknown");
  const [relay, setRelay] = useState<RelayState>("unknown");
  const [boardInfo, setBoardInfo] = useState<BoardInfo | null>(null);
  const [hold, setHold] = useState<[boolean, boolean]>([false, false]);
  const [pulse, setPulse] = useState<Pulse>(null);
  const [log, setLog] = useState<LogLine[]>([]);
  const [last, setLast] = useState("");

  const settingsRef = useRef(settings);
  const clientRef = useRef<LooseClient | null>(null);
  const connectRef = useRef<() => void>(() => {});
  const genRef = useRef(0);
  const armRef = useRef<Command[] | null>(null);
  const dropRef = useRef(false);
  const holdRef = useRef<[boolean, boolean]>([false, false]);
  const faultRef = useRef("");
  const logId = useRef(0);
  const wakeRef = useRef<WakeLockSentinel | null>(null);
  const armedWake = useRef(false);
  const onlineRef = useRef<string | null>(null);
  const summaryRef = useRef<string | null>(null);
  const aliveRef = useRef(true);

  const pushLog = useCallback((text: string) => {
    const t = new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const id = ++logId.current;
    setLog((prev) => [{ id, t, text }, ...prev].slice(0, 40));
  }, []);

  const syncHold = useCallback((next: [boolean, boolean]) => {
    holdRef.current = next;
    setHold(next);
  }, []);

  const flash = useCallback((which: Exclude<Pulse, null>) => {
    setPulse(which);
    window.setTimeout(() => {
      setPulse((current) => (current === which ? null : current));
    }, 260);
  }, []);

  const keepAwake = useCallback(async () => {
    try {
      if (wakeRef.current) return;
      const lock = await navigator.wakeLock?.request("screen");
      if (!lock) return;
      wakeRef.current = lock;
      lock.addEventListener("release", () => {
        if (wakeRef.current === lock) wakeRef.current = null;
      });
    } catch {
      /* o aparelho pode recusar */
    }
  }, []);

  const applyLocal = useCallback(
    (cmd: Command) => {
      setLast(describe(cmd));
      if (cmd.op === "press" && cmd.mode === "hold") {
        const next: [boolean, boolean] = [holdRef.current[0], holdRef.current[1]];
        next[cmd.id] = true;
        syncHold(next);
        return;
      }
      if (cmd.op === "press" && cmd.mode === "timed") {
        const next: [boolean, boolean] = [holdRef.current[0], holdRef.current[1]];
        next[cmd.id] = false;
        syncHold(next);
        flash(cmd.id === 0 ? "f0" : "f1");
        return;
      }
      if (cmd.op === "release") {
        if (cmd.id === "all") syncHold([false, false]);
        else {
          const next: [boolean, boolean] = [holdRef.current[0], holdRef.current[1]];
          next[cmd.id] = false;
          syncHold(next);
        }
        return;
      }
      setRelay((current) => (current === "on" ? "off" : current === "off" ? "on" : "unknown"));
      flash("relay");
    },
    [flash, syncHold],
  );

  const wire = useCallback(
    (client: LooseClient, cmd: Command) => {
      client.publish("acionador/cmd", JSON.stringify(cmd), { qos: 0, retain: false }, (err) => {
        if (!aliveRef.current) return;
        if (err) pushLog(`Falha · ${err.message}`);
        else pushLog(`Enviado · ${describe(cmd)}`);
      });
    },
    [pushLog],
  );

  const sendMany = useCallback(
    (cmds: Command[], quiet = false) => {
      if (!quiet) {
        armedWake.current = true;
        void keepAwake();
        for (const cmd of cmds) applyLocal(cmd);
        if (cmds.some((cmd) => cmd.op === "press")) {
          try {
            navigator.vibrate?.(cmds.some((cmd) => cmd.op === "press" && cmd.mode === "hold") ? 16 : 8);
          } catch {
            /* ignore */
          }
        }
      }
      const client = clientRef.current;
      if (!client?.connected) {
        if (!armRef.current && !quiet) {
          pushLog("Sem conexão — o comando sai quando conectar.");
        }
        armRef.current = cmds;
        if (!client) connectRef.current();
        return;
      }
      armRef.current = null;
      for (const cmd of cmds) wire(client, cmd);
    },
    [applyLocal, keepAwake, pushLog, wire],
  );

  useEffect(() => {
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
      } catch {
        /* já fechado */
      }

      faultRef.current = "";
      setBroker("wait");
      setBrokerLabel("Conectando…");
      setBoard("unknown");
      onlineRef.current = null;

      const url = `wss://${host}:${port}/mqtt`;
      const pass = current.pass;

      void import("mqtt")
        .then((mod) => {
          if (!aliveRef.current || my !== genRef.current) return;
          const bag = mod as {
            connect?: (brokerUrl: string, opts: Record<string, unknown>) => LooseClient;
            default?: {
              connect?: (brokerUrl: string, opts: Record<string, unknown>) => LooseClient;
            };
          };
          const connectFn = bag.connect ?? bag.default?.connect;
          if (!connectFn) {
            setBroker("error");
            setBrokerLabel("MQTT indisponível");
            return;
          }

          let client: LooseClient;
          try {
            client = connectFn(url, {
              username: current.user,
              password: pass,
              clientId: `web-${Math.random().toString(16).slice(2, 10)}`,
              clean: true,
              reconnectPeriod: 4000,
              connectTimeout: 10000,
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
            } catch {
              /* ignore */
            }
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
              wire(client, { op: "release", id: "all" });
              pushLog("Soltei os dois ao reconectar.");
              return;
            }
            const pending = armRef.current;
            armRef.current = null;
            if (pending) {
              for (const cmd of pending) wire(client, cmd);
            }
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

          client.on("error", (...args: unknown[]) => {
            if (!aliveRef.current || my !== genRef.current) return;
            const raw = args[0];
            const message = raw instanceof Error ? raw.message : String(raw ?? "Erro");
            const nice = humanError(message, pass);
            if (faultRef.current !== nice) pushLog(nice);
            faultRef.current = nice;
            setBroker("error");
            setBrokerLabel(nice);
          });

          client.on("message", (...args: unknown[]) => {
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
        })
        .catch((err: unknown) => {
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
        if (holdRef.current[0] || holdRef.current[1]) {
          sendMany([{ op: "release", id: "all" }]);
        }
        return;
      }
      if (armedWake.current) void keepAwake();
    };

    const onBlur = () => {
      if (holdRef.current[0] || holdRef.current[1]) {
        sendMany([{ op: "release", id: "all" }]);
      }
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
      } catch {
        /* ignore */
      }
      clientRef.current = null;
      void wakeRef.current?.release();
    };
  }, [keepAwake, pushLog, sendMany, syncHold, wire]);

  const updateSettings = useCallback((partial: Partial<Settings>) => {
    setSettings((prev) => {
      const next: Settings = {
        ...prev,
        ...partial,
        ms: partial.ms === undefined ? prev.ms : clampMs(partial.ms),
      };
      settingsRef.current = next;
      saveSettings(next);
      return next;
    });
  }, []);

  const reconnect = useCallback(() => {
    connectRef.current();
  }, []);

  const pressTimed = useCallback(
    (id: FingerId) => {
      sendMany([
        { op: "press", id, mode: "timed", ms: clampMs(settingsRef.current.ms), home: true },
      ]);
    },
    [sendMany],
  );

  const holdDown = useCallback(
    (id: FingerId) => {
      if (holdRef.current[id]) return;
      sendMany([{ op: "press", id, mode: "hold" }]);
    },
    [sendMany],
  );

  const holdUp = useCallback(
    (id: FingerId) => {
      if (!holdRef.current[id]) return;
      sendMany([{ op: "release", id }]);
    },
    [sendMany],
  );

  const releaseAll = useCallback(() => {
    sendMany([{ op: "release", id: "all" }]);
  }, [sendMany]);

  const toggleRelay = useCallback(() => {
    sendMany([{ op: "relay", on: "toggle" }]);
  }, [sendMany]);

  return {
    settings,
    updateSettings,
    broker,
    brokerLabel,
    board,
    relay,
    boardInfo,
    hold,
    pulse,
    log,
    last,
    reconnect,
    pressTimed,
    holdDown,
    holdUp,
    releaseAll,
    toggleRelay,
  };
}
