export const DEFAULT_APP_FONT_FAMILY = 'Anthropic Sans'

/** Previous interface default; a stored copy of this value is migrated once. */
export const LEGACY_DEFAULT_APP_FONT_FAMILY = 'Geist'

export type AppFontFamilyDefaultSettings = {
  appFontFamily?: string
  /** One-shot guard: the previous Geist default moves to Anthropic Sans once; later choices stick. */
  appFontFamilyDefaultedToAnthropicSans?: boolean
}

/** Move the old Geist default to Anthropic Sans once; any later choice stays. */
export function migrateAppFontFamilyDefault(
  settings: AppFontFamilyDefaultSettings | undefined
): Required<AppFontFamilyDefaultSettings> {
  const stored = settings?.appFontFamily?.trim() ?? ''
  const alreadyMigrated = settings?.appFontFamilyDefaultedToAnthropicSans === true
  const isLegacyDefault =
    stored.length === 0 || stored.toLowerCase() === LEGACY_DEFAULT_APP_FONT_FAMILY.toLowerCase()
  return {
    appFontFamily:
      !alreadyMigrated && isLegacyDefault
        ? DEFAULT_APP_FONT_FAMILY
        : stored || DEFAULT_APP_FONT_FAMILY,
    appFontFamilyDefaultedToAnthropicSans: true
  }
}
