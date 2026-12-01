# Long jobs

A **long job** is work that outlasts one call. Core gives the shape (types in `src/long-job.ts`); it runs nothing.

| Step | Verb | Takes | Answers |
|---|---|---|---|
| Start | the app's own verb, `kind: 'task'` | its inputs | `LongJobStarted`: `{ runId }`, at once |
| Ask | `<family>.status` | `LongJobStatusInput`: `{ runId, waitMs? }` | `LongJob` |
| Stop | `<family>.cancel` | `LongJobCancelInput`: `{ runId }` | `LongJobCancelOutput` |
| Find | `<family>.list` | `LongJobListInput`: `{ state?, limit? }` | `{ jobs }`, newest first |

- **States:** `queued` → `running` → `done` | `failed` | `cancelled`. An ended job never changes.
- **Wait:** with `waitMs` (55 s at most), `status` answers when the job ends or the wait is over. Callers loop on it instead of polling fast.
- **Cancel:** an ended job answers `cancelled: false` and its state; no refusal. A job that stops later answers `cancelled: true, state: 'running'`.
- **Failure:** `state: 'failed'` with `error` (a refusal: kebab `failureMode`, plain message). The `status` call itself succeeded.
- **Unknown run id:** the app refuses by name (`unknown-run`).
- **Events:** name the input `runId`, mark it `logSafe`, and the event carries `ids.run`.
- **Side effects:** `status` and `list` are `read-only`; `cancel` is a write.
