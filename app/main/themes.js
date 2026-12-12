const fs = require('fs');
const path = require('path');
const { utils } = require('dext-core-utils');
const { convertTheme } = require('./utils/alfred-theme');

const { THEME_PATH } = utils.paths;

const ALFRED_THEME_EXTENSION = '.alfredappearance';

/**
 * Reads and parses an Alfred theme file as JSON.
 *
 * @param {String} filePath - The path of the theme file
 * @return {Object|false} - The parsed theme, or false when unreadable
 */
const readAlfredThemeFile = filePath => {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    return false;
  }
};

/**
 * Finds an Alfred theme for the given theme path.
 *
 * The theme may point at an `.alfredappearance` file directly, at a
 * directory containing one, or at a name whose `.alfredappearance`
 * file sits next to it in the themes directory.
 *
 * @param {String} p - The resolved theme path
 * @return {Object|false} - The parsed Alfred theme, or false
 */
const loadAlfredTheme = p => {
  try {
    if (fs.existsSync(p)) {
      const stats = fs.statSync(p);
      if (stats.isFile()) {
        return readAlfredThemeFile(p);
      }
      if (stats.isDirectory()) {
        const file = fs
          .readdirSync(p)
          .filter(name => path.extname(name) === ALFRED_THEME_EXTENSION)
          .sort()[0];
        if (file) {
          return readAlfredThemeFile(path.resolve(p, file));
        }
      }
      // an existing path is a native theme, the extension is not tried
      return false;
    }
  } catch (err) {
    return false;
  }
  const withExtension = `${p}${ALFRED_THEME_EXTENSION}`;
  return fs.existsSync(withExtension)
    ? readAlfredThemeFile(withExtension)
    : false;
};

/**
 * Loads a specified theme
 *
 * Native Dext themes are loaded as modules, as before. Alfred themes
 * are read as JSON and mapped over to the Dext theming API; a loaded
 * module that itself holds an Alfred theme is converted as well.
 *
 * @param {String} theme - The name of the theme
 * @return {Promise} - The theme module, or false when it cannot load
 */
exports.loadTheme = theme =>
  new Promise(resolve => {
    if (!theme) {
      resolve(false);
      return;
    }
    const p = path.resolve(THEME_PATH, theme);
    // `.alfredappearance` files cannot be `require`d, read them first
    const alfredTheme = loadAlfredTheme(p);
    if (alfredTheme) {
      resolve(convertTheme(alfredTheme));
      return;
    }
    try {
      // eslint-disable-next-line global-require, import/no-dynamic-require
      const m = require(p);
      resolve(convertTheme(m));
    } catch (err) {
      resolve(false);
    }
  });
