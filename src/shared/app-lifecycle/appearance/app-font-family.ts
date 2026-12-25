export const DEFAULT_APP_FONT_FAMILY = 'Schibsted Grotesk Variable'

/** Previous interface defaults; a stored copy of either value is migrated once. */
export const LEGACY_DEFAULT_APP_FONT_FAMILY = 'Geist'
export const PREVIOUS_DEFAULT_APP_FONT_FAMILY = 'Anthropic Sans'

const PREVIOUS_DEFAULTS = new Set([
  LEGACY_DEFAULT_APP_FONT_FAMILY.toLowerCase(),
  PREVIOUS_DEFAULT_APP_FONT_FAMILY.toLowerCase(),
  'anthropic-sans'
])

export type AppFontFamilyDefaultSettings = {
  appFontFamily?: string
  /** One-shot guard: the previous Geist default moves to Anthropic Sans once; later choices stick. */
  appFontFamilyDefaultedToAnthropicSans?: boolean
  /** One-shot guard: the previous Anthropic Sans default moves to Schibsted Grotesk once. */
  appFontFamilyDefaultedToSchibsted?: boolean
}

/** Move earlier bundled defaults to Schibsted Grotesk once; any later choice stays. */
export function migrateAppFontFamilyDefault(
  settings: AppFontFamilyDefaultSettings | undefined
): Required<AppFontFamilyDefaultSettings> {
  const stored = settings?.appFontFamily?.trim() ?? ''
  const alreadyMigrated = settings?.appFontFamilyDefaultedToSchibsted === true
  const isPreviousDefault = stored.length === 0 || PREVIOUS_DEFAULTS.has(stored.toLowerCase())
  return {
    appFontFamily:
      !alreadyMigrated && isPreviousDefault
        ? DEFAULT_APP_FONT_FAMILY
        : stored || DEFAULT_APP_FONT_FAMILY,
    appFontFamilyDefaultedToAnthropicSans: true,
    appFontFamilyDefaultedToSchibsted: true
  }
}
