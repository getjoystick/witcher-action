// The job summary, from Witcher's JSON report: the counts, and every failed test unit with why it failed.

export type Outcome = "passed" | "failed" | "error";

export type WitcherReport = {
  durationMs: number;
  error: string | null;
  summary: { total: number; passed: number; failed: number; skipped: number };
  tests: { name: string; suite: string; status: "passed" | "failed" | "skipped"; failures: string[] }[];
};

// Witcher: 0 all passed, 1 test units failed, 2 could not run the tests. Anything else (npx could not install
// Witcher, for example) is an error too.
export function outcomeFromExitCode(code: number): Outcome {
  return code === 0 ? "passed" : code === 1 ? "failed" : "error";
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function renderSummary(outcome: Outcome, report: WitcherReport | undefined): string {
  const lines: string[] = [];
  const counts = report?.summary;
  if (outcome === "error") {
    lines.push("## 🛑 Witcher could not run the tests", "");
    if (!report) {
      lines.push("Witcher did not write a report. See the step log.", "");
      return lines.join("\n");
    }
    if (report.error) {
      lines.push(`<pre>${escapeHtml(report.error)}</pre>`, "");
    }
  } else if (outcome === "failed") {
    lines.push(`## ❌ Witcher: ${counts?.failed ?? "some"} of ${counts?.total ?? "the"} test units failed`, "");
  } else {
    lines.push(`## ✅ Witcher: all ${counts?.total ?? ""} test units passed`, "");
  }
  if (!report) {
    lines.push("Witcher did not write a report. See the step log.", "");
    return lines.join("\n");
  }

  if (report.summary.total === 0) {
    return lines.join("\n");
  }
  lines.push(
    "| Total | Passed | Failed | Skipped | Duration |",
    "| ---: | ---: | ---: | ---: | ---: |",
    `| ${report.summary.total} | ${report.summary.passed} | ${report.summary.failed} | ${report.summary.skipped} | ${(report.durationMs / 1000).toFixed(1)} s |`,
    "",
  );

  const failed = report.tests.filter((test) => test.status === "failed");
  if (failed.length > 0) {
    lines.push("### Failed test units", "");
    for (const test of failed) {
      lines.push(`### ${escapeHtml(test.name)} <sub>(${escapeHtml(test.suite)})</sub>`, "");
      if (test.failures.length > 0) {
        lines.push(`<pre>${escapeHtml(test.failures.join("\n"))}</pre>`, "");
      }
    }
  }
  const skipped = report.tests.filter((test) => test.status === "skipped");
  if (skipped.length > 0) {
    lines.push(
      "### Did not run",
      "",
      ...skipped.map((test) => `- ${escapeHtml(test.name)} (${escapeHtml(test.suite)})`),
      "",
    );
  }
  return lines.join("\n");
}
