import type { CaseStudy } from "@/content/types";

/**
 * The system as layers, drawn with text and hairlines rather than an image, so it
 * reads well on a phone, in a screen reader and on paper.
 */
export function ArchitectureDiagram({ name, architecture }: { name: string; architecture: CaseStudy["architecture"] }) {
  return (
    <figure className="reveal" aria-labelledby="architecture-caption">
      <ol className="border-b border-line">
        {architecture.layers.map((layer) => (
          <li key={layer.name} className="grid gap-x-6 gap-y-1.5 border-t border-line py-5 sm:grid-cols-[10rem_1fr]">
            <p className="font-medium">{layer.name}</p>
            <ul className="grid gap-x-8 gap-y-1 text-muted lg:grid-cols-2" aria-label={`${layer.name} components`}>
              {layer.components.map((component) => (
                <li key={component}>{component}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <figcaption id="architecture-caption" className="mt-3 text-sm text-subtle">
        {name}, from clients at the top to data at the bottom.
      </figcaption>
    </figure>
  );
}

export function FlowSteps({ steps }: { steps: string[] }) {
  return (
    <ol className="space-y-4">
      {steps.map((step, index) => (
        <li key={step} className="grid grid-cols-[1.75rem_1fr] text-muted">
          <span className="text-subtle tabular-nums">{index + 1}</span>
          <p className="max-w-[58ch]">{step}</p>
        </li>
      ))}
    </ol>
  );
}
