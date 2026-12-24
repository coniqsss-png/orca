import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  _resetSecretStoreForTests,
  setSecretStore
} from '../../../shared/secure-storage/secret-store'
import { readBotToolOAuth, useBotToolCredentialsRoot } from '../bot-tool-credentials'
import {
  ORCA_CLIENT_METADATA_URL,
  setBotToolOAuthDeps,
  type BotToolOAuthKey
} from './bot-tool-oauth'
import { beginBotToolSignIn, createBotToolSignIn } from './bot-tool-oauth-sign-in'
import { settleBotToolRevocations } from './bot-tool-oauth-revoke'
import { botToolRedirectUri } from './bot-tool-sign-in-flows'
import { FakeApp } from './bot-tool-oauth-fake-app.test-support'
import {
  clientDocumentAllows,
  orcaClientMetadata
} from './bot-tool-oauth-client-metadata.test-support'

describe('Orca’s client ID metadata document', () => {
  it('names the client id Orca sends, as a public client returning to Orca on any loopback port', () => {
    const document = orcaClientMetadata()
    expect(document.client_id).toBe(ORCA_CLIENT_METADATA_URL)
    expect(document.token_endpoint_auth_method).toBe('none')
    expect(document.grant_types).toEqual(['authorization_code', 'refresh_token'])
    // A scope here would be required, and locked on the consent page, for everyone.
    expect(document).not.toHaveProperty('scope')
    // No port: a server comparing exact strings would take only that one port.
    expect(document.redirect_uris).toEqual(['http://127.0.0.1/callback'])
    for (const port of [43210, 61234]) {
      const request = new URLSearchParams({
        client_id: ORCA_CLIENT_METADATA_URL,
        redirect_uri: botToolRedirectUri(port)
      })
      expect(clientDocumentAllows(request, 'authorization_code')).toBe(true)
    }
  })
})

describe('signing in without Orca’s hosted client ID metadata document', () => {
  const REDIRECT = 'http://127.0.0.1:43210/callback'
  const dirs: string[] = []
  const tempDir = (prefix: string): string => {
    const dir = mkdtempSync(join(tmpdir(), prefix))
    dirs.push(dir)
    return dir
  }
  let app: FakeApp
  let documentFetches = 0
  let key: BotToolOAuthKey

  beforeEach(async () => {
    useBotToolCredentialsRoot(tempDir('bot-tool-oauth-store-'))
    setSecretStore({
      isEncryptionAvailable: () => true,
      encryptString: (text) => Buffer.from(`sealed(${text})`, 'utf8'),
      decryptString: (cipher) => cipher.toString('utf8').replace(/^sealed\((.*)\)$/s, '$1'),
      describeProtectionGap: () => null
    })
    documentFetches = 0
    setBotToolOAuthDeps({
      now: () => 1_000_000,
      documentFetch: async () => {
        documentFetches += 1
        return Response.json(orcaClientMetadata())
      }
    })
    app = new FakeApp()
    await app.start()
    key = { folder: tempDir('bot-home-'), credentialId: 'cred-0001' }
    await createBotToolSignIn(key, app.url)
  })

  afterEach(async () => {
    await settleBotToolRevocations()
    app.server.closeAllConnections()
    app.server.close()
    setBotToolOAuthDeps({})
    useBotToolCredentialsRoot(null)
    _resetSecretStoreForTests()
    for (const dir of dirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('registers with the tool server and never fetches the official metadata document', async () => {
    app.metadata.client_id_metadata_document_supported = true
    const attempt = await beginBotToolSignIn(key, { redirectUri: REDIRECT })
    await attempt.complete({ code: app.approve(attempt.authorizationUrl), iss: app.base })
    expect(documentFetches).toBe(0)
    expect(app.hitsTo('/register')).toHaveLength(1)
    expect(readBotToolOAuth(key.folder, key.credentialId)?.record.client).toMatchObject({
      client_id: 'orca-client'
    })
  })

  it('refuses a server that only accepts the official metadata document', async () => {
    delete app.metadata.registration_endpoint
    app.metadata.client_id_metadata_document_supported = true
    await expect(beginBotToolSignIn(key, { redirectUri: REDIRECT })).rejects.toMatchObject({
      code: 'unsupported'
    })
    expect(documentFetches).toBe(0)
    expect(app.hitsTo('/token')).toHaveLength(0)
  })
})
