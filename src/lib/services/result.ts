/**
 * The result shape every service function and server action returns.
 * Failures carry a human-readable message (and optionally the field it
 * belongs to) so the UI can show the error beside its trigger.
 */

export type ServiceResult<T = undefined> =
  { ok: true; data: T } | { ok: false; error: string; field?: string };

/** Actions return the same shape; `data` is whatever the service produced. */
export type ActionResult<T = undefined> = ServiceResult<T>;
