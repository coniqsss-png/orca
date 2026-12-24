import { cleanCloudServiceOrigin } from '../../shared/network/cloud-service-url'
import { isOfficialOrcaServiceUrl } from '../../shared/network/official-orca-hosts'

export function resolveConnectorOrigin(env: NodeJS.ProcessEnv, packaged: boolean): string | null {
  const origin = cleanCloudServiceOrigin(env.ORCA_CONNECTOR_URL, !packaged)
  if (!origin || isOfficialOrcaServiceUrl(origin)) {
    return null
  }
  return origin
}
