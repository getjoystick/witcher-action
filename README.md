# Witcher API Test GitHub Action

Run your [Witcher](https://github.com/getjoystick/witcher) API tests in GitHub Actions.

By default, every test unit runs, also after a failure. When the run ends:

- The step log shows every failure, and the job summary lists each failed test unit and why it failed. You see all failures from one run.
- The step fails if one or more test units failed, or if Witcher could not run the tests. This stops the job, as a failed test should.

## Usage

### Configs on Joystick

```yaml
jobs:
  api-test:
    runs-on: ubuntu-latest
    steps:
      # Witcher needs Node.js 22.13 or later.
      - uses: actions/setup-node@v7
        with:
          node-version: 24

      - name: Run Witcher API tests
        uses: getjoystick/witcher-action@v1
        with:
          source: joystick
          apiKey: ${{ secrets.API_TEST_JOYSTICK_API_KEY }}
          configId: "root-config-id"
          # Optional: the Witcher secrets file, as JSON.
          secretJson: ${{ secrets.API_TEST_SECRETS_JSON }}
```

### Configs in your repository

```yaml
jobs:
  api-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24

      - name: Run Witcher API tests
        uses: getjoystick/witcher-action@v1
        with:
          source: local
          localConfigPath: ./api-tests/root.json
          secretJson: ${{ secrets.API_TEST_SECRETS_JSON }}
```

## Inputs

| Name              | Required                  | Default | Description                                                                                                        |
| ----------------- | ------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------ |
| `source`          | Yes                       |         | Where the test configs are: `joystick` or `local`.                                                                 |
| `apiKey`          | If `source` is `joystick` |         | The Joystick environment API key. Use a GitHub secret.                                                             |
| `configId`        | If `source` is `joystick` |         | The Joystick config ID of the setup config.                                                                        |
| `localConfigPath` | If `source` is `local`    |         | The path to the setup config file.                                                                                 |
| `secretJson`      | No                        |         | The [Witcher secrets file](https://github.com/getjoystick/witcher#secrets), as a JSON string. Use a GitHub secret. |
| `stopOnFailure`   | No                        | `false` | `true` stops the run at the first test unit that fails. The test units after it do not run.                        |
| `version`         | No                        | `0.4`   | The witcher npm version to run. `0.4` is the latest 0.4.x. Set an exact version, such as `0.4.0`, to pin it.       |

## Outputs

| Name          | Description                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `outcome`     | `passed`, `failed` (one or more test units failed) or `error` (Witcher could not run the tests). |
| `exit-code`   | Witcher's exit code: `0` passed, `1` test units failed, `2` Witcher could not run the tests.     |
| `report-path` | The path of Witcher's JSON report. It is not set if Witcher did not write a report.              |

To run more steps after a failure, for example to upload the report, add `continue-on-error: true` and an `id` to the Witcher step. Then use `steps.<id>.outputs.outcome` in the next steps.

## Secrets

- The action gives the API key to Witcher in the `WITCHER_API_KEY` environment variable, not on the command line.
- The action writes `secretJson` to a file that only the runner user can read. It deletes the file when Witcher ends.
- Witcher removes secret values from its output and its report.

## Requirements

- Node.js 22.13 or later on `PATH`. Add `actions/setup-node` before this step, as in the examples. If the Node.js version is too old, the action stops and tells you this.
- A GitHub-hosted or self-hosted runner that can run `npx`.

## Upgrade from v0.1

- Change `getjoystick/witcher-action@v0.1` to `getjoystick/witcher-action@v1`.
- Add `actions/setup-node` with `node-version: 24` before the step.
- v1 runs Witcher 0.4. Read the [Witcher 0.4.0 upgrade notes](https://github.com/getjoystick/witcher/blob/main/CHANGELOG.md) before you upgrade. Some checks that passed before can fail now, because they did not check what they said.
- v0.1 ran the latest Witcher. v1 runs the latest 0.4.x, so a new Witcher minor version does not change your workflow without a change to `version`.

## Development

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build   # commit dist/ with your change: workflows run dist/index.mjs
```

To release, publish a GitHub release with a `vX.Y.Z` tag. The Release workflow then moves the major tag (`vX`) to it.
