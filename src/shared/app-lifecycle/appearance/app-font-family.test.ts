import { describe, expect, it } from 'vitest'
import {
  DEFAULT_APP_FONT_FAMILY,
  LEGACY_DEFAULT_APP_FONT_FAMILY,
  PREVIOUS_DEFAULT_APP_FONT_FAMILY,
  migrateAppFontFamilyDefault
} from './app-font-family'

describe('migrateAppFontFamilyDefault', () => {
  it('moves earlier interface defaults once and keeps a later explicit choice', () => {
    expect(migrateAppFontFamilyDefault({ appFontFamily: LEGACY_DEFAULT_APP_FONT_FAMILY })).toEqual({
      appFontFamily: DEFAULT_APP_FONT_FAMILY,
      appFontFamilyDefaultedToAnthropicSans: true,
      appFontFamilyDefaultedToSchibsted: true
    })
    expect(
      migrateAppFontFamilyDefault({ appFontFamily: PREVIOUS_DEFAULT_APP_FONT_FAMILY })
    ).toEqual({
      appFontFamily: DEFAULT_APP_FONT_FAMILY,
      appFontFamilyDefaultedToAnthropicSans: true,
      appFontFamilyDefaultedToSchibsted: true
    })
    expect(
      migrateAppFontFamilyDefault({
        appFontFamily: LEGACY_DEFAULT_APP_FONT_FAMILY,
        appFontFamilyDefaultedToSchibsted: true
      })
    ).toEqual({
      appFontFamily: LEGACY_DEFAULT_APP_FONT_FAMILY,
      appFontFamilyDefaultedToAnthropicSans: true,
      appFontFamilyDefaultedToSchibsted: true
    })
    expect(migrateAppFontFamilyDefault({ appFontFamily: 'Inter' })).toEqual({
      appFontFamily: 'Inter',
      appFontFamilyDefaultedToAnthropicSans: true,
      appFontFamilyDefaultedToSchibsted: true
    })
  })
})
