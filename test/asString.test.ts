import { describe, expect, test } from 'bun:test'
import { asString } from '../shared/utils/asString'

describe('asString', () => {
  test('keeps strings and drops everything else', () => {
    expect(asString('Chi siamo')).toBe('Chi siamo')
    expect(asString('')).toBe('')
    for (const value of [
      null,
      undefined,
      1,
      true,
      {},
      [
        { _type: 'localeString', en: 'x' },
      ],
    ])
      expect(asString(value)).toBeUndefined()
  })
})
