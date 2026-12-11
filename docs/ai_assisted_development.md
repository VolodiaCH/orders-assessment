# AI-Assisted Development Summary

How AI tools were integrated into the engineering workflow for this assessment, and how architectural ownership, verification, and final decisions remained human-led.

## Multi-Tool Workflow & Division of Roles

Rather than relying on a single AI assistant to generate the entire project in one pass, different tools were assigned distinct roles based on their strengths:

1. **Architecture & Planning Partner (Google Gemini):** Used for its large context window to analyze the assessment brief, challenge requirements, and design the system architecture, database schema, state machines, and concurrency boundaries. Design decisions were iterative: some originated from the engineer and were refined during discussion, while others were proposed by the assistant and adapted to fit the scope. Once a design slice was agreed upon, detailed, context-rich prompts were prepared for clean execution sessions.
2. **Skeptical Second Opinion (ChatGPT):** Used as an independent critic whenever a technical trade-off or architectural choice felt ambiguous. Presenting edge cases and alternative approaches to a skeptical reviewer helped surface hidden flaws early before committing to an implementation path.
3. **Implementation Agents (Google Antigravity & Claude Code):** Used as primary coding assistants for incremental execution (Antigravity on day one, Claude Code thereafter). Each task was executed in a clean context scoped to a single concern (shared pricing/stock rules, persistence layer, payment/refund transitions, background workers, frontend containers/views, and integration tests), keeping diffs small enough for thorough manual review.
4. **Pre-Commit Verification Gate (`/pre-commit-review` skill):** A custom project-specific review skill (`.claude/skills/pre-commit-review/SKILL.md`, configured with `disable-model-invocation: true`) was triggered manually before commits. It reads the standing architecture and business-rules docs, inspects the `git diff`, and reports `Blocker`, `Warning`, and `Suggestion` findings with file references while being strictly forbidden from modifying or committing files.

## Where AI Accelerated Delivery

- **Speed without sacrificing structure:** Building a full-stack monorepo with dual state machines, integer minor-unit pricing/VAT math, row-level locking, savepoint-isolated background workers, and a clean container/view React frontend within a tight time budget would have required either significantly more time or painful compromises in code structure if written entirely by hand.
- **Early alignment on invariants:** `docs/architecture_document.md` and `docs/business_rules_conventions.md` were drafted before feature implementation and served as standing constraints for every subsequent prompt and code review.
- **Concurrency & worker test generation:** AI assisted in writing focused integration tests against a real PostgreSQL test database covering last-unit stock races, duplicate payment/refund attempts, multi-worker `SKIP LOCKED` races, savepoint batch isolation, and backorder stock restoration (`stock_decrement` vs. `quantity`).
- **Grounded documentation:** Documentation files were produced by inspecting actual migrations, services, workers, and repository queries rather than summarizing from memory.

## Where Engineering Ownership Stayed Human-Led

- **Incremental, reviewed commits:** Every feature, fix, and test suite was landed as a scoped commit after reading the diff, testing behavior, and applying manual adjustments or follow-up prompts where needed.
- **Advisory review, human approval:** The `/pre-commit-review` agent could only report findings; deciding which suggestions to accept, defer, or reject remained a human decision (for example, adding deterministic ascending `id` ordering before `FOR UPDATE` to prevent multi-item deadlocks, or clearing cart state on customer switch/sign-out).
- **Real database verification over assumptions:** Integration tests run against a live PostgreSQL instance rather than mocked repositories, ensuring locking and transaction guarantees were verified empirically before accepting a change.
- **Explicit scope & trade-off management:** Boundaries such as full-refund-only support, prioritizing backend concurrency/financial invariants over frontend unit tests, client-side ownership checks while full auth/RBAC is out of scope, and in-process workers were deliberate engineering calls documented with clear production evolution paths.

## Representative Workflow Examples

1. **Architecture & ambiguity check:** Reviewing the assessment brief to separate core financial/concurrency invariants from out-of-scope features, defining the decoupled `orderStatus` and `paymentStatus` state machines, and documenting assumptions before writing application code.
2. **Scoped implementation prompt:** Passing a self-contained specification to implement transactional order creation (locking referenced product rows in ascending `id` order, validating currency and stock availability, computing minor-unit pricing/VAT snapshots via `@orders/shared`, and persisting `stock_decrement`).
3. **Independent trade-off validation:** Challenging whether to introduce a client data-fetching library (such as React Query) or a state manager versus keeping thin React contexts/hooks for the assessment's limited resource surface.
4. **Pre-commit & concurrency verification:** Running `/pre-commit-review` on staged changes and executing concurrent Vitest suites against PostgreSQL to confirm zero overselling, zero deadlocks, and isolated worker retries.
