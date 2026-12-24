import { useCallback, useRef } from 'react'
import { toast } from 'sonner'
import { track } from '@/diagnostics/telemetry/telemetry'
import {
  buildNestedRepoScanTelemetry,
  createNestedRepoTelemetryAttemptId
} from '../../../../../../shared/telemetry/nested-repo-telemetry'
import type { AddRepoExistingWorkspaceSource } from '../../../../../../shared/telemetry/schemas/telemetry-property-schemas'
import type { WorktreeFetchOptions } from '@/store/slices/worktrees/listing/worktree-fetch-options'
import type { RepoSlice } from '@/store/repos/repo-state'
import type { AppState } from '@/store/types'
import type { ShowNestedRepoReviewArgs } from '../nested-import/useAddRepoNestedReviewState'
import { createNestedRepoScanId } from './add-repo-dialog-types'
import type { FolderAddIntent } from './folder-add-merge-intent'
import { finishLocalFolderScan } from './finish-local-folder-scan'
import { translate } from '@/i18n/i18n'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import { addRepoBusyLabels } from './add-repo-busy-labels'
import {
  addLocalPathsForGeneration,
  useDroppedLocalPathAutoAdd,
  usePickedLocalPathsAutoAdd,
  type LocalPathAddMode,
  type LocalPathAddResult,
  type OfferWslHost
} from './add-repo-local-path-batch'
import { pickAndAddLocalFolders } from './pick-and-add-local-folders'
import { runWithFinally } from '@/lib/run-with-finally'

