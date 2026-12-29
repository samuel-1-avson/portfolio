import type { ComponentType } from "react";
import { BitMomoStage } from "./BitMomoStage";
import { CipherVaultStage } from "./CipherVaultStage";
import { CregStage } from "./CregStage";
import { NeuroBenchStage } from "./NeuroBenchStage";
import { ProxyHubbStage } from "./ProxyHubbStage";
import type { StageProps } from "./shared";

/** Drawing for each simulated project, keyed by project slug. */
export const stages: Record<string, ComponentType<StageProps>> = {
  bitmomo: BitMomoStage,
  proxyhubb: ProxyHubbStage,
  ciphervault: CipherVaultStage,
  creg: CregStage,
  neurobench: NeuroBenchStage,
};
