import fs from "node:fs/promises";
import path from "node:path";
import { buildCommand } from "./command";
import { parseInputs } from "./inputs";
import { nodeVersionProblem } from "./node";
import { outcomeFromExitCode, renderSummary, type WitcherReport } from "./summary";

// Side effects, injected so main() can be tested without a runner.
export type Deps = {
  getInput(name: string): string;
  // `node --version` of the node on PATH.
  nodeVersion(): Promise<string>;
  // Runs the command with these extra environment variables; resolves to its exit code (also when not 0).
  run(command: string, args: string[], env: Record<string, string>): Promise<number>;
  tempDir: string;
  setSecret(value: string): void;
  setOutput(name: string, value: string): void;
  setFailed(message: string): void;
  info(message: string): void;
  writeSummary(markdown: string): Promise<void>;
};

// Runs Witcher. By default every test unit runs (as Witcher does): the job summary then lists every failure, and
// the step fails afterwards if one or more test units failed, which stops the job.
export async function main(deps: Deps): Promise<void> {
  let inputs;
  try {
    inputs = parseInputs(deps.getInput);
  } catch (e) {
    deps.setFailed((e as Error).message);
    return;
  }
  if (inputs.apiKey) {
    deps.setSecret(inputs.apiKey);
  }

  const nodeProblem = nodeVersionProblem(await deps.nodeVersion());
  if (nodeProblem) {
    deps.setFailed(nodeProblem);
    return;
  }

  // The report stays after the step (output report-path); the secrets file is deleted when Witcher ends.
  const reportPath = path.join(await fs.mkdtemp(path.join(deps.tempDir, "witcher-report-")), "report.json");
  let secretsDir: string | undefined;
  let secretsPath: string | undefined;
  if (inputs.secretJson) {
    secretsDir = await fs.mkdtemp(path.join(deps.tempDir, "witcher-secrets-"));
    secretsPath = path.join(secretsDir, "secrets.json");
    await fs.writeFile(secretsPath, inputs.secretJson, { mode: 0o600 });
  }

  let exitCode: number;
  try {
    const { args, env } = buildCommand(inputs, { reportPath, secretsPath });
    deps.info(`Running npx ${args.join(" ")}`);
    exitCode = await deps.run("npx", args, env);
  } finally {
    if (secretsDir) {
      await fs.rm(secretsDir, { recursive: true, force: true });
    }
  }

  const report = await readReport(reportPath);
  // npx also exits with 1 when it cannot install Witcher. Witcher writes its report whenever test units ran, so
  // exit code 1 without a report is not failed test units.
  const didNotRun = exitCode !== 0 && !report;
  const outcome = didNotRun ? "error" : outcomeFromExitCode(exitCode);
  deps.setOutput("outcome", outcome);
  deps.setOutput("exit-code", String(exitCode));
  if (report) {
    deps.setOutput("report-path", reportPath);
  }
  await deps.writeSummary(renderSummary(outcome, report));

  if (outcome === "failed") {
    const counts = report ? `${report.summary.failed} of ${report.summary.total} test units` : "Test units";
    deps.setFailed(`${counts} failed. The job summary lists each failure and why it failed.`);
  } else if (didNotRun && exitCode !== 2) {
    deps.setFailed(
      `Witcher did not run (exit code ${exitCode}, no report). Check the step log, for example for an npm error about the version.`,
    );
  } else if (outcome === "error") {
    deps.setFailed(`Witcher could not run the tests (exit code ${exitCode}). See the step log.`);
  }
}

async function readReport(reportPath: string): Promise<WitcherReport | undefined> {
  try {
    return JSON.parse(await fs.readFile(reportPath, "utf8")) as WitcherReport;
  } catch {
    return undefined;
  }
}
