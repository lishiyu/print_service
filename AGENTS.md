# Repository Guidelines

## Project Structure & Module Organization
This repository is currently unscaffolded, so keep the root clean as code is added. Use `src/` for application code, `tests/` for automated tests, `assets/` for sample files or static fixtures, and `scripts/` for local automation. Prefer feature-focused subpackages such as `src/print_service/queue.py` instead of large catch-all modules. Avoid placing runtime code, test data, and one-off scripts directly in the repository root.

## Build, Test, and Development Commands
No build or test toolchain is committed yet. When introducing one, expose a small, stable command surface and document it in the root `README`:

- `make run` to start the service locally
- `make test` to run the full test suite
- `make lint` to run static checks
- `make fmt` to apply formatting

If you use another runner such as `npm`, `just`, or `poetry`, keep the command intent the same so contributors do not need to relearn basic workflows.

## Coding Style & Naming Conventions
Use 4 spaces for Python and 2 spaces for YAML, JSON, and Markdown. Name modules and files with `snake_case`, classes with `PascalCase`, and constants with `UPPER_SNAKE_CASE`. Prefer clear names such as `submit_print_job()` over abbreviations. Add formatter and linter configuration with the first production code change, and keep generated files out of version control unless they are required for builds.

## Testing Guidelines
Mirror the source tree under `tests/`; for example, `src/print_service/worker.py` should have tests in `tests/print_service/test_worker.py`. Name tests by behavior, such as `test_retries_failed_job`. Cover both expected success paths and failure handling. Do not merge new logic without automated tests or a short note in the pull request explaining why tests are deferred.

## Commit & Pull Request Guidelines
There is no local Git history yet, so start with Conventional Commits: `feat: add print queue worker`, `fix: reject empty print payload`. Keep commits focused and reviewable. Pull requests should include a short summary, testing notes, linked issue or task ID when available, and screenshots or logs for user-visible or operational changes.

## Security & Configuration Tips
Do not commit printer credentials, API keys, or environment-specific endpoints. Store local settings in untracked files such as `.env`, and provide a sanitized `.env.example` once configuration is introduced.
