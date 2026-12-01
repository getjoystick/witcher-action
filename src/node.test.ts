import { describe, expect, it } from "vitest";
import { nodeVersionProblem } from "./node";

describe("nodeVersionProblem", () => {
  it.each(["v22.13.0", "v22.20.1", "v24.9.0", "v26.0.0\n"])("accepts %s", (version) =>
    expect(nodeVersionProblem(version)).toBeUndefined(),
  );
  it.each(["v20.19.5", "v22.12.0", "v18.0.0"])("rejects %s and says how to fix it", (version) => {
    const problem = nodeVersionProblem(version);
    expect(problem).toContain(`Node.js ${version.trim()}`);
    expect(problem).toContain("actions/setup-node");
  });
  it("rejects output it cannot read", () => expect(nodeVersionProblem("")).toContain("Could not find Node.js"));
});
