/**
 * Shared shape for operations that either succeed with some payload `T`
 * or fail with a user-facing error message.
 */
export type ActionResult<T = unknown> =
  | ({ ok: true } & T)
  | { ok: false; error: string };
