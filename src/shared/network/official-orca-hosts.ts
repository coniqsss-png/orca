const OFFICIAL_HOSTS = new Set(['orca.dev', 'onorca.dev', 'www.orca.dev', 'www.onorca.dev'])

export function isOfficialOrcaServiceHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, '')
  if (OFFICIAL_HOSTS.has(host)) {
    return true
  }
  return host.endsWith('.orca.dev') || host.endsWith('.onorca.dev')
}

export function isOfficialOrcaServiceUrl(value: string): boolean {
  try {
    return isOfficialOrcaServiceHostname(new URL(value).hostname)
  } catch {
    return false
  }
}
