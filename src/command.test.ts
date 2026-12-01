import { describe, expect, it } from "vitest";
import { buildCommand } from "./command";

describe("buildCommand", () => {
  it("passes the API key in WITCHER_API_KEY, never on the command line", () => {
    const { args, env } = buildCommand(
      { source: "joystick", apiKey: "secret-key", configId: "setup", version: "0.4", stopOnFailure: false },
      { reportPath: "/tmp/report.json", secretsPath: "/tmp/secrets.json" },
    );
    expect(args).toEqual([
      "--yes",
      "witcher@0.4",
      "joystick",
      "--configId",
      "setup",
      "--secret",
      "/tmp/secrets.json",
      "--reporter",
      "json",
      "--output",
      "/tmp/report.json",
    ]);
    expect(args.join(" ")).not.toContain("secret-key");
    expect(env).toEqual({ WITCHER_API_KEY: "secret-key" });
  });

  it("builds a local run with --stop-on-failure", () => {
    const { args, env } = buildCommand(
      { source: "local", localConfigPath: "./root.json", version: "0.4.0", stopOnFailure: true },
      { reportPath: "/tmp/r.json" },
    );
    expect(args).toEqual([
      "--yes",
      "witcher@0.4.0",
      "local",
      "./root.json",
      "--stop-on-failure",
      "--reporter",
      "json",
      "--output",
      "/tmp/r.json",
    ]);
    expect(env).toEqual({});
  });
});