export function useAddRepoLocalFolderFlow({
  isOpen,
  droppedLocalPath,
  pickedLocalPaths = null,
  mergeFolder = false,
  onPickedPathsUnsettled,
  activeRuntimeEnvironmentId,
  addRepoPath,
  addNonGitFolder,
  openModal,
  closeModal,
  fetchWorktrees,
  scanNestedRepos,
  setActiveNestedScanId,
  setNestedScanInProgress,
  showNestedRepoReview,
  onGitRepoReady,
  setIsAdding,
  setAddProjectBusyLabel,
  offerWslHost
}: {
  isOpen: boolean
  droppedLocalPath: string
  pickedLocalPaths?: readonly string[] | null
  mergeFolder?: boolean
  /** Close a suppressed start dialog when pre-picked paths finish without opening nested review or another modal. */
  onPickedPathsUnsettled?: () => void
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
  onGitRepoReady: (
    repoId: string,
    source: AddRepoExistingWorkspaceSource,
    executionHostId?: ExecutionHostId
  ) => Promise<void>
  setIsAdding: (isAdding: boolean) => void
  setAddProjectBusyLabel: (label: string | null) => void
  /** True when it held this single local path to offer running its WSL distro as a host. */
  offerWslHost?: OfferWslHost
}): {
  handleBrowse: () => Promise<void>
  handleMergeFolder: () => Promise<void>
  resetLocalFolderFlow: () => void
  handleAddLocalPath: (path: string, source: AddRepoExistingWorkspaceSource) => Promise<unknown>
} {
  const localAddGenRef = useRef(0)
  const folderAddIntentRef = useRef<FolderAddIntent>(mergeFolder ? 'merge' : 'split')
  const droppedLocalPathHandledRef = useRef<string | null>(null)
  const pickedLocalPathsHandledRef = useRef<readonly string[] | null>(null)

  const resetLocalFolderFlow = useCallback((): void => {
    localAddGenRef.current++
    droppedLocalPathHandledRef.current = null
    pickedLocalPathsHandledRef.current = null
    folderAddIntentRef.current = mergeFolder ? 'merge' : 'split'
  }, [mergeFolder])

  const clearNestedScanState = useCallback((): void => {
    setNestedScanInProgress(false)
    setActiveNestedScanId(null)
  }, [setActiveNestedScanId, setNestedScanInProgress])

  const finishAddAttempt = useCallback(
    (gen?: number): void => {
      if (gen === undefined || gen === localAddGenRef.current) {
        clearNestedScanState()
        setIsAdding(false)
        setAddProjectBusyLabel(null)
      }
    },
    [clearNestedScanState, setAddProjectBusyLabel, setIsAdding]
  )

  const addLocalPathForGeneration = useCallback(
    async (
      path: string,
      source: AddRepoExistingWorkspaceSource,
      gen: number,
      mode: LocalPathAddMode = 'single'
    ): Promise<LocalPathAddResult> => {
      if (activeRuntimeEnvironmentId?.trim()) {
        toast.error(
          translate(
            'auto.components.sidebar.useAddRepoLocalFolderFlow.7ab10e4974',
            'Use a host path to add projects from a remote host.'
          )
        )
        closeModal()
        return { status: 'paused' }
      }
      setAddProjectBusyLabel(addRepoBusyLabels.scanningRepositories())
      return runWithFinally(
        async () => {
          const attemptId = createNestedRepoTelemetryAttemptId()
          const scanId = createNestedRepoScanId()
          const showReview = (
            extra: Pick<ShowNestedRepoReviewArgs, 'scan' | 'inProgress' | 'reportProject'>
          ): void =>
            showNestedRepoReview({
              ...extra,
              selectedPath: path,
              connectionId: null,
              attemptId,
              runtimeKind: 'local',
              scanId,
              runtimeEnvironmentId: activeRuntimeEnvironmentId
            })
          setActiveNestedScanId(scanId, activeRuntimeEnvironmentId ?? null)
          setNestedScanInProgress(true)
          const intent = mergeFolder ? 'merge' : folderAddIntentRef.current
          const scan = await scanNestedRepos(path, undefined, {
            scanId,
            runtimeEnvironmentId: activeRuntimeEnvironmentId ?? null,
            onProgress:
              mode === 'batch' || intent === 'merge'
                ? undefined
                : (progressScan) => {
                    if (
                      gen !== localAddGenRef.current ||
                      progressScan.selectedPathKind !== 'non_git_folder' ||
                      progressScan.repos.length === 0
                    ) {
                      return
                    }
                    showReview({ scan: progressScan, inProgress: true })
                  }
          })
          if (gen !== localAddGenRef.current) {
            return { status: 'cancelled' }
          }
          clearNestedScanState()
          track(
            'add_repo_nested_scan_result',
            buildNestedRepoScanTelemetry({
              attemptId,
              surface: 'sidebar',
              runtimeKind: 'local',
              scan
            })
          )
          return finishLocalFolderScan({
            path,
            source,
            scan,
            intent,
            mode,
            isCurrent: () => gen === localAddGenRef.current,
            runtimeEnvironmentId: activeRuntimeEnvironmentId,
            addRepoPath,
            addNonGitFolder,
            openModal,
            closeModal,
            fetchWorktrees,
            showReview,
            onGitRepoReady,
            setAddProjectBusyLabel
          })
        },
        () => {
          if (gen === localAddGenRef.current) {
            clearNestedScanState()
          }
        }
      )
    },
    [
      activeRuntimeEnvironmentId,
      addNonGitFolder,
      addRepoPath,
      clearNestedScanState,
      mergeFolder,
      closeModal,
      fetchWorktrees,
      onGitRepoReady,
      openModal,
      scanNestedRepos,
      setActiveNestedScanId,
      setAddProjectBusyLabel,
      setNestedScanInProgress,
      showNestedRepoReview
    ]
  )

  const handleAddLocalPath = useCallback(
    async (
      path: string,
      source: AddRepoExistingWorkspaceSource,
      mode: LocalPathAddMode = 'single'
    ): Promise<LocalPathAddResult> => {
      const gen = ++localAddGenRef.current
      setIsAdding(true)
      return runWithFinally(
        () => addLocalPathForGeneration(path, source, gen, mode),
        () => finishAddAttempt(gen)
      )
    },
    [addLocalPathForGeneration, finishAddAttempt, setIsAdding]
  )

  const handleAddLocalPaths = useCallback(
    (paths: readonly string[], source: AddRepoExistingWorkspaceSource, gen: number) =>
      addLocalPathsForGeneration({
        paths,
        source,
        gen,
        isCurrentGen: () => gen === localAddGenRef.current,
        activeRuntimeEnvironmentId,
        addLocalPathForGeneration,
        onGitRepoReady
      }),
    [activeRuntimeEnvironmentId, addLocalPathForGeneration, onGitRepoReady]
  )

  useDroppedLocalPathAutoAdd({
    isOpen,
    droppedLocalPath,
    droppedLocalPathHandledRef,
    localAddGenRef,
    offerWslHost,
    addPath: handleAddLocalPath
  })

  usePickedLocalPathsAutoAdd({
    isOpen,
    pickedLocalPaths,
    pickedLocalPathsHandledRef,
    localAddGenRef,
    offerWslHost,
    addPaths: handleAddLocalPaths,
    onUnsettled: onPickedPathsUnsettled,
    setIsAdding,
    onFinishAttempt: finishAddAttempt
  })

  const pickFolders = useCallback(
    (intent: FolderAddIntent) => {
      folderAddIntentRef.current = intent
      return pickAndAddLocalFolders({
        nextGen: () => ++localAddGenRef.current,
        isCurrentGen: (gen) => gen === localAddGenRef.current,
        setIsAdding,
        setAddProjectBusyLabel,
        offerWslHost,
        addPaths: handleAddLocalPaths,
        finishAddAttempt
      })
    },
    [finishAddAttempt, handleAddLocalPaths, offerWslHost, setAddProjectBusyLabel, setIsAdding]
  )

  const handleBrowse = useCallback(() => pickFolders('split'), [pickFolders])
  const handleMergeFolder = useCallback(() => pickFolders('merge'), [pickFolders])

  return { handleBrowse, handleMergeFolder, resetLocalFolderFlow, handleAddLocalPath }
}
