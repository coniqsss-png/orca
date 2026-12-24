import { useState, type JSX } from 'react'
import { defineFixture } from '@/component-fixtures/component-fixture'
import { AddRepoDialogChrome } from '../dialog/AddRepoDialogChrome'
import { AddRepoNestedImportStep } from './AddRepoNestedImportStep'
import type { NestedRepoScanResult } from '../../../../../../shared/project/groups/project-group-types'

const scan: NestedRepoScanResult = {
  selectedPath: '/home/dev/huatian',
  selectedPathKind: 'non_git_folder',
  repos: [
    { path: '/home/dev/huatian/huatian-qs-app', displayName: 'huatian-qs-app', depth: 1 },
    { path: '/home/dev/huatian/huatian-tenant-app', displayName: 'huatian-tenant-app', depth: 1 },
    { path: '/home/dev/huatian/huatian-user-app', displayName: 'huatian-user-app', depth: 1 },
    { path: '/home/dev/huatian/huatian-web-vue', displayName: 'huatian-web-vue', depth: 1 },
    { path: '/home/dev/huatian/ufoxs-admin-2026new', displayName: 'ufoxs-admin-2026new', depth: 1 }
  ],
  truncated: false,
  timedOut: false,
  stopped: false,
  durationMs: 40,
  maxDepth: 4,
  maxRepos: 50,
  timeoutMs: 8000
}

function NestedImportFrame(): JSX.Element {
  const [groupName, setGroupName] = useState('huatian')
  const [selectedPaths, setSelectedPaths] = useState(
    () => new Set(scan.repos.map((repo) => repo.path))
  )
  return (
    <AddRepoDialogChrome
      isOpen
      step="nested"
      isAdding={false}
      isCloning={false}
      onBack={() => {}}
      onOpenChange={() => {}}
    >
      <AddRepoNestedImportStep
        scan={scan}
        groupName={groupName}
        selectedPaths={selectedPaths}
        isAdding={false}
        scanInProgress={false}
        onGroupNameChange={setGroupName}
        onSelectedPathsChange={setSelectedPaths}
        onImport={() => {}}
        onOpenAsFolder={() => {}}
        onStopScan={() => {}}
      />
    </AddRepoDialogChrome>
  )
}

export const nestedReposMergeOption = defineFixture({
  width: 560,
  render: () => <NestedImportFrame />
})
