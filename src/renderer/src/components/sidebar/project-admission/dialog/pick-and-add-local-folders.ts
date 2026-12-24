import { addRepoBusyLabels } from './add-repo-busy-labels'
import { heldByWslHostOffer, type OfferWslHost } from './add-repo-local-path-batch'
import { runWithFinally } from '@/lib/run-with-finally'
import type { AddRepoExistingWorkspaceSource } from '../../../../../../shared/telemetry/schemas/telemetry-property-schemas'

export async function pickAndAddLocalFolders(args: {
  nextGen: () => number
  isCurrentGen: (gen: number) => boolean
  setIsAdding: (isAdding: boolean) => void
  setAddProjectBusyLabel: (label: string | null) => void
  offerWslHost?: OfferWslHost
  addPaths: (
    paths: readonly string[],
    source: AddRepoExistingWorkspaceSource,
    gen: number
  ) => Promise<unknown>
  finishAddAttempt: (gen: number) => void
}): Promise<void> {
  const gen = args.nextGen()
  args.setIsAdding(true)
  args.setAddProjectBusyLabel(addRepoBusyLabels.chooseFolder())
  await runWithFinally(
    async () => {
      const paths = await window.api.repos.pickFolders()
      if (paths.length === 0 || !args.isCurrentGen(gen)) {
        return
      }
      const isCurrent = (): boolean => args.isCurrentGen(gen)
      if (
        paths.length === 1
          ? await heldByWslHostOffer(args.offerWslHost, paths[0], isCurrent)
          : !isCurrent()
      ) {
        return
      }
      await args.addPaths(paths, 'local_folder_picker', gen)
    },
    () => args.finishAddAttempt(gen)
  )
}
