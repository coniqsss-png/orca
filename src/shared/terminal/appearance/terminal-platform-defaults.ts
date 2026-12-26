import { DEFAULT_TERMINAL_FONT_WEIGHT } from './terminal-fonts'

export const DEFAULT_TERMINAL_FONT_FAMILY = 'JetBrains Mono Variable'

const PREVIOUS_TERMINAL_FONT_DEFAULTS = new Set(['sf mono', 'cascadia mono', 'dejavu sans mono'])

// Settings displays this family; buildFontFamily adds the cross-platform fallback chain.
export function defaultTerminalFontFamily(): string {
  return DEFAULT_TERMINAL_FONT_FAMILY
}

export type TerminalFontFamilyDefaultSettings = {
  terminalFontFamily?: string
  terminalFontFamilyDefaultedToJetBrains?: boolean
}

/** Move the previous platform mono defaults to JetBrains Mono once; a later choice stays. */
export function migrateTerminalFontFamilyDefault(
  settings: TerminalFontFamilyDefaultSettings | undefined
): Required<TerminalFontFamilyDefaultSettings> {
  const stored = settings?.terminalFontFamily?.trim() ?? ''
  const alreadyMigrated = settings?.terminalFontFamilyDefaultedToJetBrains === true
  const isPreviousDefault =
    stored.length === 0 || PREVIOUS_TERMINAL_FONT_DEFAULTS.has(stored.toLowerCase())
  return {
    terminalFontFamily:
      !alreadyMigrated && isPreviousDefault
        ? DEFAULT_TERMINAL_FONT_FAMILY
        : stored || DEFAULT_TERMINAL_FONT_FAMILY,
    terminalFontFamilyDefaultedToJetBrains: true
  }
}

// Cascadia Mono has no Medium face, so Windows draws 500 as SemiBold; 400 is its real Regular.
export const WINDOWS_TERMINAL_FONT_WEIGHT = 400

export function defaultTerminalFontWeight(
  platform = typeof process !== 'undefined' ? process.platform : ''
): number {
  return platform === 'win32' ? WINDOWS_TERMINAL_FONT_WEIGHT : DEFAULT_TERMINAL_FONT_WEIGHT
}

export const getDefaultPrimarySelectionMiddleClickPaste = (
  platform = typeof process !== 'undefined' ? process.platform : ''
): boolean => platform === 'linux' || platform === 'darwin'

export const getDefaultTerminalRightClickToPaste = (
  platform = typeof process !== 'undefined' ? process.platform : ''
): boolean => platform === 'win32'
