import { app } from 'electron'
import type { ReleaseBuild, ReleaseChannel } from '../../../shared/updater/release-channel'
import {
  predatesSqliteProfileStorage,
  PROFILE_STATE_LATEST_JSON_ROLLBACK_COMMAND
} from '../../../shared/updater/profile-state-build-compatibility'
import type { ReleaseBuildListOptions } from './updater-release-build-cache'
import { UpdaterMenuChecks } from '../lifecycle/updater-menu-checks'
import { UpdaterCodedError, updaterErrorMessage } from '../lifecycle/updater-coded-error'
import { getGenericUpdateFeedOptions } from '../updater-generic-feed-options'

function profileStateRollbackError(targetVersion: string): UpdaterCodedError | null {
  return predatesSqliteProfileStorage(app.getVersion(), targetVersion)
    ? new UpdaterCodedError('profileStateRollbackRequired', {
        command: PROFILE_STATE_LATEST_JSON_ROLLBACK_COMMAND
      })
    : null
}

export abstract class UpdaterBuildSelection extends UpdaterMenuChecks {
  protected async checkForLocalBuildFromMenu(): Promise<void> {
    if (process.platform !== 'darwin') {
      this.sendLocalBuildErrorAndRestore(
        'Local build switching is currently available only on macOS.',
        true
      )
      return
    }
    if (this.currentStatus.state === 'checking' || this.currentStatus.state === 'downloading') {
      return
    }
    if (this.localBuildSelectionInProgress) {
      return
    }
    this.localBuildSelectionInProgress = true
    try {
      const [{ chooseLocalBuild }, { startLocalBuildFeed }] = await Promise.all([
        import('../../local-builds/local-build-switch'),
        import('../../local-builds/local-build-feed-server')
      ])
      const candidate = await chooseLocalBuild(this.getMainWindow)
      if (!candidate) {
        return
      }
      const compatibilityError = profileStateRollbackError(candidate.version)
      if (compatibilityError) {
        await candidate.close()
        throw compatibilityError
      }
      this.closeLocalBuildFeed()
      const feed = await startLocalBuildFeed(candidate)
      this.activeLocalBuildFeed = feed
      this.activeUpdateSource = 'local'
      this.clearPrereleaseFallbackContext()
      this.clearPublishingWindowLastGoodCheck()
      this.clearAvailableUpdateContext()
      this.delayedUpdate = null
      this.activeUpdateNudgeId = null
      this.userInitiatedCheck = true
      this.sendStatus({ state: 'checking', userInitiated: true })

      const updater = this.getAutoUpdater()
      updater.allowDowngrade = true
      updater.disableDifferentialDownload = true
      updater.setFeedURL(getGenericUpdateFeedOptions(feed.url))
      const attemptId = this.beginUpdateCheckAttempt()
      await this.launchUpdateCheck(attemptId)
      this.handleSettledUpdateCheckPromise(attemptId)
    } catch (error) {
      this.userInitiatedCheck = false
      this.sendLocalBuildErrorAndRestore(updaterErrorMessage(error), true)
    } finally {
      this.localBuildSelectionInProgress = false
    }
  }

  protected async listAvailableReleaseBuilds(
    _channel: ReleaseChannel,
    _options?: ReleaseBuildListOptions
  ): Promise<ReleaseBuild[]> {
    return []
  }

  /** Pin any published channel/tag, including deliberate downgrades that keep the daemon protocol. */
  protected async checkForPinnedBuild(_channel: ReleaseChannel, _tag: string): Promise<void> {
    this.sendStatus({ state: 'not-available', userInitiated: true })
  }
}
