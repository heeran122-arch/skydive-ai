# GitHub Actions startup blocker

## Observed behavior

As of 2026-12-21, pushes to `main` create Actions runs that finish immediately with:

- `conclusion: startup_failure`
- `name: ""`
- `path: BuildFailed`
- `jobs: []`

The latest observed run is [50961045080](https://github.com/heeran122-arch/skydive-ai/actions/runs/50961045080), for commit `01ab04fa5b464d3b94e017dcd297347b05770f6b`. GitHub reports workflow ID `463322068`; the jobs endpoint returns an empty list. New commits after the code audit continue to produce the same pre-job failure.

The same pre-job failure occurred for both the original CI workflow and the separate bootstrap workflow. No checkout, runner, Python, Node, or project test step starts.

## What this rules out

Changing Python tests, JavaScript build commands, runner labels, or workflow steps cannot fix a failure that occurs before GitHub creates a job. The repository workflow files still need normal review, but the current blocker is upstream of those steps.

## Next diagnostic path

1. Preserve the failed run IDs and their API metadata.
2. Ask GitHub Support to inspect the repository's Actions workflow registration and event/job-graph dispatch for workflow ID `463322068`.
3. Include the latest run ID, commit SHA, `startup_failure` conclusion, `BuildFailed` path, and empty jobs response.
4. Do not keep creating replacement workflows as a workaround; they produce the same pre-job failure signature.

Related reports describe the same empty-name, `BuildFailed`, zero-job signature in other repositories. These reports are corroborating examples, not proof of the cause in this repository.
