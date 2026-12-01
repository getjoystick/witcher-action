import type { Inputs } from "./inputs";

// The npx arguments and extra environment variables for the Witcher run. The Joystick API key goes in
// WITCHER_API_KEY: on the command line, it would be visible in process lists.
export function buildCommand(
  inputs: Inputs,
  files: { reportPath: string; secretsPath?: string },
): { args: string[]; env: Record<string, string> } {
  const args = ["--yes", `witcher@${inputs.version}`, inputs.source];
  const env: Record<string, string> = {};
  if (inputs.source === "joystick") {
    args.push("--configId", inputs.configId ?? "");
    env.WITCHER_API_KEY = inputs.apiKey ?? "";
  } else {
    args.push(inputs.localConfigPath ?? "");
  }
  if (files.secretsPath) {
    args.push("--secret", files.secretsPath);
  }
  if (inputs.stopOnFailure) {
    args.push("--stop-on-failure");
  }
  args.push("--reporter", "json", "--output", files.reportPath);
  return { args, env };
}
