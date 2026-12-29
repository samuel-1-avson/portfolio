import type { ProjectCategory, ProjectStatus } from "./types.ts";

export const categoryLabels: Record<ProjectCategory, string> = {
  ai: "AI & ML",
  blockchain: "Blockchain",
  fintech: "Fintech",
  backend: "Backend",
  security: "Security",
  networking: "Networking",
  embedded: "Embedded & IoT",
  devtools: "Developer tools",
  web: "Web",
  data: "Data",
};

export const statusLabels: Record<ProjectStatus, string> = {
  live: "Live",
  released: "Released",
  testnet: "Testnet",
  alpha: "Public alpha",
  "in-development": "In development",
  mvp: "MVP",
  prototype: "Prototype",
  archived: "Archived",
};
