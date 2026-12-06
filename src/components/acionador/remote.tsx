import { ChevronDown, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import {
  PRESETS,
  cleanHost,
  formatMs,
  presetLabel,
} from "@/lib/acionador/settings";
import { useAcionador, type FingerId } from "@/lib/acionador/use-acionador";

export function Remote() {
  const remote = useAcionador();
  const [connOpen, setConnOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const holding = remote.hold[0] || remote.hold[1];

  const host = cleanHost(remote.settings.host);
  const port = remote.settings.port.trim() || "8084";
  const url = host ? `wss://${host}:${port}/mqtt` : "Endereço incompleto";

  return (
    <div className="page">
      <header className="mast">
        <p className="text-xs font-semibold tracking-widest text-brass">MQTT</p>
        <h1 className="font-display mt-2 text-4xl leading-none lg:mt-3 lg:text-6xl">Acionador</h1>
        <p className="mt-2 text-pretty text-sm text-muted lg:hidden">
          Comandos de qualquer lugar, via MQTT
        </p>
        <p className="mt-4 hidden max-w-md text-pretty text-lg text-muted lg:block">
          O dedo vai até a botoeira, segura o tempo escolhido e o motor volta à origem.
        </p>
        <ol className="mt-8 hidden max-w-md space-y-4 text-sm lg:block">
          <li className="flex gap-4">
            <span className="font-display text-brass">01</span>
            <span>Apertar avança o curso, segura e recua sozinho.</span>
          </li>
          <li className="flex gap-4">
            <span className="font-display text-brass">02</span>
            <span>Segurar deixa o dedo na botoeira até você soltar — aí ele volta.</span>
          </li>
          <li className="flex gap-4">
            <span className="font-display text-brass">03</span>
            <span>Se a tela apagar ou a rede cair, os dois soltam e voltam.</span>
          </li>
        </ol>
      </header>

      <div className="deck mt-5 lg:mt-0">
        <div className="chip-row mb-3" role="status">
          <span className="chip">
            <span className={dotClass(remote.broker)} />
            {remote.brokerLabel}
          </span>
          <span className="chip">
            <span className={boardDot(remote.board)} />
            {remote.board === "on"
              ? "Placa no ar"
              : remote.board === "off"
                ? "Placa offline"
                : "Placa sem sinal"}
          </span>
          {remote.broker !== "on" ? (
            <button type="button" className="linkish" onClick={remote.reconnect}>
              Conectar
            </button>
          ) : null}
        </div>

        {remote.boardInfo ? (
          <p className="mb-1 text-sm text-pretty text-paper">
            {remote.boardInfo.ssid || "Sem wi-fi"}
            {" · "}
            <MotorWord n={1} job={remote.boardInfo.motors[0]} />
            {" · "}
            <MotorWord n={2} job={remote.boardInfo.motors[1]} />
          </p>
        ) : null}
        {remote.boardInfo?.portal ? (
          <p className="mb-1 text-sm text-brass">Portal da placa está aberto.</p>
        ) : null}

        <p className="mb-4 min-h-6 text-sm text-pretty text-muted" aria-live="polite">
          {remote.last ? `Último · ${remote.last}` : "Nenhum comando ainda"}
        </p>

        <div className="grid grid-cols-2 gap-3">
          <FingerButton
            id={0}
            ms={remote.settings.ms}
            hot={remote.pulse === "f0"}
            onFire={() => remote.pressTimed(0)}
          />
          <FingerButton
            id={1}
            ms={remote.settings.ms}
            hot={remote.pulse === "f1"}
            onFire={() => remote.pressTimed(1)}
          />
          <HoldButton
            id={0}
            hot={remote.hold[0]}
            onDown={() => remote.holdDown(0)}
            onUp={() => remote.holdUp(0)}
          />
          <HoldButton
            id={1}
            hot={remote.hold[1]}
            onDown={() => remote.holdDown(1)}
            onUp={() => remote.holdUp(1)}
          />
        </div>

        {remote.boardInfo?.safetyS != null ? (
          <p className="mt-3 text-center text-xs text-pretty text-muted">
            A placa solta sozinha em {remote.boardInfo.safetyS} s.
          </p>
        ) : null}

        <div className="mt-3 grid grid-cols-2 gap-3">
          <button
            type="button"
            className="pad pad-ghost pad-stop"
            data-hot={holding ? "true" : "false"}
            onClick={remote.releaseAll}
          >
            <span className="pad-kicker">{holding ? "Agora" : "Segurança"}</span>
            <span className="pad-name">Soltar os dois</span>
          </button>
          <button
            type="button"
            className="pad pad-ghost pad-relay"
            data-on={remote.relay === "on" ? "true" : "false"}
            data-hot={remote.pulse === "relay" ? "true" : "false"}
            onClick={remote.toggleRelay}
          >
            <span className="pad-kicker">Relé</span>
            <span className="pad-name">
              {remote.relay === "on" ? "Ligado" : remote.relay === "off" ? "Desligado" : "Alternar"}
            </span>
          </button>
        </div>

        <section className="section">
          <div className="mt-2 flex items-end justify-between gap-3">
            <label className="lbl mt-0" htmlFor="ms">
              Tempo na botoeira
            </label>
            <input
              id="ms"
              className="ms"
              type="number"
              inputMode="numeric"
              min={50}
              max={15000}
              value={remote.settings.ms}
              onChange={(event) => {
                const next = Number(event.target.value);
                if (Number.isFinite(next)) remote.updateSettings({ ms: next });
              }}
            />
          </div>
          <input
            className="dial"
            type="range"
            min={50}
            max={15000}
            step={50}
            aria-label="Tempo na botoeira"
            value={remote.settings.ms}
            onChange={(event) => remote.updateSettings({ ms: Number(event.target.value) })}
          />
          <div className="grid grid-cols-5 gap-2">
            {PRESETS.map((ms) => (
              <button
                key={ms}
                type="button"
                className="preset"
                data-on={remote.settings.ms === ms ? "true" : "false"}
                onClick={() => remote.updateSettings({ ms })}
              >
                {presetLabel(ms)}
              </button>
            ))}
          </div>
        </section>

        <section className="section">
          <button
            type="button"
            className="disc"
            aria-expanded={connOpen}
            onClick={() => setConnOpen((open) => !open)}
          >
            Conexão
            <span className="text-sm font-medium text-muted">
              {remote.broker === "on"
                ? "online"
                : remote.broker === "wait"
                  ? "conectando"
                  : remote.broker === "error"
                    ? "erro"
                    : "offline"}
            </span>
            <ChevronDown className={connOpen ? "chev chev-open" : "chev"} aria-hidden="true" />
          </button>
          {connOpen ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                remote.reconnect();
              }}
            >
              <Field
                id="host"
                label="Host"
                value={remote.settings.host}
                autoComplete="off"
                onChange={(host) => remote.updateSettings({ host })}
              />
              <Field
                id="port"
                label="Porta WebSocket (TLS)"
                value={remote.settings.port}
                inputMode="numeric"
                onChange={(port) => remote.updateSettings({ port })}
              />
              <Field
                id="user"
                label="Usuário"
                value={remote.settings.user}
                autoComplete="username"
                onChange={(user) => remote.updateSettings({ user })}
              />
              <label className="lbl" htmlFor="pass">
                Senha
              </label>
              <div className="pass-wrap">
                <input
                  id="pass"
                  className="field field-pass"
                  type={showPass ? "text" : "password"}
                  autoComplete="current-password"
                  value={remote.settings.pass}
                  onChange={(event) => remote.updateSettings({ pass: event.target.value })}
                />
                <button
                  type="button"
                  className="eye"
                  aria-label={showPass ? "Ocultar senha" : "Mostrar senha"}
                  onClick={() => setShowPass((open) => !open)}
                >
                  {showPass ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
              <p className="mt-3 break-all text-xs text-muted">{url}</p>
              {remote.boardInfo ? (
                <p className="mt-2 text-pretty text-xs text-muted">
                  Placa {remote.boardInfo.ip || "sem IP"}
                  {remote.boardInfo.stroke != null ? ` · curso ${remote.boardInfo.stroke}` : ""}
                  {remote.boardInfo.stepMs != null ? ` · passo ${remote.boardInfo.stepMs} ms` : ""}
                </p>
              ) : null}
              <p className="mt-2 text-pretty text-xs text-muted">
                A senha fica salva neste aparelho. Se publicar o link, troque a senha do broker.
              </p>
              <button type="submit" className="pad pad-primary pad-compact">
                <span className="pad-name">Salvar e conectar</span>
              </button>
            </form>
          ) : null}
        </section>

        <section className="section">
          <button
            type="button"
            className="disc"
            aria-expanded={logOpen}
            onClick={() => setLogOpen((open) => !open)}
          >
            Registro
            <ChevronDown className={logOpen ? "chev chev-open" : "chev"} aria-hidden="true" />
          </button>
          {logOpen ? (
            remote.log.length === 0 ? (
              <p className="pb-1 text-sm text-muted">Nada enviado ainda.</p>
            ) : (
              <ul className="space-y-1 pb-1">
                {remote.log.map((line) => (
                  <li key={line.id} className="flex gap-3 text-xs">
                    <span className="shrink-0 tabular-nums text-muted">{line.t}</span>
                    <span className="min-w-0 break-words text-paper">{line.text}</span>
                  </li>
                ))}
              </ul>
            )
          ) : null}
        </section>

        <p className="mt-4 text-pretty text-xs text-muted">
          No iPhone: Safari → Compartilhar → Adicionar à Tela de Início.
        </p>
      </div>
    </div>
  );
}

