import { Arrow, Bar, Flow, Heading, ink, Note, Panel, show, Stage, Strong, type StageProps } from "./shared";

const VALIDATORS = 7;
const QUORUM = Math.floor((2 * VALIDATORS) / 3) + 1; // ⌊2n/3⌋+1 = 5
const SCANS = ["Static", "Sandbox", "Deep scan"];

/** Publish → analyse → vote → finalize → install → fail closed. */
export function CregStage({ step }: StageProps) {
  const votes = step >= 2 ? QUORUM : 0;

  return (
    <Stage>
      <Heading x={16} y={24}>Package</Heading>
      <Heading x={160} y={24}>Security pipeline</Heading>
      <Heading x={352} y={24}>Validators · PBFT</Heading>

      {/* Package */}
      <Panel x={16} y={34} w={112} h={86} />
      <Strong x={28} y={58}>pkg@1.4.0</Strong>
      <Note x={28} y={80}>Signed · staked</Note>
      <Note x={28} y={96}>Pinned to IPFS</Note>
      <Flow d="M129 77H154" state={step === 0 ? "flow" : "done"} />
      <Arrow x={159} y={77} dir="right" />

      {/* Three-stage analysis */}
      <Panel x={160} y={34} w={160} h={86} />
      {SCANS.map((scan, row) => (
        <g key={scan}>
          <Note x={172} y={60 + row * 21} className="sim-fg">
            {scan}
          </Note>
          <Bar x={236} y={54 + row * 21} w={72} progress={step >= 1 ? 1 : 0} duration={560} delay={row * 480} />
        </g>
      ))}
      <Flow d="M321 77H346" state={step < 2 ? "idle" : step === 2 ? "flow" : "done"} />
      <Arrow x={351} y={77} dir="right" style={show(step >= 2, 0, 0.28)} />

      {/* Validator votes */}
      {Array.from({ length: VALIDATORS }, (_, validator) => {
        const angle = (-90 + (validator * 360) / VALIDATORS) * (Math.PI / 180);
        return (
          <circle
            key={validator}
            cx={(408 + Math.cos(angle) * 32).toFixed(2)}
            cy={(76 + Math.sin(angle) * 32).toFixed(2)}
            r={6.5}
            className="sim-t sim-line"
            style={ink(validator < votes, validator * 170)}
          />
        );
      })}
      <Strong x={408} y={80} anchor="middle">{`${votes}/${VALIDATORS}`}</Strong>
      <Note x={408} y={132} anchor="middle" className={step >= 2 ? "sim-fg" : ""}>
        {step >= 2 ? "Quorum reached" : "Awaiting votes"}
      </Note>

      {/* Chain */}
      <Heading x={16} y={152}>Chain</Heading>
      {[0, 1, 2, 3, 4, 5].map((block) => {
        if (block === 3) {
          return (
            <rect
              key={block}
              x={16 + block * 28}
              y={160}
              width={22}
              height={22}
              className="sim-t sim-fg"
              style={{ ...show(step >= 3), transform: `translateX(${step >= 3 ? 0 : 10}px)` }}
            />
          );
        }
        return <rect key={block} x={16.5 + block * 28} y={160.5} width={21} height={21} className="sim-line" strokeDasharray={block > 3 ? "2 3" : undefined} opacity={block > 3 ? 0.45 : 1} />;
      })}
      <Note x={196} y={174.5} className={step >= 3 ? "sim-fg" : ""}>
        {step >= 3 ? "Verdict recorded: verified" : "Waiting for finality"}
      </Note>

      {/* Consumer side */}
      <Panel x={16} y={196} w={448} h={88} />
      <Note x={28} y={217} className="sim-fg">
        $
      </Note>
      <g className="sim-t" style={show(step >= 4)}>
        <Note x={40} y={217} className="sim-fg">
          creg install pkg
        </Note>
        <Note x={28} y={233} style={show(step >= 4, 500)}>
          ✓ verified by quorum · handing off to npm
        </Note>
      </g>
      <g className="sim-t" style={show(step >= 5)}>
        <Note x={28} y={253} className="sim-fg">
          $ creg install bad-pkg --unverified
        </Note>
        <Note x={28} y={269} style={show(step >= 5, 500)}>
          ✕ revoked · install refused
        </Note>
      </g>
    </Stage>
  );
}
