import { describe, expect, it } from 'vitest'
import {
  DEFAULT_APP_FONT_FAMILY,
  LEGACY_DEFAULT_APP_FONT_FAMILY,
  migrateAppFontFamilyDefault
} from './app-font-family'

describe('migrateAppFontFamilyDefault', () => {
  it('moves the old Geist default once and keeps a later explicit choice', () => {
    expect(migrateAppFontFamilyDefault({ appFontFamily: LEGACY_DEFAULT_APP_FONT_FAMILY })).toEqual({
      appFontFamily: DEFAULT_APP_FONT_FAMILY,
      appFontFamilyDefaultedToAnthropicSans: true
    })
    expect(
      migrateAppFontFamilyDefault({
        appFontFamily: LEGACY_DEFAULT_APP_FONT_FAMILY,
        appFontFamilyDefaultedToAnthropicSans: true
      })
    ).toEqual({
      appFontFamily: LEGACY_DEFAULT_APP_FONT_FAMILY,
      appFontFamilyDefaultedToAnthropicSans: true
    })
    expect(migrateAppFontFamilyDefault({ appFontFamily: 'Inter' })).toEqual({
      appFontFamily: 'Inter',
      appFontFamilyDefaultedToAnthropicSans: true
    })
  })
})
