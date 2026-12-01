/**
 * Narrow a projected localized field to the string it is at runtime.
 *
 * @remarks
 * `title[$lang]` selects one locale with a dynamic key. Sanity typegen cannot type that and infers an array of
 * locale objects, although the value is a string (or `null`). Reading such a field through this helper keeps the
 * code type-correct with both the generated types and the checked-in fallback types.
 */
export function asString(value: unknown) {
  return typeof value === 'string'
    ? value
    : undefined
}
