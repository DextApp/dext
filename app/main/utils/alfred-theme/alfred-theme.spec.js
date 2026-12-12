import alfredTheme from './alfred-theme';

const {
  convertAlfredTheme,
  convertColor,
  convertTheme,
  isAlfredTheme,
} = alfredTheme;

// a representative Alfred theme, as exported in a `.alfredappearance` file
const alfredExample = {
  alfredtheme: {
    name: 'Example',
    credit: 'Someone',
    window: {
      color: '#282A36BF',
      paddingHorizontal: 4,
      width: 559,
      borderPadding: 0,
      borderColor: '#0000007F',
      blur: 40,
      roundness: 3,
      paddingVertical: 4,
    },
    search: {
      paddingVertical: 5,
      paddingHorizontal: 8,
      background: '#282A3600',
      spacing: 4,
      roundness: 5,
      backgroundSelected: '#A3CCFEFF',
      text: {
        size: 34,
        colorSelected: '#000000FF',
        font: 'System Thin',
        color: '#F8F8F2FF',
      },
    },
    result: {
      textSpacing: 5,
      paddingVertical: 3,
      iconPaddingHorizontal: 4,
      iconSize: 40,
      roundness: 5,
      backgroundSelected: '#444759E4',
      text: {
        size: 18,
        colorSelected: '#F8F8F2FF',
        font: 'System Light',
        color: '#F8F8F27F',
      },
      subtext: {
        size: 12,
        colorSelected: '#BD93F9A8',
        font: 'System',
        color: '#6171A3BF',
      },
      shortcut: {
        size: 16,
        colorSelected: '#50FA7BFF',
        font: 'System',
        color: '#8BE9FD4C',
      },
    },
    separator: {
      color: '#CBCBCBF3',
      thickness: 1,
    },
    scrollbar: {
      color: '#FF79C6FF',
      thickness: 2,
    },
  },
};

