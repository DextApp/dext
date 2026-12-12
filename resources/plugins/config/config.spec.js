import m from './config';

jest.mock('dext-core-utils', () => {
  const store = {
    theme: '',
    hotKey: 'alt+space',
    plugins: [],
  };
  const Conf = class {
    constructor() {
      this.store = store;
    }
    get(key) {
      return this.store[key];
    }
    set(key, value) {
      this.store[key] = value;
    }
  };
  return {
    api: {
      getConfig: jest.fn(() => Promise.resolve(Object.assign({}, store))),
    },
    utils: {
      conf: Conf,
    },
  };
});

describe('config', () => {
  it('should be a core plugin with keyword and helper', () => {
    expect(m.keyword).toBe('config');
    expect(m.action).toBe('exec');
    expect(m.helper).toBeTruthy();
  });

  it('should list current config when no args provided', async () => {
    const results = await m.query([]);
    expect(results.items.length).toBeGreaterThan(0);
    expect(results.items[0].title).toContain('theme');
  });

  it('should prompt for value when only key provided', async () => {
    const results = await m.query(['theme']);
    expect(results.items).toHaveLength(1);
    expect(results.items[0].title).toBe('Set theme');
  });

  it('should return set action when key and value provided', async () => {
    const results = await m.query(['hotKey', 'cmd+space']);
    expect(results.items).toHaveLength(1);
    expect(results.items[0].title).toBe('Set hotKey to "cmd+space"');
    expect(results.items[0].arg.script).toBe('./set-config.js');
    expect(results.items[0].arg.arg).toEqual([
      JSON.stringify({
        key: 'hotKey',
        value: 'cmd+space',
      }),
    ]);
  });
});
