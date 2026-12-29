// Copy for the animated project simulations. The drawings live in
// src/components/simulations; this file holds the words so they are validated
// and stay consistent with the case studies. Every simulation is an
// illustration of the documented flow — values shown are examples, not live data.

export interface SimulationStep {
  title: string;
  detail: string;
}

export interface SimulationSpec {
  /** Short name of what is being shown. */
  title: string;
  /** What the visitor should know about how literal the illustration is. */
  disclaimer: string;
  steps: SimulationStep[];
}

export const simulations: Record<string, SimulationSpec> = {
  bitmomo: {
    title: "From invoice to settlement",
    disclaimer: "Illustrative simulation of the payment flow. Amounts, addresses and confirmation counts are examples; payouts are simulated on testnet.",
    steps: [
      { title: "Invoice created", detail: "The merchant creates an invoice. The API derives a one-time deposit address and shows it as a QR code." },
      { title: "Customer pays", detail: "The customer scans and pays from their wallet. The wallet saying “sent” is treated as a hint, not proof." },
      { title: "Transfer observed", detail: "The chain monitor sees the transfer on-chain and records an immutable observation." },
      { title: "Receipt verified", detail: "Once the transfer is final, the receipt is checked: right asset, exact amount, confirmed finality." },
      { title: "Ledger credited", detail: "A state-fenced finalizer completes the payment, credits the merchant ledger and emits an outbox event for the portals." },
      { title: "Payout", detail: "Funds are reserved, approved and paid out. On testnet the mobile-money or bank payout is simulated." },
    ],
  },
  proxyhubb: {
    title: "One escrowed proxy session",
    disclaimer: "Illustrative simulation of a version 1 order, which settled on Solana devnet. The service is offline while version 2 is built; the split shown is an example.",
    steps: [
      { title: "Discover", detail: "The buyer picks a listing by region, protocol, price and live health." },
      { title: "Fund escrow", detail: "The buyer funds a per-order escrow account from their Solana wallet. The funds stay locked on-chain." },
      { title: "Connect", detail: "HMAC credentials are issued and a tunnel is set up: buyer → edge gateway → provider daemon." },
      { title: "Route and meter", detail: "Traffic flows through the tunnel while the edge gateway meters what is actually used." },
      { title: "Settle", detail: "The provider is paid for metered usage and the buyer is refunded the unused remainder." },
      { title: "Close", detail: "The escrow account is closed and its rent reserve returns to the buyer." },
    ],
  },
  ciphervault: {
    title: "Capture, encrypt, replicate, restore",
    disclaimer: "Illustrative simulation. Chunk sizes and the number of operators are examples.",
    steps: [
      { title: "Track", detail: "Confidential files that Git ignores — like .env — are tracked in a vault." },
      { title: "Chunk", detail: "FastCDC splits each file into content-defined chunks, so small edits change only a few of them." },
      { title: "Encrypt locally", detail: "Every chunk is encrypted on the device with XChaCha20-Poly1305 and the snapshot is signed. Keys leave the machine only inside encrypted recovery envelopes." },
      { title: "Replicate", detail: "Only ciphertext goes to storage operators, who must answer signed possession challenges." },
      { title: "Anchor", detail: "The vault head is anchored so history cannot be silently rewritten." },
      { title: "Restore", detail: "On a clean machine, a recovery kit or enough guardian shares fetches, verifies and restores every file." },
    ],
  },
  creg: {
    title: "A publish, decided by quorum",
    disclaimer: "Illustrative simulation of the protocol with seven example validators. CREG is a public alpha: the public testnet has five validators, all run by the maintainer.",
    steps: [
      { title: "Publish", detail: "A staked publisher signs the package and pins it to IPFS." },
      { title: "Analyse", detail: "A validator committee runs static analysis, a sandbox run and a deep scan." },
      { title: "Vote", detail: "Validators vote on the evidence. Finality needs a ⌊2n/3⌋+1 quorum — five of seven here." },
      { title: "Finalize", detail: "PBFT finality records the verdict in a new block on the chain." },
      { title: "Install", detail: "creg install checks the verified status before handing off to npm, pip or cargo." },
      { title: "Fail closed", detail: "Unverified or revoked packages are refused, and a flag cannot override a revocation." },
    ],
  },
  neurobench: {
    title: "From state machine to firmware",
    disclaimer: "Illustrative simulation. The code shown is a simplified example; generated output depends on the target microcontroller.",
    steps: [
      { title: "Design", detail: "Behaviour is drawn as a state machine: states and the events that move between them." },
      { title: "Attach hardware", detail: "Hardware nodes — a timer, an ADC, a UART — are attached to the states that use them." },
      { title: "Generate code", detail: "The state machine and its drivers are generated for the chosen microcontroller and language." },
      { title: "Simulate: sample", detail: "The simulator steps the machine. A timer tick moves it from Idle to Sample." },
      { title: "Simulate: transmit", detail: "With a reading taken, the machine moves to Transmit and sends it." },
      { title: "Simulate: sleep", detail: "After sending, it drops to Sleep until the next wake-up — and the loop repeats." },
    ],
  },
};

export function getSimulation(slug: string): SimulationSpec | undefined {
  return simulations[slug];
}
