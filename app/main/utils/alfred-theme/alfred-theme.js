/**
 * Converts an Alfred theme to the Dext theming API.
 *
 * Alfred themes (`.alfredappearance` files) are plain JSON wrapped in an
 * `alfredtheme` key. They do not follow CSS specifications: colors are
 * 8-digit hex values (`#RRGGBBAA`), text styles are nested under
 * `text`/`subtext` objects and font names are macOS font family names
 * (e.g. `System Light`). This module is the layer that maps that
 * structure over to the flat CSS-in-JS style objects that Dext themes
 * use (`window`, `searchBase`, `search`, `result`, `resultActive`,
 * `resultTitle`, `resultSubtitle`, `resultDetails`).
 *
 * Alfred fields without a Dext equivalent (window blur, scrollbar,
 * shortcut hints, search `spacing` and selection colors) are dropped.
 */

const SYSTEM_FONT_FAMILY = '-apple-system, Helvetica Neue, Arial, sans-serif';

/**
 * Font weights for the Alfred `System` font variants.
 */
const SYSTEM_FONT_WEIGHTS = {
  thin: 100,
  ultralight: 100,
  light: 300,
  medium: 500,
  bold: 700,
};

/**
 * Converts an Alfred color to a CSS color.
 *
 * Alfred colors are hex strings, most commonly 8-digit `#RRGGBBAA`
 * where the last pair is the alpha channel. Fully opaque colors are
 * returned as `#RRGGBB`, others as `rgba(r, g, b, a)`. Anything that is
 * not a hex color (e.g. `rgb(...)` or a named color) is passed through
 * unchanged.
 *
 * @param {String} color - The Alfred color
 * @return {String|undefined} - The CSS color, or undefined if invalid
 */
