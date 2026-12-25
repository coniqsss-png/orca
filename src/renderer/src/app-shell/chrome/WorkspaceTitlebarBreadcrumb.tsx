import { useAppStoreFields } from '@/store/use-app-store-keys'
import { selectFolderWorkspaces } from '@/store/workspaces/catalog/workspace-record-fields'
import { getWorktreeOnHostFromState } from '@/store/workspaces/selection/worktree-on-host-selector'

export function WorkspaceTitlebarBreadcrumb(): React.JSX.Element | null {
  const projectName = useAppStoreFields(['activeRepoId', 'repos'], (state) =>
    state.activeRepoId
      ? (state.repos.find((repo) => repo.id === state.activeRepoId)?.displayName ?? null)
      : null
  )
  const sessionName = useAppStoreFields(
    ['activeWorktreeId', 'worktreesByRepo', 'folderWorkspaces'],
    (state) => {
      const worktreeId = state.activeWorktreeId
      if (!worktreeId) {
        return null
      }
      const worktree = getWorktreeOnHostFromState(state, worktreeId, undefined)
      if (worktree?.displayName) {
        return worktree.displayName
      }
      return selectFolderWorkspaces(state)?.find((folder) => folder.id === worktreeId)?.name ?? null
    }
  )

  if (!projectName && !sessionName) {
    return null
  }

  return (
    <div
      className="titlebar-no-drag flex min-w-0 max-w-[42%] shrink items-center gap-1.5 px-2 text-[13px]"
      data-workspace-titlebar-breadcrumb=""
    >
      {projectName ? <span className="truncate text-muted-foreground">{projectName}</span> : null}
      {projectName && sessionName ? (
        <span aria-hidden className="shrink-0 text-muted-foreground/70">
          ›
        </span>
      ) : null}
      {sessionName ? (
        <span className="truncate font-medium text-foreground">{sessionName}</span>
      ) : null}
    </div>
  )
}
