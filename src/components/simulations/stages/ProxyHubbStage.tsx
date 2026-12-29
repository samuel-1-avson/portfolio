import { useId } from "react";
import { Arrow, Bar, Flow, type FlowState, Note, Panel, show, Stage, Strong, type StageProps } from "./shared";

const STATUS = ["Empty", "Funded", "Locked", "In use", "Settled", "Closed"];
const FOOTNOTE = [
  "Per-order program-derived account",
  "Funds locked until settlement",
  "Funds locked until settlement",
  "Funds locked until settlement",
  "Split by metered usage",
  "Account closed · rent reserve returned",
];

/** Discover → fund escrow → connect → route & meter → settle → close. */
export function ProxyHubbStage({ step }: StageProps) {
  const hatch = `hatch-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const tunnel: FlowState = step < 2 ? "idle" : step === 3 ? "flow" : "done";
  const funded = step >= 1 && step <= 4;

  return (
    <Stage>
      <defs>
        <pattern id={hatch} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0V6" className="sim-wire" strokeWidth={2} />
        </pattern>
      </defs>

      {/* Buyer → edge gateway → provider */}
      <Panel x={16} y={40} w={120} h={60} />
      <Strong x={28} y={64}>Buyer</Strong>
      <Note x={28} y={82}>SDK · extension</Note>

      <Panel x={180} y={40} w={120} h={60} />
      <Strong x={192} y={64}>Edge gateway</Strong>
      <Note x={192} y={82}>CONNECT · SOCKS5</Note>

      <Panel x={344} y={40} w={120} h={60} strong={step === 0} />
      <Strong x={356} y={64}>Provider node</Strong>
      <Note x={356} y={82}>Daemon · QUIC</Note>
      <g className="sim-t" style={show(step === 0)}>
        <rect x={404} y={26} width={60} height={15} className="sim-fg" />
        <Note x={434} y={36.5} anchor="middle" className="sim-inv">
          Listing
        </Note>
      </g>

      <Flow d="M137 70H174" state={tunnel} />
      <Arrow x={179} y={70} dir="right" style={show(step >= 2, 0, 0.28)} />
      <Flow d="M301 70H338" state={tunnel} />
      <Arrow x={343} y={70} dir="right" style={show(step >= 2, 0, 0.28)} />

      {/* Session details */}
      <g className="sim-t" style={show(step >= 2)}>
        <rect x={16.5} y={110.5} width={120} height={20} className="sim-line" />
        <Note x={76} y={124} anchor="middle" className="sim-fg">
          HMAC credentials
        </Note>
        <Note x={344} y={124}>Heartbeat · capacity</Note>
      </g>
      <g className="sim-t" style={show(step >= 3, 0, 0.3)}>
        <Note x={180} y={120}>Usage metered</Note>
        <Bar x={180} y={126} w={120} progress={step >= 3 ? 1 : 0} duration={1900} />
      </g>

      {/* Money in and out of escrow */}
      <Flow d="M40 135V158" state={step === 0 ? "idle" : step === 1 ? "flow" : "done"} />
      <Arrow x={40} y={163} dir="down" style={show(step >= 1, 0, 0.28)} />
      <Flow d="M112 163V140" state={step < 4 ? "hidden" : step === 4 ? "flow" : "done"} />
      <Arrow x={112} y={135} dir="up" style={show(step >= 4)} />
      <Flow d="M440 163V140" state={step < 4 ? "hidden" : step === 4 ? "flow" : "done"} />
      <Arrow x={440} y={135} dir="up" style={show(step >= 4)} />

      {/* Escrow account */}
      <Panel x={16} y={164} w={448} h={112} />
      <Note x={28} y={184}>Escrow account · Solana devnet</Note>
      <Strong x={452} y={184} anchor="end">
        {STATUS[step] ?? STATUS[0]}
      </Strong>
      <rect x={28.5} y={196.5} width={253} height={26} className="sim-t sim-line" style={{ fill: funded ? "var(--fg)" : "var(--bg)" }} />
      <rect
        x={285.5}
        y={196.5}
        width={166}
        height={26}
        className="sim-t sim-line"
        style={{ fill: step === 4 ? `url(#${hatch})` : step >= 1 && step <= 3 ? "var(--fg)" : "var(--bg)" }}
      />
      <g className="sim-t" style={show(step >= 4)}>
        <Note x={28} y={240} className="sim-fg">
          Paid to provider · metered
        </Note>
        <Note x={452} y={240} anchor="end" className="sim-fg">
          Refunded to buyer
        </Note>
      </g>
      <Note x={28} y={262}>{FOOTNOTE[step] ?? FOOTNOTE[0]}</Note>
    </Stage>
  );
}
