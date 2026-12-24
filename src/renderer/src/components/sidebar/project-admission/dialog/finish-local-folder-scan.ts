import { isGitRepoKind } from '../../../../../../shared/repository/repo-kind'
import type { NestedRepoScanResult } from '../../../../../../shared/project/groups/project-group-types'
import type { AddRepoExistingWorkspaceSource } from '../../../../../../shared/telemetry/schemas/telemetry-property-schemas'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import type { WorktreeFetchOptions } from '@/store/slices/worktrees/listing/worktree-fetch-options'
import type { RepoSlice } from '@/store/repos/repo-state'
import type { AppState } from '@/store/types'
import type { ShowNestedRepoReviewArgs } from '../nested-import/useAddRepoNestedReviewState'
import { confirmNonGitFolderAdd } from './non-git-folder-confirmation'
import { addRepoBusyLabels } from './add-repo-busy-labels'
import { nestedFolderAddDecision, type FolderAddIntent } from './folder-add-merge-intent'
import type {
  LocalPathAddMode,
  LocalPathAddResult,
  PausedLocalPathAdd
} from './add-repo-local-path-batch'
import { worktreeRefreshOptions } from '../host-selection/add-repo-runtime-owner'

export async function finishLocalFolderScan(args: {
  path: string
  source: AddRepoExistingWorkspaceSource
  scan: NestedRepoScanResult | null
  intent: FolderAddIntent
  mode: LocalPathAddMode
  isCurrent: () => boolean
  activeRuntimeEnvironmentId: string | null | undefined
  addRepoPath: RepoSlice['addRepoPath']
  addNonGitFolder: RepoSlice['addNonGitFolder']
  openModal: AppState['openModal']
  closeModal: () => void
  fetchWorktrees: (repoId: string, options?: WorktreeFetchOptions) => Promise<unknown>
  showReview: (
    extra: Pick<ShowNestedRepoReviewArgs, 'scan' | 'inProgress' | 'reportProject'>
  ) => void
  onGitRepoReady: (
    repoId: string,
    source: AddRepoExistingWorkspaceSource,
    executionHostId?: ExecutionHostId
  ) => Promise<void>
  setAddProjectBusyLabel: (label: string | null) => void
}): Promise<LocalPathAddResult> {
  const decision = nestedFolderAddDecision(args.intent, args.scan)
  if (decision !== 'git' && args.mode === 'batch' && decision !== 'merge-folder') {
    return { status: 'skipped' }
  }
  if (decision === 'nested-review' && args.scan) {
    const scan = args.scan
    const projectAdded = new Promise<PausedLocalPathAdd | null>((reportProject) =>
      args.showReview({ scan, inProgress: false, reportProject })
    )
    return { status: 'paused', projectAdded }
  }
  if (decision === 'confirm-folder') {
    args.closeModal()
    const folder = confirmNonGitFolderAdd(args.openModal, args.path)
    return {
      status: 'paused',
      projectAdded: folder.then((repo) => (repo ? { repo } : null))
    }
  }
  if (decision === 'merge-folder') {
    args.setAddProjectBusyLabel(addRepoBusyLabels.openingFolder())
    const repo = await args.addNonGitFolder(args.path, {
      runtimeEnvironmentId: args.activeRuntimeEnvironmentId ?? null
    })
    if (!args.isCurrent()) {
      return { status: 'cancelled' }
    }
    if (!repo) {
      return { status: 'failed' }
    }
    args.closeModal()
    return { status: 'completed', repo }
  }
  args.setAddProjectBusyLabel(addRepoBusyLabels.openingProject())
  const repo = await args.addRepoPath(args.path, undefined, {
    runtimeEnvironmentId: args.activeRuntimeEnvironmentId ?? null
  })
  if (!args.isCurrent()) {
    return { status: 'cancelled' }
  }
  if (!repo) {
    return { status: 'failed' }
  }
  if (isGitRepoKind(repo)) {
    const ownerOptions = worktreeRefreshOptions(args.activeRuntimeEnvironmentId ?? null)
    await args.fetchWorktrees(repo.id, ownerOptions)
    if (!args.isCurrent()) {
      return { status: 'cancelled' }
    }
    if (args.mode === 'batch') {
      return { status: 'completed', repo }
    }
    await args.onGitRepoReady(repo.id, args.source, ownerOptions.executionHostId)
  } else {
    args.closeModal()
  }
  return { status: 'completed', repo }
}
