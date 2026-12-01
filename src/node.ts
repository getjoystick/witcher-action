// Witcher 0.4 needs Node.js 22.13 or later. The action runs Witcher with the node on PATH, which is the runner's
// default unless the workflow uses actions/setup-node.
const MINIMUM = [22, 13] as const;

export function nodeVersionProblem(versionOutput: string): string | undefined {
  const version = versionOutput.trim();
  const match = /^v(\d+)\.(\d+)\./.exec(version);
  if (!match) {
    return "Could not find Node.js on PATH. Add actions/setup-node (node-version: 24) before this step.";
  }
  const [major, minor] = [Number(match[1]), Number(match[2])];
  if (major > MINIMUM[0] || (major === MINIMUM[0] && minor >= MINIMUM[1])) {
    return undefined;
  }
  return (
    `Witcher needs Node.js ${MINIMUM.join(".")} or later, and the node on PATH is Node.js ${version}. ` +
    "Add actions/setup-node (node-version: 24) before this step."
  );
}
