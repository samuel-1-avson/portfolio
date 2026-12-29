import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";
import { getSpatialModel } from "./spatial.ts";
import { featuredProjects, formatDate, formatPeriod, getCategoryCounts, getLastActivity, getPrimaryLink, projects } from "./index.ts";
import { recognition } from "./profile.ts";
import { resumeProjects } from "./resume.ts";
import { simulations } from "./simulations.ts";
import { validateContent } from "./validate.ts";

/** Every canvas has two stills: ink on paper, and light on dark. */
function assertStill(name: string) {
  for (const suffix of ["", "-dark"]) {
    assert.ok(existsSync(new URL(`../../public/art/${name}${suffix}.webp`, import.meta.url)), `${name}${suffix} has a still`);
  }
}

describe("portfolio content", () => {
  it("passes structural validation", () => {
    assert.deepEqual(validateContent(), []);
  });

  it("features the four priority projects plus NeuroBench, each with a case study", () => {
    assert.deepEqual(
      featuredProjects.map((project) => project.slug),
      ["bitmomo", "proxyhubb", "ciphervault", "creg", "neurobench"],
    );
    assert.ok(featuredProjects.every((project) => project.caseStudy));
  });

  it("never exposes source links for private repositories", () => {
    for (const project of projects.filter((item) => item.repository?.visibility === "private")) {
      assert.equal(project.links.some((link) => link.kind === "source"), false, project.slug);
    }
  });

  it("keeps unverified recognition out of the rendered set", () => {
    const unverified = recognition.filter((item) => !item.verified);
    assert.ok(unverified.length > 0, "unverified items are retained for owner confirmation");
    assert.ok(unverified.every((item) => item.links.length === 0));
  });

  it("only references real projects from the résumé", () => {
    const slugs = new Set(projects.map((project) => project.slug));
    for (const item of resumeProjects) assert.ok(slugs.has(item.slug), item.slug);
  });

  it("describes BitMomo honestly as a testnet system", () => {
    const bitmomo = projects.find((project) => project.slug === "bitmomo");
    assert.equal(bitmomo?.status, "testnet");
    assert.match(bitmomo?.summary ?? "", /testnet/);
  });

  it("gives every featured project a simulation, labelled as illustrative", () => {
    for (const project of featuredProjects) {
      const simulation = simulations[project.slug];
      assert.ok(simulation, `${project.slug} has a simulation`);
      assert.ok(simulation.steps.length >= 4, `${project.slug} simulation has enough steps`);
      assert.match(simulation.disclaimer, /illustrative/i);
      assert.ok(simulation.steps.every((step) => step.title.trim() && step.detail.trim()));
    }
    const slugs = new Set(projects.map((project) => project.slug));
    for (const slug of Object.keys(simulations)) assert.ok(slugs.has(slug), `simulation ${slug} belongs to a project`);
  });

  it("ships a still illustration for every featured project", () => {
    for (const { slug } of featuredProjects) {
      const model = getSpatialModel(slug);
      assert.ok(model?.title && model.detail, `${slug} has a model and description`);
      assertStill(slug);
    }
    assert.equal(getSpatialModel("toString"), undefined);
  });

  it("ships a still for each form of the hero and for the footer", () => {
    for (const name of ["field-knot", "field-orbit", "field-terrain", "horizon"]) assertStill(name);
  });

  it("keeps simulation copy honest about project maturity", () => {
    assert.match(simulations.creg.disclaimer, /all run by the maintainer/i);
    assert.match(simulations.bitmomo.disclaimer, /simulated on testnet/i);
    assert.match(simulations.proxyhubb.disclaimer, /devnet/i);
    assert.match(simulations.proxyhubb.disclaimer, /offline/i);
  });

  it("does not offer live links for a project that is not deployed", () => {
    for (const project of projects.filter((item) => item.status === "in-development")) {
      assert.equal(project.links.some((link) => link.kind === "live"), false, project.slug);
    }
  });

  it("describes CREG's testnet without implying independent validators", () => {
    const creg = projects.find((project) => project.slug === "creg");
    assert.equal(creg?.status, "alpha");
    assert.match(creg?.summary ?? "", /not yet independently fault-tolerant/);
  });

  it("describes Algo Pal as paper trading only", () => {
    const algoPal = projects.find((project) => project.slug === "algo-pal");
    assert.match(algoPal?.summary ?? "", /paper trading only/);
    assert.match(algoPal?.statusNote ?? "", /paper trading only/);
  });

  it("formats dates and periods", () => {
    assert.equal(formatDate("2026-02"), "Feb 2026");
    assert.equal(formatDate("2026-11-09"), "9 Nov 2026");
    assert.equal(formatPeriod("2025-12", "2026-03"), "Dec 2025 – Mar 2026");
    assert.equal(formatPeriod("2026-02"), "Feb 2026 – Present");
    assert.equal(formatPeriod("2025-07", "2025-07"), "Jul 2025");
  });

  it("derives category counts and primary links", () => {
    const counts = getCategoryCounts();
    assert.ok(counts.find((item) => item.id === "blockchain")!.count >= 3);
    assert.equal(getPrimaryLink(projects.find((project) => project.slug === "ciphervault")!)?.kind, "live");
    assert.match(getLastActivity(projects[0]), /^\d{4}-\d{2}-\d{2}$/);
  });
});
