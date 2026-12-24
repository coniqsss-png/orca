import type { AddRepoExistingWorkspaceSource } from '../../../../../../shared/telemetry/schemas/telemetry-property-schemas'
import type { NestedRepoTelemetryRuntimeKind } from '../../../../../../shared/telemetry/nested-repo-telemetry'
import type { WorktreeFetchOptions } from '@/store/slices/worktrees/listing/worktree-fetch-options'
import type { RepoSlice } from '@/store/repos/repo-state'
import type { AppState } from '@/store/types'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import type { WslHostWindowsDriveRefusal } from '../../../../../../shared/remote-runtime/wsl-hosts/wsl-host-windows-drive-refusal'
import type { ShowNestedRepoReviewArgs } from '../nested-import/useAddRepoNestedReviewState'
import type { OfferWslHost } from './add-repo-local-path-batch'
import { useAddRepoLocalFolderFlow } from './useAddRepoLocalFolderFlow'
import { useAddRepoServerPathFlow } from './useAddRepoServerPathFlow'

export function useAddRepoPathFlows(args: {
  isOpen: boolean
  droppedLocalPath: string
  pickedLocalPaths: readonly string[] | null
  mergeFolder: boolean
  onPickedPathsUnsettled: () => void
  activeRuntimeEnvironmentId: string | null | undefined
  addRepoPath: RepoSlice['addRepoPath']
  addNonGitFolder: RepoSlice['addNonGitFolder']
  openModal: AppState['openModal']
  closeModal: () => void
  fetchWorktrees: (repoId: string, options?: WorktreeFetchOptions) => Promise<unknown>
  scanNestedRepos: RepoSlice['scanNestedRepos']
  setActiveNestedScanId: (scanId: string | null, runtimeEnvironmentId?: string | null) => void
  setNestedScanInProgress: (inProgress: boolean) => void
  showNestedRepoReview: (args: ShowNestedRepoReviewArgs) => void
  getNestedRepoRuntimeKind: (connectionId: string | null) => NestedRepoTelemetryRuntimeKind
  onGitRepoReady: (
    repoId: string,
    source: AddRepoExistingWorkspaceSource,
    executionHostId?: ExecutionHostId
  ) => Promise<void>
  setIsAdding: (isAdding: boolean) => void
  setAddProjectBusyLabel: (label: string | null) => void
  offerWslHost?: OfferWslHost
  onWindowsDriveRefusal: (refusal: WslHostWindowsDriveRefusal) => void
}) {
  const local = useAddRepoLocalFolderFlow({
    isOpen: args.isOpen,
    droppedLocalPath: args.droppedLocalPath,
    pickedLocalPaths: args.pickedLocalPaths,
    mergeFolder: args.mergeFolder,
    onPickedPathsUnsettled: args.onPickedPathsUnsettled,
    activeRuntimeEnvironmentId: args.activeRuntimeEnvironmentId,
    addRepoPath: args.addRepoPath,
    addNonGitFolder: args.addNonGitFolder,
    openModal: args.openModal,
    closeModal: args.closeModal,
    fetchWorktrees: args.fetchWorktrees,
    scanNestedRepos: args.scanNestedRepos,
    setActiveNestedScanId: args.setActiveNestedScanId,
    setNestedScanInProgress: args.setNestedScanInProgress,
    showNestedRepoReview: args.showNestedRepoReview,
    onGitRepoReady: args.onGitRepoReady,
    setIsAdding: args.setIsAdding,
    setAddProjectBusyLabel: args.setAddProjectBusyLabel,
    offerWslHost: args.offerWslHost
  })
  const server = useAddRepoServerPathFlow({
    addRepoPath: args.addRepoPath,
    addNonGitFolder: args.addNonGitFolder,
    mergeFolder: args.mergeFolder,
    activeRuntimeEnvironmentId: args.activeRuntimeEnvironmentId ?? null,
    closeModal: args.closeModal,
    fetchWorktrees: args.fetchWorktrees,
    getNestedRepoRuntimeKind: args.getNestedRepoRuntimeKind,
    scanNestedRepos: args.scanNestedRepos,
    setActiveNestedScanId: args.setActiveNestedScanId,
    setNestedScanInProgress: args.setNestedScanInProgress,
    showNestedRepoReview: args.showNestedRepoReview,
    onGitRepoReady: args.onGitRepoReady,
    setAddProjectBusyLabel: args.setAddProjectBusyLabel,
    onWindowsDriveRefusal: args.onWindowsDriveRefusal
  })
  return { ...local, ...server }
}
