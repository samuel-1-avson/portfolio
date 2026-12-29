import Link from "next/link";
import HeroField from "@/components/field/HeroField";
import PageTransition from "@/components/motion/PageTransition";
import SpatialShowcase from "@/components/three/SpatialShowcase";
import { ArrowRight, ButtonLink, Container, SectionHeading } from "@/components/ui/primitives";
import { ProjectRow } from "@/components/work/ProjectList";
import { education, featuredProjects, profile, projects, projectsByRecency, recognition, statusLabels } from "@/content";
import { getSpatialModel } from "@/content/spatial";

const showcase = featuredProjects.flatMap((project) => {
  const model = getSpatialModel(project.slug);
  return model ? [{ ...model, name: project.name, tagline: project.tagline, statusLabel: statusLabels[project.status] }] : [];
});

export default function HomePage() {
  const moreWork = projectsByRecency.filter((project) => project.tier === "standard").slice(0, 5);
  const degree = education[0];
  const award = recognition.find((item) => item.verified);
  const facts = [
    { label: "Focus", value: "Payments, security, applied AI" },
    { label: "Languages", value: "Rust, Go, TypeScript, Python" },
    { label: "Degree", value: `${degree.degree}, ${degree.completed.slice(0, 4)}` },
    ...(award ? [{ label: "Award", value: "One of 50 winners, Google DeepMind’s Gemini 3 hackathon" }] : []),
  ];

  return (
    <PageTransition>
      <section aria-labelledby="hero-title" className="overflow-x-clip">
        <Container className="grid items-center gap-2 pt-10 pb-14 sm:pt-14 lg:min-h-[min(calc(100svh-4rem),52rem)] lg:grid-cols-[1fr_1.05fr] lg:gap-0 lg:py-6">
          <div className="relative z-10 min-w-0">
            <h1 id="hero-title" className="hero-title font-semibold">
              <span className="hero-line"><span>I build</span></span>{" "}
              <span className="hero-line"><span>systems you</span></span>{" "}
              <span className="hero-line"><span>can trust.</span></span>
            </h1>
            <p className="mt-6 max-w-[34ch] text-lede text-muted">
              {profile.role} in {profile.location}, working on payments, security and AI.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
              <ButtonLink href="#selected-work">See the work</ButtonLink>
              <a href="/resume.pdf" download className="group inline-flex min-h-11 items-center font-medium">
                <span className="link">Download CV</span>
              </a>
            </div>
          </div>
          <HeroField className="no-print min-w-0 lg:-mr-10 xl:-mr-20" />
        </Container>
      </section>

      <section id="selected-work" aria-labelledby="work-title" className="py-16 sm:py-24">
        <Container>
          <SectionHeading id="work-title" title="Selected work" />
          <SpatialShowcase items={showcase} />
        </Container>
      </section>

      <section aria-label="At a glance" className="py-8 sm:py-10">
        <Container>
          <dl className="reveal grid gap-x-10 gap-y-7 border-y border-line py-9 sm:grid-cols-2 lg:grid-cols-4">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt className="text-sm text-subtle">{fact.label}</dt>
                <dd className="mt-1.5 max-w-[24ch] font-medium leading-snug">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      <section aria-labelledby="more-title" className="pt-16 pb-24 sm:pt-24 sm:pb-32">
        <Container>
          <SectionHeading
            id="more-title"
            title="More work"
            action={
              <Link href="/work" className="group inline-flex min-h-11 items-center gap-2 font-medium">
                <span className="link">All {projects.length} projects</span> <ArrowRight />
              </Link>
            }
          />
          <ul className="border-b border-line">
            {moreWork.map((project) => (
              <ProjectRow key={project.slug} project={project} />
            ))}
          </ul>
        </Container>
      </section>
    </PageTransition>
  );
}
