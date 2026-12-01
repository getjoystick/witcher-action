import os from "node:os";
import * as core from "@actions/core";
import { exec, getExecOutput } from "@actions/exec";
import { main } from "./main";

main({
  getInput: (name) => core.getInput(name),
  nodeVersion: async () => {
    try {
      return (await getExecOutput("node", ["--version"], { silent: true })).stdout;
    } catch {
      return "";
    }
  },
  run: (command, args, env) =>
    exec(command, args, {
      ignoreReturnCode: true,
      env: { ...(process.env as Record<string, string>), ...env },
    }),
  tempDir: process.env.RUNNER_TEMP || os.tmpdir(),
  setSecret: core.setSecret,
  setOutput: core.setOutput,
  setFailed: core.setFailed,
  info: core.info,
  writeSummary: async (markdown) => {
    try {
      await core.summary.addRaw(markdown).write();
    } catch (e) {
      core.warning(`Could not write the job summary: ${(e as Error).message}`);
    }
  },
}).catch((e: unknown) => core.setFailed(e instanceof Error ? e.message : String(e)));