describe('alfred-theme', () => {
  describe('convertColor', () => {
    it('should keep opaque 8-digit hex colors as hex', () => {
      expect(convertColor('#F8F8F2FF')).toEqual('#F8F8F2');
    });

    it('should convert translucent 8-digit hex colors to rgba', () => {
      expect(convertColor('#282A36BF')).toEqual('rgba(40, 42, 54, 0.75)');
      expect(convertColor('#00000000')).toEqual('rgba(0, 0, 0, 0)');
      expect(convertColor('#444759E4')).toEqual('rgba(68, 71, 89, 0.89)');
    });

    it('should keep 6-digit hex colors as-is', () => {
      expect(convertColor('#f7f2f0')).toEqual('#f7f2f0');
    });

    it('should expand shorthand hex colors', () => {
      expect(convertColor('#abc')).toEqual('#aabbcc');
      expect(convertColor('#abcd')).toEqual('rgba(170, 187, 204, 0.87)');
    });

    it('should pass through non-hex colors unchanged', () => {
      expect(convertColor('rgba(1, 2, 3, 0.5)')).toEqual('rgba(1, 2, 3, 0.5)');
      expect(convertColor('transparent')).toEqual('transparent');
    });

    it('should return undefined for invalid colors', () => {
      expect(convertColor('#GGGGGG')).toEqual(undefined);
      expect(convertColor(42)).toEqual(undefined);
      expect(convertColor(undefined)).toEqual(undefined);
    });
  });

  describe('isAlfredTheme', () => {
    it('should detect a wrapped alfredtheme', () => {
      expect(isAlfredTheme(alfredExample)).toBe(true);
    });

    it('should detect an unwrapped alfredtheme', () => {
      expect(isAlfredTheme(alfredExample.alfredtheme)).toBe(true);
    });

    it('should not detect a native dext theme', () => {
      expect(
        isAlfredTheme({
          window: { backgroundColor: '#f7f2f0', color: '#333333' },
          search: { fontSize: 50 },
          result: { color: '#222222' },
        })
      ).toBe(false);
    });

    it('should not detect empty values', () => {
      expect(isAlfredTheme({})).toBe(false);
      expect(isAlfredTheme(false)).toBe(false);
      expect(isAlfredTheme(undefined)).toBe(false);
    });
  });

  describe('convertAlfredTheme', () => {
    const dextTheme = convertAlfredTheme(alfredExample);

    it('should map the window', () => {
      expect(dextTheme.window).toEqual({
        backgroundColor: 'rgba(40, 42, 54, 0.75)',
        width: 559,
        borderRadius: 3,
        paddingTop: 4,
        paddingBottom: 4,
        paddingLeft: 4,
        paddingRight: 4,
      });
    });

    it('should map the search base and separator', () => {
      expect(dextTheme.searchBase).toEqual({
        backgroundColor: 'rgba(40, 42, 54, 0)',
        borderRadius: 5,
        paddingTop: 5,
        paddingBottom: 5,
        paddingLeft: 8,
        paddingRight: 8,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(203, 203, 203, 0.95)',
        borderBottomStyle: 'solid',
      });
    });

    it('should map the search field text', () => {
      expect(dextTheme.search).toEqual({
        color: '#F8F8F2',
        fontSize: 34,
        fontFamily: '-apple-system, Helvetica Neue, Arial, sans-serif',
        fontWeight: 100,
      });
    });

    it('should map the results and their active state', () => {
      expect(dextTheme.result).toEqual({
        color: 'rgba(248, 248, 242, 0.5)',
        borderRadius: 5,
        paddingTop: 3,
        paddingBottom: 3,
        paddingLeft: 4,
        paddingRight: 4,
      });
      expect(dextTheme.resultActive).toEqual({
        backgroundColor: 'rgba(68, 71, 89, 0.89)',
        color: '#F8F8F2',
      });
    });

    it('should map the result title and subtitle', () => {
      expect(dextTheme.resultTitle).toEqual({
        color: 'rgba(248, 248, 242, 0.5)',
        fontSize: 18,
        fontFamily: '-apple-system, Helvetica Neue, Arial, sans-serif',
        fontWeight: 300,
      });
      expect(dextTheme.resultSubtitle).toEqual({
        color: 'rgba(97, 113, 163, 0.75)',
        fontSize: 12,
        fontFamily: '-apple-system, Helvetica Neue, Arial, sans-serif',
      });
    });

    it('should map the result details onto the window colors', () => {
      expect(dextTheme.resultDetails).toEqual({
        backgroundColor: 'rgba(40, 42, 54, 0.75)',
        color: 'rgba(248, 248, 242, 0.5)',
      });
    });

    it('should accept an unwrapped alfredtheme', () => {
      expect(convertAlfredTheme(alfredExample.alfredtheme)).toEqual(dextTheme);
    });

    it('should use non-system fonts as the font family', () => {
      const theme = convertAlfredTheme({
        alfredtheme: {
          result: {
            text: { font: 'Menlo', size: 16, color: '#FFFFFFFF' },
            subtext: { font: 'DIN Next LT Pro Medium', size: 12 },
          },
        },
      });
      expect(theme.resultTitle.fontFamily).toEqual('Menlo');
      expect(theme.resultSubtitle.fontFamily).toEqual(
        '"DIN Next LT Pro Medium"'
      );
    });

    it('should omit a negative window roundness', () => {
      const theme = convertAlfredTheme({
        alfredtheme: { window: { color: '#FFFFFFFF', roundness: -1 } },
      });
      expect(theme.window.borderRadius).toEqual(undefined);
    });

    it('should tolerate missing and partial sections', () => {
      expect(convertAlfredTheme({ alfredtheme: {} })).toEqual({
        window: {},
        searchBase: {},
        search: {},
        result: {},
        resultActive: {},
        resultTitle: {},
        resultSubtitle: {},
        resultDetails: {},
      });
      expect(convertAlfredTheme(undefined)).toEqual(
        convertAlfredTheme({ alfredtheme: {} })
      );
    });
  });

  describe('convertTheme', () => {
    it('should convert alfred themes', () => {
      expect(convertTheme(alfredExample).window.width).toEqual(559);
    });

    it('should pass native dext themes through unchanged', () => {
      const dextTheme = { window: { backgroundColor: '#fff' } };
      expect(convertTheme(dextTheme)).toBe(dextTheme);
      expect(convertTheme(false)).toBe(false);
    });
  });
});
