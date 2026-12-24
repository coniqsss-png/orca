import type { AuthorizationServerMetadata } from '@modelcontextprotocol/sdk/shared/auth.js'
import { usesClientMetadataDocument } from './bot-tool-oauth-discovery'

export async function documentClient(
  metadata: AuthorizationServerMetadata,
  _signal?: AbortSignal
): Promise<{ client_id: string } | undefined> {
  if (!usesClientMetadataDocument(metadata)) {
    return undefined
  }
  return undefined
}
