# Eazzio Training — AGENTS.md

## Project Scope
- **Standalone app:** `/home/rahul-kumar/Desktop/Eazzio-Training/` (`web/`, `backend/`, `mobile/`, `docs/`).
- **`Eazzio-official`:** Gets only an overview page at `/training`, styled like other product pages, linking to the standalone app.
- **Other Desktop projects:** Read-only references. Copy patterns, never secrets.

## Hard Rules
1. Never copy secrets between projects, even if asked for "all". Ask the user to add them.
2. Never print secret values or commit `.env` files. Maintain `.env.example` with variable names only.
3. One API (`backend/`) serves both `web/` and `mobile/`. Business rules live in the backend only.
4. Verify payments on the server, calculate amounts on the server, make webhooks idempotent, and prevent overselling seats.
5. Validate and rate limit all public inputs. Show times in IST and visitor's local time. Accept E.164 international phone numbers.
6. Do not invent refund, GST, pricing, or trainer details; mark them as placeholders.
7. No push, merge, deploy, package publish, or production database change without explicit approval.
8. "Done" requires proof (command + output, test result, or screenshot). Otherwise mark `Not tested`.
9. Update `docs/TASKS.md` after each task.
