import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import bundled from './agent-cli-model-requirements.json'

const { fetch } = vi.hoisted(() => ({ fetch: vi.fn() }))

vi.mock('../network/http-client', () => ({ getMainHttpClient: () => ({ fetch }) }))

describe('readModelsNeedingCliUpdate', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.resetModules()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('uses the bundled list and never fetches the official requirements file', async () => {
    const { readModelsNeedingCliUpdate, refreshModelRequirementsOnDemand } =
      await import('./agent-cli-model-requirements')

    const needed = await readModelsNeedingCliUpdate('codex', '0.150.0', '0.180.0')
    expect(needed.map((model) => model.id)).toEqual([
      'gpt-6.3-astra',
      'gpt-6.2-sol',
      'gpt-6.2-astra',
      'gpt-6.1-terra',
      'gpt-6-luna'
    ])
    expect(fetch).not.toHaveBeenCalled()

    const refreshed = await refreshModelRequirementsOnDemand()
    expect(refreshed.list).toEqual(bundled)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('splits models into reachable updates vs. channel-lagged models', async () => {
    const { splitModelsNeedingCliUpdate } = await import('./agent-cli-model-requirements')
    const list = {
      models: [
        { agent: 'claude', id: 'claude-opus-5-5', name: 'Opus 5.5', minVersion: '2.1.280' },
        { agent: 'claude', id: 'claude-sonnet-5-5', name: 'Sonnet 5.5', minVersion: '2.1.275' },
        { agent: 'claude', id: 'claude-haiku-5-5', name: 'Haiku 5.5', minVersion: '2.1.270' }
      ]
    }
    expect(splitModelsNeedingCliUpdate(list, 'claude', '2.1.270', '2.1.275')).toEqual({
      reachable: [{ id: 'claude-sonnet-5-5', name: 'Sonnet 5.5', minVersion: '2.1.275' }],
      channelLagged: [{ id: 'claude-opus-5-5', name: 'Opus 5.5', minVersion: '2.1.280' }]
    })
  })
})
