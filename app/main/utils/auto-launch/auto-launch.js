/**
 * Utilities for opening Dext automatically when the user logs in.
 *
 * This wraps Electron's login item settings
 * (`app.setLoginItemSettings` / `app.getLoginItemSettings`), which are
 * only supported on macOS and Windows. On other platforms every
 * function here is a no-op.
 *
 * The Electron `app` object and the platform are injectable so this
 * logic can be unit tested on any platform.
 */

const SUPPORTED_PLATFORMS = ['darwin', 'win32'];

/**
 * Checks whether login item settings are supported on a platform.
 *
 * @param {String} platform - Defaults to `process.platform`
 * @return {Boolean}
 */
const isSupportedPlatform = (platform = process.platform) =>
  SUPPORTED_PLATFORMS.indexOf(platform) !== -1;

/**
 * Builds the settings object for `app.setLoginItemSettings`.
 * Dext is a tray launcher invoked with a hotkey, so it should start
 * hidden at login instead of popping its window up on every login.
 * (`openAsHidden` is only supported on macOS and ignored elsewhere.)
 *
 * @param {Boolean} openAtLogin
 * @return {Object}
 */
const buildLoginItemSettings = openAtLogin => ({
  openAtLogin: Boolean(openAtLogin),
  openAsHidden: Boolean(openAtLogin),
});

/**
 * Checks whether the app is currently set to open at login.
 *
 * @param {Object} electronApp - The Electron `app` object
 * @param {String} platform - Defaults to `process.platform`
 * @return {Boolean}
 */
const getOpenAtLogin = (electronApp, platform = process.platform) => {
  if (
    !electronApp ||
    !isSupportedPlatform(platform) ||
    typeof electronApp.getLoginItemSettings !== 'function'
  ) {
    return false;
  }
  const settings = electronApp.getLoginItemSettings();
  return Boolean(settings && settings.openAtLogin);
};

/**
 * Checks whether the app was opened as a hidden login item, in which
 * case it should not show any window at startup.
 *
 * @param {Object} electronApp - The Electron `app` object
 * @param {String} platform - Defaults to `process.platform`
 * @return {Boolean}
 */
const wasOpenedAsHidden = (electronApp, platform = process.platform) => {
  if (
    !electronApp ||
    !isSupportedPlatform(platform) ||
    typeof electronApp.getLoginItemSettings !== 'function'
  ) {
    return false;
  }
  const settings = electronApp.getLoginItemSettings();
  return Boolean(settings && settings.wasOpenedAsHidden);
};

/**
 * Enables or disables opening the app at login.
 *
 * Enabling is refused while running unpackaged in development
 * (`electron .`), where the login item would point at the raw
 * Electron binary instead of Dext.app. The preference is still
 * stored by the caller and applied on the next packaged launch.
 *
 * @param {Object} electronApp - The Electron `app` object
 * @param {Boolean} openAtLogin
 * @param {String} platform - Defaults to `process.platform`
 * @return {Boolean} - Returns true if the setting was applied
 */
const setOpenAtLogin = (
  electronApp,
  openAtLogin,
  platform = process.platform
) => {
  if (
    !electronApp ||
    !isSupportedPlatform(platform) ||
    typeof electronApp.setLoginItemSettings !== 'function'
  ) {
    return false;
  }
  if (openAtLogin && process.defaultApp) {
    return false;
  }
  electronApp.setLoginItemSettings(buildLoginItemSettings(openAtLogin));
  return true;
};

/**
 * Reconciles the persisted `openAtLogin` config preference with the
 * operating system's login items.
 *
 * If the user has explicitly toggled the setting in Dext (a boolean
 * is stored in the config), that preference wins and is applied.
 * Otherwise the current OS state is adopted into the config, so a
 * login item added manually through System Preferences is not
 * removed just because Dext launched.
 *
 * @param {Object} electronApp - The Electron `app` object
 * @param {Object} config - A config object with `get`/`set`
 * @param {String} platform - Defaults to `process.platform`
 * @return {Boolean} - The effective open-at-login setting
 */
const syncOpenAtLogin = (electronApp, config, platform = process.platform) => {
  if (!isSupportedPlatform(platform)) {
    return false;
  }
  const stored =
    config && typeof config.get === 'function'
      ? config.get('openAtLogin')
      : undefined;
  if (typeof stored === 'boolean') {
    setOpenAtLogin(electronApp, stored, platform);
    return stored;
  }
  const current = getOpenAtLogin(electronApp, platform);
  if (config && typeof config.set === 'function') {
    config.set('openAtLogin', current);
  }
  return current;
};

module.exports = {
  buildLoginItemSettings,
  getOpenAtLogin,
  isSupportedPlatform,
  setOpenAtLogin,
  syncOpenAtLogin,
  wasOpenedAsHidden,
};
