// Labels for the illustrative models, not claims about production deployments.
const models = {
  bitmomo: { title: "Settlement stack", detail: "Checkout, verification and the merchant ledger." },
  proxyhubb: { title: "Escrow tunnel", detail: "Two endpoints route traffic through a metered session." },
  ciphervault: { title: "Encrypted shards", detail: "A local vault replicates encrypted chunks to storage operators." },
  creg: { title: "Quorum dome", detail: "Seven example validators; five votes reach quorum." },
  neurobench: { title: "State machine", detail: "Four example states sit above a microcontroller die." },
} as const;

export type SystemSlug = keyof typeof models;

export function getSpatialModel(slug: string) {
  if (!Object.hasOwn(models, slug)) return undefined;
  const id = slug as SystemSlug;
  return { slug: id, ...models[id] };
}