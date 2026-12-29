import { Arrow, Bar, Check, Flow, Heading, ink, Note, Panel, show, Stage, Strong, type StageProps } from "./shared";

// A fixed, made-up QR-like pattern (not a scannable code).
const QR = ["1110111", "1010101", "1110111", "0001000", "1011101", "0101010", "1110101"];
const RECEIPT = ["Asset · USDT", "Amount · exact", "Finality · final"];

/** Invoice → customer pays → monitor confirms → receipt verified → ledger → payout. */
export function BitMomoStage({ step }: StageProps) {
  const confirmations = step >= 3 ? 3 : step >= 2 ? 1 : 0;
  const status = step >= 3 ? "Paid" : step >= 1 ? "Payment sent" : "Awaiting payment";
  const balance = step === 4 ? "25.00 USDT" : "0.00 USDT";

  return (
    <Stage>
      <Heading x={16} y={24}>Checkout</Heading>
      <Heading x={176} y={24}>Chain monitor</Heading>
      <Heading x={336} y={24}>Merchant ledger</Heading>

      {/* Checkout */}
      <Panel x={16} y={34} w={128} h={186} />
      <Strong x={28} y={56}>25.00 USDT</Strong>
      <g transform="translate(28 66)">
        {QR.flatMap((row, r) => [...row].map((cell, c) => (cell === "1" ? <rect key={`${r}-${c}`} x={c * 12} y={r * 12} width={10} height={10} className="sim-fg" /> : null)))}
      </g>
      <Note x={28} y={166}>One-time address</Note>
      <rect x={28.5} y={178.5} width={104} height={24} className="sim-t sim-line" style={ink(step >= 3)} />
      <Note x={80} y={194} anchor="middle" className={step >= 3 ? "sim-inv" : "sim-fg"}>
        {status}
      </Note>

      {/* Checkout → monitor */}
      <Flow d="M145 61H170" state={step === 0 ? "idle" : step <= 2 ? "flow" : "done"} />
      <Arrow x={175} y={61} dir="right" style={show(step >= 1, 0, 0.28)} />

      {/* Chain monitor: confirmations then the receipt checks */}
      {[0, 1, 2].map((block) => (
        <rect key={block} x={176.5 + block * 44} y={44.5} width={34} height={34} className="sim-t sim-line" style={ink(block < confirmations, block * 220)} />
      ))}
      <Note x={176} y={94}>{`Confirmations ${confirmations}/3`}</Note>
      <Panel x={176} y={104} w={128} h={116} />
      <Strong x={188} y={124}>Receipt</Strong>
      {RECEIPT.map((line, row) => (
        <g key={line} className="sim-t" style={show(step >= 3, row * 240, 0.3)}>
          <Note x={188} y={148 + row * 22}>{line}</Note>
          <Check x={282} y={140 + row * 22} style={show(step >= 3, 200 + row * 240)} />
        </g>
      ))}

      {/* Monitor → ledger */}
      <Flow d="M305 162H330" state={step < 4 ? "idle" : step === 4 ? "flow" : "done"} />
      <Arrow x={335} y={162} dir="right" style={show(step >= 4, 0, 0.28)} />

      {/* Merchant ledger */}
      <Panel x={336} y={34} w={128} h={186} />
      <Note x={348} y={54}>Available</Note>
      <Strong x={348} y={72}>{balance}</Strong>
      <path d="M348 84.5H452" className="sim-wire" />
      {[
        { text: "+25.00 credit", at: 4, delay: 0 },
        { text: "Outbox event", at: 4, delay: 320 },
        { text: "−25.00 reserved", at: 5, delay: 0 },
        { text: "Payout approved", at: 5, delay: 420 },
      ].map((row, index) => (
        <g key={row.text} className="sim-t" style={show(step >= row.at, row.delay)}>
          <rect x={348} y={98 + index * 22} width={6} height={6} className="sim-fg" />
          <Note x={361} y={104.5 + index * 22} className="sim-fg">
            {row.text}
          </Note>
        </g>
      ))}

      {/* Payout lane */}
      <Panel x={16} y={236} w={448} h={48} dashed />
      <Note x={28} y={256} className="sim-fg">
        Payout · mobile money / bank
      </Note>
      <Note x={28} y={272}>Simulated on testnet</Note>
      <Bar x={236} y={250} w={216} progress={step >= 5 ? 1 : 0} duration={1800} />
      <Note x={236} y={273}>Requested</Note>
      <Note x={344} y={273} anchor="middle">
        Approved
      </Note>
      <Note x={452} y={273} anchor="end">
        Sent
      </Note>
    </Stage>
  );
}
