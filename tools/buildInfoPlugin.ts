import { exactRegex } from "@rolldown/pluginutils";
import type { Plugin } from "vite";

export function buildInfoPlugin(): Plugin {
  const virtualModuleId = "virtual:build-info";
  const resolvedVirtualModuleId = "\0" + virtualModuleId;

  return {
    name: "buildInfoPlugin",
    resolveId: {
      filter: { id: exactRegex(virtualModuleId) },
      handler: () => resolvedVirtualModuleId,
    },
    load: {
      filter: { id: exactRegex(resolvedVirtualModuleId) },
      handler: () => ({
        code: Object.entries({
          buildUrl: `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`,
          buildDate: new Date().toISOString(),
          commitUrl: `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/commit/${process.env.GITHUB_SHA}`,
          commitAbbrevHash: process.env.GITHUB_SHA?.slice(0, 7),
        } satisfies typeof import("virtual:build-info"))
          .map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};\n`)
          .join(""),
      }),
    },
  };
}
