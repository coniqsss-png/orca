import { defineFixture } from '@/component-fixtures/component-fixture'
import { AddRepoDialogChrome } from './AddRepoDialogChrome'
import { AddRepoLocalStartStep } from './AddRepoStartSteps'

const noop = (): void => {}

export const mergeFolderOption = defineFixture({
  width: 560,
  render: () => (
    <AddRepoDialogChrome
      isOpen
      step="add"
      isAdding={false}
      isCloning={false}
      onBack={noop}
      onOpenChange={noop}
    >
      <AddRepoLocalStartStep
        repoCount={1}
        isAdding={false}
        addProjectBusyLabel={null}
        nestedScanInProgress={false}
        nestedScanId={null}
        onBrowse={noop}
        onMergeFolder={noop}
        onOpenCloneStep={noop}
        onOpenRemoteStep={noop}
        onOpenCreateStep={noop}
        onStopNestedScan={noop}
      />
    </AddRepoDialogChrome>
  )
})
