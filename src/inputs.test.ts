import { describe, expect, it } from "vitest";
import { DEFAULT_WITCHER_VERSION, parseInputs } from "./inputs";

const from = (values: Record<string, string>) => (name: string) => values[name] ?? "";

describe("parseInputs", () => {
  it("reads a Joystick run, with the default Witcher version and stopOnFailure off", () => {
    expect(parseInputs(from({ source: "joystick", apiKey: "key", configId: "setup" }))).toEqual({
      source: "joystick",
      apiKey: "key",
      configId: "setup",
      version: DEFAULT_WITCHER_VERSION,
      stopOnFailure: false,
      secretJson: undefined,
    });
    expect(DEFAULT_WITCHER_VERSION).toBe("0.4");
  });

  it("reads a local run with a version, stopOnFailure and secrets", () => {
    expect(
      parseInputs(
        from({
          source: "local",
          localConfigPath: "./root.json",
          version: "0.4.0",
          stopOnFailure: "TRUE",
          secretJson: '{"initialTestRunVariables":{}}',
        }),
      ),
    ).toEqual({
      source: "local",
      localConfigPath: "./root.json",
      version: "0.4.0",
      stopOnFailure: true,
      secretJson: '{"initialTestRunVariables":{}}',
    });
  });

  it("lists every problem at once", () => {
    expect(() => parseInputs(from({ source: "joystick", localConfigPath: "x", stopOnFailure: "yes" }))).toThrow(
      [
        "Invalid inputs:",
        "- apiKey is required when source is joystick.",
        "- configId is required when source is joystick.",
        "- localConfigPath is only for source local.",
        '- stopOnFailure must be "true" or "false".',
      ].join("\n"),
    );
  });

  it("rejects an unknown source and Joystick inputs for a local run", () => {
    expect(() => parseInputs(from({ source: "remote" }))).toThrow('- source must be "joystick" or "local".');
    expect(() => parseInputs(from({ source: "local", localConfigPath: "x", apiKey: "k" }))).toThrow(
      "- apiKey is only for source joystick.",
    );
  });

  it("rejects secretJson that is not a JSON object, without showing its content", () => {
    for (const secretJson of ["not json s3cret", "[1]", '"text"']) {
      let message = "";
      try {
        parseInputs(from({ source: "local", localConfigPath: "x", secretJson }));
      } catch (e) {
        message = (e as Error).message;
      }
      expect(message).toContain("- secretJson must be a JSON object.");
      expect(message).not.toContain("s3cret");
    }
  });
});
