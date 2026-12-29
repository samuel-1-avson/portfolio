import { Arrow, Check, Flow, Heading, ink, Note, Panel, show, Stage, Strong, type StageProps } from "./shared";

// Example chunk widths: content-defined chunks are not all the same size.
const CHUNKS = [30, 20, 40, 16, 26];
const MINI = [14, 9, 18, 8, 12];
const RESTORED = [15, 10, 20, 8, 14];
const PLAINTEXT = [120, 96, 132, 80];
const CAPTION = ["Plaintext on disk", "FastCDC chunks", "XChaCha20-Poly1305"];

function offsets(widths: number[], gap: number) {
  let x = 0;
  return widths.map((width) => {
    const start = x;
    x += width + gap;
    return start;
  });
}

/** Track → chunk → encrypt locally → replicate → anchor → restore on a clean machine. */
export function CipherVaultStage({ step }: StageProps) {
  const chunkX = offsets(CHUNKS, 0);
  const miniX = offsets(MINI, 3);
  const restoredX = offsets(RESTORED, 2);
  const encrypted = step >= 2;

  return (
    <Stage>
      <Heading x={16} y={24}>Workstation</Heading>
      <Heading x={224} y={24}>Storage operators</Heading>
      <Heading x={368} y={24}>Clean machine</Heading>

      {/* Workstation */}
      <Panel x={16} y={34} w={176} h={186} />
      <Strong x={28} y={56}>.env</Strong>
      <Note x={62} y={56}>tracked file</Note>
      {PLAINTEXT.map((length, line) => (
        <path key={length} d={`M28 ${70.5 + line * 8}H${28 + length}`} className="sim-t sim-wire" style={show(!encrypted, 0, 0.14)} />
      ))}
      {CHUNKS.map((width, chunk) => (
        <rect
          key={chunk}
          x={28.5 + chunkX[chunk]}
          y={110.5}
          width={width}
          height={24}
          className="sim-t sim-line"
          style={{ ...ink(encrypted, chunk * 90), transform: `translateX(${step >= 1 ? chunk * 4 : 0}px)` }}
        />
      ))}
      <Note x={28} y={152} className="sim-fg">
        {CAPTION[Math.min(step, 2)]}
      </Note>
      <g className="sim-t" style={show(encrypted, 300)}>
        <path d="M30.5 172.5v-4a3.5 3.5 0 0 1 7 0v4" className="sim-wire" />
        <rect x={28} y={172} width={12} height={9} className="sim-fg" />
        <Note x={46} y={180}>Keys stay on device</Note>
        <Note x={28} y={200}>Snapshot signed · Ed25519</Note>
      </g>

      {/* Workstation → operators: ciphertext only */}
      {[0, 1, 2].map((operator) => (
        <g key={operator}>
          <Flow d={`M193 122H208V${60 + operator * 64}H218`} state={step < 3 ? "idle" : step === 3 ? "flow" : "done"} />
          <Arrow x={223} y={60 + operator * 64} dir="right" style={show(step >= 3, 0, 0.28)} />
        </g>
      ))}
      {[0, 1, 2].map((operator) => {
        const y = 34 + operator * 64;
        return (
          <g key={operator}>
            <Panel x={224} y={y} w={112} h={52} />
            <Note x={234} y={y + 18}>{`Operator ${operator + 1}`}</Note>
            <Check x={316} y={y + 10} style={show(step >= 3, 900 + operator * 200)} />
            {MINI.map((width, chunk) => (
              <rect key={chunk} x={234 + miniX[chunk]} y={y + 28} width={width} height={10} className="sim-t sim-fg" style={show(step >= 3, operator * 200 + chunk * 70)} />
            ))}
          </g>
        );
      })}

      {/* Anchored vault head */}
      <g className="sim-t" style={show(step >= 4, 0, 0.18)}>
        {[0, 1, 2].map((link) => (
          <rect key={link} x={16.5 + link * 20} y={244.5} width={12} height={12} className="sim-line" style={ink(step >= 4 && link === 2, 200)} />
        ))}
        <path d="M29 250.5H36M49 250.5H56" className="sim-wire" />
        <Note x={80} y={254.5} className="sim-fg">
          Vault head anchored
        </Note>
      </g>

      {/* Clean machine */}
      <Flow d="M337 124H362" state={step < 5 ? "idle" : "flow"} />
      <Arrow x={367} y={124} dir="right" style={show(step >= 5, 0, 0.28)} />
      <Panel x={368} y={34} w={96} h={186} dashed={step < 5} />
      <Note x={378} y={130} style={show(step < 5, 0)}>
        Empty machine
      </Note>
      <g className="sim-t" style={show(step >= 5)}>
        <Note x={378} y={56}>Recovery kit</Note>
        <Note x={378} y={68}>or guardians</Note>
        {RESTORED.map((width, chunk) => (
          <rect key={chunk} x={378 + restoredX[chunk]} y={84} width={width} height={12} className="sim-t sim-fg" style={show(step >= 5, 200 + chunk * 90)} />
        ))}
        {[70, 52, 74].map((length, line) => (
          <path key={length} d={`M378 ${112.5 + line * 8}H${378 + length}`} className="sim-t sim-wire" style={show(step >= 5, 800 + line * 120)} />
        ))}
        <Check x={378} y={150} style={show(step >= 5, 1300)} />
        <Strong x={394} y={159} style={show(step >= 5, 1300)}>
          Restored
        </Strong>
        <Note x={378} y={178} style={show(step >= 5, 1500)}>
          All verified
        </Note>
      </g>
    </Stage>
  );
}
