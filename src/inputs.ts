// The action's inputs, checked before Witcher runs. Error messages never contain input values (they can be
// secrets).

export const DEFAULT_WITCHER_VERSION = "0.4";

export type Inputs = {
  source: "joystick" | "local";
  // An npm version or range of the witcher package, e.g. "0.4" (the latest 0.4.x) or "0.4.0".
  version: string;
  stopOnFailure: boolean;
  secretJson?: string;
  apiKey?: string;
  configId?: string;
  localConfigPath?: string;
};

const ONLY_FOR: Record<string, Inputs["source"]> = {
  apiKey: "joystick",
  configId: "joystick",
  localConfigPath: "local",
};

export function parseInputs(get: (name: string) => string): Inputs {
  const value = (name: string) => get(name).trim() || undefined;
  const problems: string[] = [];

  const source = value("source");
  if (source !== "joystick" && source !== "local") {
    problems.push('source must be "joystick" or "local".');
  }
  for (const [name, requiredFor] of Object.entries(ONLY_FOR)) {
    if (source === requiredFor && !value(name)) {
      problems.push(`${name} is required when source is ${requiredFor}.`);
    }
  }
  for (const [name, onlyFor] of Object.entries(ONLY_FOR)) {
    if (source !== undefined && source !== onlyFor && value(name)) {
      problems.push(`${name} is only for source ${onlyFor}.`);
    }
  }

  const stopOnFailure = (value("stopOnFailure") ?? "false").toLowerCase();
  if (stopOnFailure !== "true" && stopOnFailure !== "false") {
    problems.push('stopOnFailure must be "true" or "false".');
  }

  const secretJson = value("secretJson");
  if (secretJson !== undefined && !isJsonObject(secretJson)) {
    problems.push("secretJson must be a JSON object.");
  }

  if (problems.length > 0) {
    throw new Error(["Invalid inputs:", ...problems.map((problem) => `- ${problem}`)].join("\n"));
  }

  const inputs: Inputs = {
    source: source as Inputs["source"],
    version: value("version") ?? DEFAULT_WITCHER_VERSION,
    stopOnFailure: stopOnFailure === "true",
    secretJson,
  };
  if (inputs.source === "joystick") {
    return { ...inputs, apiKey: value("apiKey"), configId: value("configId") };
  }
  return { ...inputs, localConfigPath: value("localConfigPath") };
}

function isJsonObject(text: string): boolean {
  try {
    const parsed: unknown = JSON.parse(text);
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed);
  } catch {
    return false;
  }
}
