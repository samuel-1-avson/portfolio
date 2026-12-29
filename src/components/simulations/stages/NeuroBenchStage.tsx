import { Arrow, Flow, type FlowState, Heading, Note, Panel, show, Stage, type StageProps } from "./shared";

const STATES = [
  { name: "Idle", x: 36, y: 64 },
  { name: "Sample", x: 160, y: 64 },
  { name: "Transmit", x: 160, y: 196 },
  { name: "Sleep", x: 36, y: 196 },
];

// Simplified example of generated firmware; [indent, text, state index or -1].
const CODE: [number, string, number][] = [
  [0, "switch (state) {", -1],
  [1, "case IDLE:", 0],
  [2, "if (tick()) go(SAMPLE);", 0],
  [1, "case SAMPLE:", 1],
  [2, "adc_read(&v);", 1],
  [2, "go(TRANSMIT);", 1],
  [1, "case TRANSMIT:", 2],
  [2, "uart_send(v);", 2],
  [2, "go(SLEEP);", 2],
  [1, "case SLEEP:", 3],
  [2, "stop_mode();", 3],
  [0, "}", -1],
];

const LINE = 17;

/** Design → attach hardware → generate code → simulate the machine stepping through states. */
export function NeuroBenchStage({ step }: StageProps) {
  const active = step >= 3 ? step - 2 : -1; // 3 → Sample, 4 → Transmit, 5 → Sleep
  const fired = (transition: number): FlowState => (step - 3 === transition ? "flow" : "done");

  return (
    <Stage>
      <Heading x={16} y={24}>State machine</Heading>
      <Heading x={288} y={24}>Generated code</Heading>

      {/* Transitions */}
      <Flow d="M121 80H154" state={fired(0)} />
      <Arrow x={159} y={80} dir="right" />
      <Note x={140} y={73} anchor="middle">
        tick
      </Note>
      <Flow d="M202 97V190" state={fired(1)} />
      <Arrow x={202} y={195} dir="down" />
      <Note x={210} y={149}>ready</Note>
      <Flow d="M159 212H126" state={fired(2)} />
      <Arrow x={121} y={212} dir="left" />
      <Note x={140} y={205} anchor="middle">
        sent
      </Note>
      <Flow d="M78 195V102" state="done" />
      <Arrow x={78} y={97} dir="up" />
      <Note x={70} y={149} anchor="end">
        wake
      </Note>

      {/* States */}
      {STATES.map((state, index) => (
        <g key={state.name}>
          <rect x={state.x + 0.5} y={state.y + 0.5} width={84} height={32} rx={16} className="sim-t sim-line" style={{ fill: index === active ? "var(--fg)" : "var(--bg)" }} />
          <text x={state.x + 42} y={state.y + 20} textAnchor="middle" className={`sim-t sim-b ${index === active ? "sim-inv" : ""}`}>
            {state.name}
          </text>
        </g>
      ))}

      {/* Hardware nodes */}
      {[
        { label: "TIMER", x: 56, y: 38, wire: "M78 54.5V64" },
        { label: "ADC", x: 180, y: 38, wire: "M202 54.5V64" },
        { label: "UART", x: 180, y: 238, wire: "M202 228.5V238" },
      ].map((chip, index) => (
        <g key={chip.label} className="sim-t" style={show(step >= 1, index * 160)}>
          <path d={chip.wire} className="sim-wire" />
          <rect x={chip.x + 0.5} y={chip.y + 0.5} width={44} height={16} className="sim-line" style={{ fill: "var(--bg)" }} />
          <Note x={chip.x + 22} y={chip.y + 12} anchor="middle" className="sim-fg">
            {chip.label}
          </Note>
        </g>
      ))}

      {/* Generated code, with the running state's block marked */}
      <Panel x={288} y={34} w={176} h={236} />
      {CODE.map(([indent, text, owner], line) => {
        const running = owner >= 0 && owner === active;
        return (
          <g key={text} className="sim-t" style={show(step >= 2, line * 45)}>
            <rect x={292} y={43 + line * LINE} width={3} height={LINE - 3} className="sim-t sim-fg" style={show(running)} />
            <Note x={302 + indent * 7} y={55 + line * LINE} className={running ? "sim-fg sim-heavy" : owner === -1 ? "sim-fg" : ""}>
              {text}
            </Note>
          </g>
        );
      })}
      <Note x={376} y={156} anchor="middle" style={show(step < 2)}>
        Not generated yet
      </Note>
    </Stage>
  );
}
