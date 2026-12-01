import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { main, type Deps } from "./main";

let tempDir: string;
beforeEach(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "witcher-action-test-"));
});
afterEach(() => fs.rmSync(tempDir, { recursive: true, force: true }));

const reportJson = (failed: boolean) =>
  JSON.stringify({
    durationMs: 10,
    error: null,
    summary: { total: 2, passed: failed ? 1 : 2, failed: failed ? 1 : 0, skipped: 0 },
    tests: [
      { name: "a", suite: "s", status: "passed", failures: [] },
      { name: "b", suite: "s", status: failed ? "failed" : "passed", failures: failed ? ["Status code 500"] : [] },
    ],
  });

type Recorded = { outputs: Record<string, string>; failed?: string; summary?: string; secrets: string[] };

function fakeDeps(
  inputs: Record<string, string>,
  run: Deps["run"],
  nodeVersion = "v24.9.0",
): { deps: Deps; recorded: Recorded } {
  const recorded: Recorded = { outputs: {}, secrets: [] };
  const deps: Deps = {
    getInput: (name) => inputs[name] ?? "",
    nodeVersion: async () => nodeVersion,
    run,
    tempDir,
    setSecret: (value) => recorded.secrets.push(value),
    setOutput: (name, value) => (recorded.outputs[name] = value),
    setFailed: (message) => (recorded.failed = message),
    info: () => {},
    writeSummary: async (markdown) => {
      recorded.summary = markdown;
    },
  };
  return { deps, recorded };
}

const argAfter = (args: string[], flag: string) => args[args.indexOf(flag) + 1];

describe("main", () => {
  it("runs every test unit, writes the summary, and fails the step when a test unit failed", async () => {
    let seen: { args: string[]; env: Record<string, string>; secrets: string; mode: number } | undefined;
    const { deps, recorded } = fakeDeps(
      { source: "joystick", apiKey: "the-api-key", configId: "setup", secretJson: '{"a":1}' },
      async (command, args, env) => {
        const secretsPath = argAfter(args, "--secret");
        seen = {
          args,
          env,
          secrets: fs.readFileSync(secretsPath, "utf8"),
          mode: fs.statSync(secretsPath).mode & 0o777,
        };
        fs.writeFileSync(argAfter(args, "--output"), reportJson(true));
        return 1;
      },
    );

    await main(deps);

    expect(seen?.args).not.toContain("--stop-on-failure");
    expect(seen?.env).toEqual({ WITCHER_API_KEY: "the-api-key" });
    expect(seen?.secrets).toBe('{"a":1}');
    expect(seen?.mode).toBe(0o600);
    expect(fs.existsSync(argAfter(seen!.args, "--secret"))).toBe(false);
    expect(recorded.secrets).toContain("the-api-key");
    expect(recorded.outputs).toEqual({
      outcome: "failed",
      "exit-code": "1",
      "report-path": argAfter(seen!.args, "--output"),
    });
    expect(recorded.summary).toContain("<pre>Status code 500</pre>");
    expect(recorded.failed).toBe("1 of 2 test units failed. The job summary lists each failure and why it failed.");
  });

  it("passes when every test unit passed", async () => {
    const { deps, recorded } = fakeDeps({ source: "local", localConfigPath: "./root.json" }, async (_c, args) => {
      fs.writeFileSync(argAfter(args, "--output"), reportJson(false));
      return 0;
    });
    await main(deps);
    expect(recorded.failed).toBeUndefined();
    expect(recorded.outputs.outcome).toBe("passed");
  });

  it("fails as an error when Witcher could not run the tests, also without a report", async () => {
    const { deps, recorded } = fakeDeps({ source: "local", localConfigPath: "./root.json" }, async () => 2);
    await main(deps);
    expect(recorded.outputs).toEqual({ outcome: "error", "exit-code": "2" });
    expect(recorded.failed).toBe("Witcher could not run the tests (exit code 2). See the step log.");
    expect(recorded.summary).toContain("Witcher did not write a report.");
  });

  it("is an error, not failed test units, when exit code 1 comes without a report (npx could not install Witcher)", async () => {
    const { deps, recorded } = fakeDeps({ source: "local", localConfigPath: "./root.json" }, async () => 1);
    await main(deps);
    expect(recorded.outputs).toEqual({ outcome: "error", "exit-code": "1" });
    expect(recorded.failed).toBe(
      "Witcher did not run (exit code 1, no report). Check the step log, for example for an npm error about the version.",
    );
  });

  it("deletes the secrets file when the run throws", async () => {
    let secretsPath = "";
    const { deps } = fakeDeps({ source: "local", localConfigPath: "x", secretJson: "{}" }, async (_c, args) => {
      secretsPath = argAfter(args, "--secret");
      throw new Error("npx not found");
    });
    await expect(main(deps)).rejects.toThrow("npx not found");
    expect(fs.existsSync(secretsPath)).toBe(false);
  });

  it("does not run Witcher with invalid inputs or an old Node.js", async () => {
    let ran = false;
    const run: Deps["run"] = async () => {
      ran = true;
      return 0;
    };
    const invalid = fakeDeps({ source: "joystick" }, run);
    await main(invalid.deps);
    expect(invalid.recorded.failed).toContain("apiKey is required");

    const oldNode = fakeDeps({ source: "local", localConfigPath: "x" }, run, "v20.19.5");
    await main(oldNode.deps);
    expect(oldNode.recorded.failed).toContain("actions/setup-node");
    expect(ran).toBe(false);
  });
});
