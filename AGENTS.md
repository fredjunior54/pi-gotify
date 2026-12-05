# Pi Gotify

## Notification contract

- Send one final-status alert on `agent_settled`, after retries and queued continuations finish. This alert does not imply success.
- Send a question alert when the interactive `ask_user_question` tool is called. Do not intercept the tool or alert for its follow-up editor.
- Send every notification with numeric priority `6`. Do not send response text, question text, tool arguments, or project paths.
- Read `piGotify.url` and `piGotify.appToken` only from the active Pi profile's global `settings.json`. Do not use project settings or log credentials. Authenticate with `X-Gotify-Key`, not a query parameter.

## Verification and versioning

Run `node --test`, `bash -n scripts/bump-version.sh`, and `git diff --check`.

After each iteration that changes source or documentation:

1. Run `./scripts/bump-version.sh` exactly once. It increments only the patch in `package.json`, the single source of truth, and updates the version shown in `README.md`. If a new version display is added, keep it synchronized through the same script.
2. Verify the version displays, review the diff, stage only the intended files, and check the staged paths.
3. Commit with a concise American English Conventional Commit subject that describes the change and includes an emoji. Push to the configured remote. If the push fails, report it and stop.

Only the repository owner changes major or minor versions. Do not bump for read-only, planning-only, or no-change work.
