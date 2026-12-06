# Naming "the thing": which shape to use when

fli-core has two shapes for "the thing" a note or a message is about. Both stay (David's call, 6 Dec 2026, from the shared-drift review). They answer different questions, so pick by the question.

| Shape | Where | Use it when | Example |
|---|---|---|---|
| **Note target** `{app, entityType, entityId}` | `src/note-record.ts` | A **note** is about a record: the thing is stored, listed and found again later. `entityType` and `entityId` are plain strings, synthetic keys allowed. | `{ app: 'flistudio', entityType: 'beat', entityId: 'd13/beat-4' }` |
| **Point and tell** `{kind, id}` | `src/tell.ts` (`TellOpen`, and the `to` address) | A person **points** at what is open in a window, or **tells** a conversation something: the thing is "what is on screen now" or "who gets this". | `open: { kind: 'document', id: 'chapter-2.md' }` |

Rule of thumb: stored and found later → note target. Pointing now, or addressing a send → `{kind, id}`.

**A new caller picks one of these two. Never invent a third shape** (`{type, key}`, `{name, ref}` and the like). If neither fits, say so in fli-core's backlog (`docs/backlog.md`) rather than adding a local one: the review found that two shapes were already one too many for the next reader.

Related: [point-and-tell.md](point-and-tell.md) for the send flow.
