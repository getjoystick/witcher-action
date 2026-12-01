import { describe, expect, it } from "vitest";
import { outcomeFromExitCode, renderSummary, type WitcherReport } from "./summary";

const report = (tests: WitcherReport["tests"], error: string | null = null): WitcherReport => ({
  durationMs: 2500,
  error,
  summary: {
    total: tests.length,
    passed: tests.filter((t) => t.status === "passed").length,
    failed: tests.filter((t) => t.status === "failed").length,
    skipped: tests.filter((t) => t.status === "skipped").length,
  },
  tests,
});

describe("outcomeFromExitCode", () => {
  it("maps Witcher's exit codes", () => {
    expect(outcomeFromExitCode(0)).toBe("passed");
    expect(outcomeFromExitCode(1)).toBe("failed");
    expect(outcomeFromExitCode(2)).toBe("error");
    expect(outcomeFromExitCode(127)).toBe("error");
  });
});

describe("renderSummary", () => {
  it("shows the counts and each failed test unit with why it failed, HTML-escaped", () => {
    const md = renderSummary(
      "failed",
      report([
        { name: "List widgets", suite: "units", status: "passed", failures: [] },
        {
          name: "Get <widget>",
          suite: "units",
          status: "failed",
          failures: ['Assertion Failed for "responseBody.name": Responded with <b>.', "Status code 500"],
        },
        { name: "Delete widget", suite: "cleanup", status: "skipped", failures: [] },
      ]),
    );
    expect(md).toContain("## ❌ Witcher: 1 of 3 test units failed");
    expect(md).toContain("| 3 | 1 | 1 | 1 | 2.5 s |");
    expect(md).toContain("### Get &lt;widget&gt; <sub>(units)</sub>");
    expect(md).toContain(
      "<pre>Assertion Failed for &quot;responseBody.name&quot;: Responded with &lt;b&gt;.\nStatus code 500</pre>",
    );
    expect(md).toContain("Delete widget");
  });

  it("says when all test units passed", () => {
    const md = renderSummary("passed", report([{ name: "a", suite: "s", status: "passed", failures: [] }]));
    expect(md).toContain("## ✅ Witcher: all 1 test units passed");
    expect(md).not.toContain("<pre>");
  });

  it("shows the error when Witcher could not run the tests", () => {
    const md = renderSummary("error", report([], "Could not connect to the database (TLS)."));
    expect(md).toContain("## 🛑 Witcher could not run the tests");
    expect(md).toContain("<pre>Could not connect to the database (TLS).</pre>");
    expect(md).not.toContain("| Total |");
  });

  it("works without a report", () => {
    const md = renderSummary("error", undefined);
    expect(md).toContain("## 🛑 Witcher could not run the tests");
    expect(md).toContain("Witcher did not write a report. See the step log.");
  });
});
