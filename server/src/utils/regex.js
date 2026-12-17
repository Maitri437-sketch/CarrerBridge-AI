/**
 * Escapes special RegExp characters in user-supplied search strings
 * to prevent RegExp syntax errors and ReDoS.
 */
export const escapeRegex = (value = '') =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