const convertColor = color => {
  if (typeof color !== 'string') {
    return undefined;
  }
  const value = color.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(
    value
  );
  if (!hex) {
    // pass non-hex colors (rgb(), named colors, ...) through as-is,
    // unless it claims to be a hex color but does not parse
    return value.charAt(0) === '#' ? undefined : value;
  }
  let digits = value.slice(1);
  if (digits.length === 3 || digits.length === 4) {
    digits = digits
      .split('')
      .map(digit => digit + digit)
      .join('');
  }
  if (digits.length === 6) {
    return `#${digits}`;
  }
  const rgb = digits.slice(0, 6);
  const alpha = parseInt(digits.slice(6), 16);
  if (alpha === 255) {
    return `#${rgb}`;
  }
  const r = parseInt(rgb.slice(0, 2), 16);
  const g = parseInt(rgb.slice(2, 4), 16);
  const b = parseInt(rgb.slice(4, 6), 16);
  const a = Math.round(alpha / 255 * 100) / 100;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

/**
 * Converts an Alfred font name to CSS font styles.
 *
 * Alfred references macOS fonts such as `System`, `System Light` or
 * `System Thin`. The `System` family is mapped to a system font stack
 * and its variant becomes a `fontWeight`. Any other font name is used
 * as the `fontFamily` as-is.
 *
 * @param {String} font - The Alfred font name
 * @return {Object} - CSS styles holding `fontFamily` and maybe `fontWeight`
 */
const convertFont = font => {
  if (typeof font !== 'string' || !font.trim()) {
    return {};
  }
  const name = font.trim();
  const systemVariant = /^system\s+(.+)$/i.exec(name);
  if (name.toLowerCase() === 'system' || systemVariant) {
    const styles = { fontFamily: SYSTEM_FONT_FAMILY };
    if (systemVariant) {
      const variant = systemVariant[1].toLowerCase().replace(/\s+/g, '');
      if (SYSTEM_FONT_WEIGHTS[variant] !== undefined) {
        styles.fontWeight = SYSTEM_FONT_WEIGHTS[variant];
      }
    }
    return styles;
  }
  return {
    fontFamily: /\s/.test(name) ? `"${name}"` : name,
  };
};

/**
 * Checks whether a value looks like an Alfred theme.
 *
 * A theme is an Alfred theme when it is wrapped in an `alfredtheme`
 * key, or when it carries the Alfred-specific nested `text` styles
 * under `search`/`result` (a native Dext theme never does).
 *
 * @param {Object} theme - The theme to check
 * @return {Boolean} - True if it is an Alfred theme
 */
const isAlfredTheme = theme => {
  if (!theme || typeof theme !== 'object') {
    return false;
  }
  if (theme.alfredtheme && typeof theme.alfredtheme === 'object') {
    return true;
  }
  const search = theme.search || {};
  const result = theme.result || {};
  return Boolean(
    search.text || result.text || result.subtext || result.backgroundSelected
  );
};

/**
 * Sets `key` on `styles` only when `value` is defined.
 */
const setIfPresent = (styles, key, value) => {
  if (value !== undefined) {
    styles[key] = value; // eslint-disable-line no-param-reassign
  }
};

/**
 * Converts a finite number, otherwise returns undefined.
 */
const toFiniteNumber = value =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

/**
 * Converts an Alfred `text`/`subtext` style to Dext font styles.
 */
const convertTextStyles = text => {
  const styles = {};
  if (!text || typeof text !== 'object') {
    return styles;
  }
  setIfPresent(styles, 'color', convertColor(text.color));
  setIfPresent(styles, 'fontSize', toFiniteNumber(text.size));
  const fontStyles = convertFont(text.font);
  Object.keys(fontStyles).forEach(key => {
    styles[key] = fontStyles[key];
  });
  return styles;
};

/**
 * Converts an Alfred theme to a Dext theme.
 *
 * Accepts either the raw `.alfredappearance` contents
 * (`{ alfredtheme: { ... } }`) or the unwrapped `alfredtheme` object.
 * Missing sections and fields are tolerated and simply omitted from
 * the result, mirroring how optional Dext theme keys behave.
 *
 * @param {Object} theme - The Alfred theme
 * @return {Object} - A theme in the Dext theming API shape
 */
const convertAlfredTheme = theme => {
  const alfred =
    theme && theme.alfredtheme && typeof theme.alfredtheme === 'object'
      ? theme.alfredtheme
      : theme || {};
  const windowStyles = alfred.window || {};
  const search = alfred.search || {};
  const result = alfred.result || {};
  const separator = alfred.separator || {};

  const windowTheme = {};
  const backgroundColor = convertColor(windowStyles.color);
  setIfPresent(windowTheme, 'backgroundColor', backgroundColor);
  setIfPresent(windowTheme, 'width', toFiniteNumber(windowStyles.width));
  const windowRoundness = toFiniteNumber(windowStyles.roundness);
  if (windowRoundness !== undefined && windowRoundness >= 0) {
    windowTheme.borderRadius = windowRoundness;
  }
  const windowPaddingVertical = toFiniteNumber(windowStyles.paddingVertical);
  setIfPresent(windowTheme, 'paddingTop', windowPaddingVertical);
  setIfPresent(windowTheme, 'paddingBottom', windowPaddingVertical);
  const windowPaddingHorizontal = toFiniteNumber(
    windowStyles.paddingHorizontal
  );
  setIfPresent(windowTheme, 'paddingLeft', windowPaddingHorizontal);
  setIfPresent(windowTheme, 'paddingRight', windowPaddingHorizontal);

  const searchBase = {};
  setIfPresent(searchBase, 'backgroundColor', convertColor(search.background));
  const searchRoundness = toFiniteNumber(search.roundness);
  if (searchRoundness !== undefined && searchRoundness >= 0) {
    searchBase.borderRadius = searchRoundness;
  }
  const searchPaddingVertical = toFiniteNumber(search.paddingVertical);
  setIfPresent(searchBase, 'paddingTop', searchPaddingVertical);
  setIfPresent(searchBase, 'paddingBottom', searchPaddingVertical);
  const searchPaddingHorizontal = toFiniteNumber(search.paddingHorizontal);
  setIfPresent(searchBase, 'paddingLeft', searchPaddingHorizontal);
  setIfPresent(searchBase, 'paddingRight', searchPaddingHorizontal);
  // the separator between the search field and the results
  const separatorThickness = toFiniteNumber(separator.thickness);
  if (separatorThickness !== undefined) {
    searchBase.borderBottomWidth = separatorThickness;
    setIfPresent(
      searchBase,
      'borderBottomColor',
      convertColor(separator.color)
    );
    if (separatorThickness > 0) {
      searchBase.borderBottomStyle = 'solid';
    }
  }

  const resultTheme = {};
  const resultText = convertTextStyles(result.text);
  setIfPresent(resultTheme, 'color', resultText.color);
  const resultRoundness = toFiniteNumber(result.roundness);
  if (resultRoundness !== undefined && resultRoundness >= 0) {
    resultTheme.borderRadius = resultRoundness;
  }
  const resultPaddingVertical = toFiniteNumber(result.paddingVertical);
  setIfPresent(resultTheme, 'paddingTop', resultPaddingVertical);
  setIfPresent(resultTheme, 'paddingBottom', resultPaddingVertical);
  const iconPaddingHorizontal = toFiniteNumber(result.iconPaddingHorizontal);
  setIfPresent(resultTheme, 'paddingLeft', iconPaddingHorizontal);
  setIfPresent(resultTheme, 'paddingRight', iconPaddingHorizontal);

  const resultActive = {};
  setIfPresent(
    resultActive,
    'backgroundColor',
    convertColor(result.backgroundSelected)
  );
  if (result.text) {
    setIfPresent(
      resultActive,
      'color',
      convertColor(result.text.colorSelected)
    );
  }

  const resultDetails = {};
  setIfPresent(resultDetails, 'backgroundColor', backgroundColor);
  setIfPresent(resultDetails, 'color', resultText.color);

  return {
    window: windowTheme,
    searchBase,
    search: convertTextStyles(search.text),
    result: resultTheme,
    resultActive,
    resultTitle: convertTextStyles(result.text),
    resultSubtitle: convertTextStyles(result.subtext),
    resultDetails,
  };
};

/**
 * Converts a theme to the Dext theming API when it is an Alfred
 * theme, and returns it unchanged otherwise.
 *
 * @param {Object} theme - The theme to convert
 * @return {Object} - The theme in the Dext theming API shape
 */
const convertTheme = theme =>
  isAlfredTheme(theme) ? convertAlfredTheme(theme) : theme;

module.exports = {
  convertAlfredTheme,
  convertColor,
  convertFont,
  convertTheme,
  isAlfredTheme,
};