function MotorWord({ n, job }: { n: number; job: string }) {
  const moving = job !== "parado" && job !== "—";
  return (
    <span className={moving ? "text-brass" : undefined}>
      dedo {n} {job}
    </span>
  );
}

function dotClass(broker: "off" | "wait" | "on" | "error"): string {
  if (broker === "on") return "dot dot-on";
  if (broker === "wait") return "dot dot-wait";
  return "dot";
}

function boardDot(board: "unknown" | "on" | "off"): string {
  if (board === "on") return "dot dot-on";
  if (board === "unknown") return "dot dot-idle";
  return "dot";
}

function FingerButton({
  id,
  ms,
  hot,
  onFire,
}: {
  id: FingerId;
  ms: number;
  hot: boolean;
  onFire: () => void;
}) {
  return (
    <button type="button" className="pad pad-primary" data-hot={hot ? "true" : "false"} onClick={onFire}>
      <span className="pad-kicker">Aperta e volta</span>
      <span className="pad-title">Dedo {id + 1}</span>
      <span className="pad-meta tabular-nums">segura {formatMs(ms)}</span>
    </button>
  );
}

function HoldButton({
  id,
  hot,
  onDown,
  onUp,
}: {
  id: FingerId;
  hot: boolean;
  onDown: () => void;
  onUp: () => void;
}) {
  return (
    <button
      type="button"
      className="pad pad-hold"
      data-hot={hot ? "true" : "false"}
      aria-pressed={hot}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        onDown();
      }}
      onPointerUp={(event) => {
        event.preventDefault();
        onUp();
      }}
      onPointerCancel={onUp}
      onLostPointerCapture={onUp}
    >
      <span className="pad-kicker">{hot ? "Segurando" : "Segure"}</span>
      <span className="pad-title">Dedo {id + 1}</span>
      <span className="pad-meta">{hot ? "Na botoeira" : "Solte para voltar"}</span>
    </button>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  autoComplete,
  inputMode,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  inputMode?: "numeric" | "text";
}) {
  return (
    <>
      <label className="lbl" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="field"
        value={value}
        autoComplete={autoComplete}
        inputMode={inputMode}
        onChange={(event) => onChange(event.target.value)}
      />
    </>
  );
}
