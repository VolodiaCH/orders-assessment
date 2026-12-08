---
name: pre-commit-review
description: Reviews current Git changes for bugs, domain invariant violations, architectural issues, and production extensibility in the Orders Module. Use before committing changes.
disable-model-invocation: true
---

# Pre-Commit Review

Review the current uncommitted changes in the Orders Module project.

## Context

Read first:

- `docs/architecture.md`
- `docs/business-rules.md`

## Procedure

1. Inspect `git status`, `git diff`, and `git diff --cached`.
2. Inspect modified, staged, unstaged, and untracked files.
3. Review changes against project documentation and conventions.
4. Identify bugs, domain invariant violations, architectural issues,
   regressions, and production extensibility problems.
5. Verify findings against actual code before reporting.

## Review Principles

- Treat this as a pragmatic engineering MVP, not an enterprise system.
- Do not flag intentional MVP simplifications unless they violate
  boundaries or block future production extensibility.
- Pay particular attention to money calculations, VAT, discounts,
  coupons, order snapshots, and payment/email failure handling.
- Enforce clean `shared / web / api` boundaries.
- Flag SOLID violations, god functions, swallowed errors,
  and unhandled edge cases.
- Report only actionable findings with file paths and line references.

## Constraints

- Never modify files.
- Never refactor or automatically fix issues.
- Never stage or commit changes.

## Output

1. Summary (1–2 sentences).
2. Findings grouped by Blocker, Warning, Suggestion.
3. Extensibility & MVP Check.
4. Verdict:
   - NOT COMMIT-READY — explain required fixes.
   - COMMIT-READY — provide a Conventional Commit message.
