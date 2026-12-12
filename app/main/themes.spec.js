import fs from 'fs';
import os from 'os';
import path from 'path';
import themes from './themes';

const { loadTheme } = themes;

const alfredTheme = {
  alfredtheme: {
    name: 'Example',
    window: {
      color: '#282A36BF',
      width: 559,
      roundness: 3,
    },
    search: {
      text: {
        size: 34,
        color: '#F8F8F2FF',
        font: 'System Thin',
      },
    },
    result: {
      backgroundSelected: '#444759E4',
      text: {
        size: 18,
        color: '#F8F8F27F',
        colorSelected: '#F8F8F2FF',
        font: 'System Light',
      },
      subtext: {
        size: 12,
        color: '#6171A3BF',
        font: 'System',
      },
    },
  },
};

let tmpDir;

const writeThemeFile = (name, contents) => {
  const filePath = path.join(tmpDir, name);
  fs.writeFileSync(filePath, contents);
  return filePath;
};

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dext-themes-'));
});

afterEach(() => {
  if (tmpDir) {
    fs.rmdirSync(tmpDir, { recursive: true });
  }
});

describe('themes', () => {
  it('should resolve false without a theme', async () => {
    expect(await loadTheme('')).toBe(false);
    expect(await loadTheme(undefined)).toBe(false);
  });

  it('should resolve false for a missing theme', async () => {
    expect(await loadTheme(path.join(tmpDir, 'missing-theme'))).toBe(false);
  });

  it('should load a native dext theme unchanged', async () => {
    const nativeTheme = {
      window: { backgroundColor: '#f7f2f0', color: '#333333' },
      search: { fontSize: 50 },
    };
    const filePath = writeThemeFile(
      'native-theme.json',
      JSON.stringify(nativeTheme)
    );
    expect(await loadTheme(filePath)).toEqual(nativeTheme);
  });

  it('should load and convert an alfred theme file', async () => {
    const filePath = writeThemeFile(
      'Example.alfredappearance',
      JSON.stringify(alfredTheme)
    );
    const theme = await loadTheme(filePath);
    expect(theme.window).toEqual({
      backgroundColor: 'rgba(40, 42, 54, 0.75)',
      width: 559,
      borderRadius: 3,
    });
    expect(theme.search.fontSize).toEqual(34);
    expect(theme.resultActive.backgroundColor).toEqual(
      'rgba(68, 71, 89, 0.89)'
    );
  });

  it('should find an alfred theme by name without its extension', async () => {
    writeThemeFile('Example.alfredappearance', JSON.stringify(alfredTheme));
    const theme = await loadTheme(path.join(tmpDir, 'Example'));
    expect(theme.window.width).toEqual(559);
  });

  it('should load an alfred theme from a directory', async () => {
    writeThemeFile('Example.alfredappearance', JSON.stringify(alfredTheme));
    const theme = await loadTheme(tmpDir);
    expect(theme.resultTitle.fontSize).toEqual(18);
    expect(theme.resultSubtitle.fontSize).toEqual(12);
  });

  it('should convert a module exporting an alfred theme', async () => {
    const filePath = writeThemeFile(
      'alfred-theme-module.js',
      `module.exports = ${JSON.stringify(alfredTheme)};`
    );
    const theme = await loadTheme(filePath);
    expect(theme.window.width).toEqual(559);
    expect(theme.resultTitle.color).toEqual('rgba(248, 248, 242, 0.5)');
  });
});
