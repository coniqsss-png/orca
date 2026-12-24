import { expect, it } from 'vitest'
import { nestedFolderAddDecision } from './folder-add-merge-intent'

const nestedParent = {
  selectedPathKind: 'non_git_folder' as const,
  repos: [{ path: '/src/huatian/huatian-qs-app', displayName: 'huatian-qs-app', depth: 1 }]
}

it('keeps browse splitting a parent folder that contains nested repositories', () => {
  expect(nestedFolderAddDecision('split', nestedParent)).toBe('nested-review')
})

it('adds a merged parent folder as one project even when nested repositories exist', () => {
  expect(nestedFolderAddDecision('merge', nestedParent)).toBe('merge-folder')
})

it('still adds a Git repository as Git when merge is chosen', () => {
  expect(nestedFolderAddDecision('merge', { selectedPathKind: 'git_repo', repos: [] })).toBe('git')
})
