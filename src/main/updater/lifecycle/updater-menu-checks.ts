import type { UpdateCheckOptions } from '../../../shared/updater/update-status-types'
import type { ReleaseChannel } from '../../../shared/updater/release-channel'
import { UpdaterScheduling } from './updater-scheduling'

export abstract class UpdaterMenuChecks extends UpdaterScheduling {
  protected checkForUpdatesFromMenu(_options?: UpdateCheckOptions): void {
    this.sendStatus({ state: 'not-available', userInitiated: true })
  }

  protected abstract checkForLocalBuildFromMenu(): Promise<void>
  protected abstract checkForPinnedBuild(channel: ReleaseChannel, tag: string): Promise<void>
}
