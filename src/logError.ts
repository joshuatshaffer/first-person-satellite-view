/**
 * Generic error handler.
 *
 * We use this function instead of calling console directly so that in the
 * future it is easy to see what places are intentionally throwing away errors.
 */
export function logError(error: unknown) {
  console.error(error);
}
