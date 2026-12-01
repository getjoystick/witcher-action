# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-01

### Changed

- **Runs Witcher 0.4** (the latest 0.4.x by default). Before, the action ran the latest Witcher, so a new Witcher version could change your workflow without warning. Set `version` to pin an exact version.
- **Runs on Node.js 24** (`runs.using: node24`). Node.js 16 and 20 actions are deprecated on GitHub.
- Witcher needs Node.js 22.13 or later on `PATH`. Add `actions/setup-node` before the step. The action stops with a clear message if the Node.js version is too old.
- `dist/` is now on `main`. A release moves the major tag (`v1`) to it.

### Added

- **Job summary**: the counts, and each failed test unit with why it failed.
- `stopOnFailure` input. By default (`false`), all test units run and the summary lists every failure.
- Outputs: `outcome` (`passed`, `failed` or `error`), `exit-code` and `report-path` (Witcher's JSON report).
- A clear error for each exit code: test units failed (1), or Witcher could not run the tests (2).

### Security

- The API key goes to Witcher in `WITCHER_API_KEY`, not on the command line.
- The action no longer prints its inputs. v0.1 printed all inputs, `secretJson` included.
- The secrets file is readable only by the runner user, and the action deletes it when Witcher ends.

## [0.1.0] - 2023-08-14

### Added

- Ability to store and use Witcher secrets as a string in the Github Action secrets
- Validation of provided parameters correction
- Pipelines for publishing and self-testing
- Documentation for using the action
