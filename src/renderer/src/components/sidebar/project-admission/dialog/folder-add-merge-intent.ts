import type { NestedRepoScanResult } from '../../../../../../shared/project/groups/project-group-types'

export type FolderAddIntent = 'split' | 'merge'

export type NestedFolderAddDecision = 'git' | 'nested-review' | 'confirm-folder' | 'merge-folder'

export function folderAddIntentFromMergeFlag(merge: boolean | undefined): FolderAddIntent {
  return merge === true ? 'merge' : 'split'
}

/** Merge keeps a parent folder as one project even when nested Git repos are present. */
export function nestedFolderAddDecision(
  intent: FolderAddIntent,
  scan: Pick<NestedRepoScanResult, 'selectedPathKind' | 'repos'> | null
): NestedFolderAddDecision {
  if (!scan || scan.selectedPathKind === 'git_repo') {
    return 'git'
  }
  if (intent === 'merge') {
    return 'merge-folder'
  }
  if (scan.repos.length > 0) {
    return 'nested-review'
  }
  return 'confirm-folder'
}
