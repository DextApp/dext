const { api, utils } = require('dext-core-utils');

const Conf = utils.conf;

const SUPPORTED_KEYS = ['theme', 'hotKey'];

const getConfigStore = () => {
  const config = new Conf();
  return config.store || {};
};

const normalizeKey = key => {
  if (!key) {
    return '';
  }
  const match = SUPPORTED_KEYS.find(
    supported => supported.toLowerCase() === key.toLowerCase()
  );
  return match || key;
};

const buildSetItem = (key, value) => ({
  title: `Set ${key} to "${value}"`,
  subtitle: 'Update Dext configuration',
  arg: {
    script: './set-config.js',
    arg: [JSON.stringify({ key, value })],
  },
  icon: {
    path: './icon.png',
  },
});

const buildCurrentItems = store => {
  const keys = Object.keys(store);
  if (!keys.length) {
    return [
      {
        title: 'No configuration values found',
        subtitle: 'Use "config <key> <value>" to set a value',
        icon: {
          path: './icon.png',
        },
      },
    ];
  }
  return keys.map(key => ({
    title: `${key}: ${String(store[key])}`,
    subtitle: 'Current configuration value',
    arg: String(store[key]),
    icon: {
      path: './icon.png',
    },
  }));
};

module.exports = {
  action: 'exec',
  keyword: 'config',
  helper: {
    title: 'Manage configuration',
    subtitle:
      'Example: config theme dext-theme-default or config hotKey alt+space',
    icon: {
      path: './icon.png',
    },
  },
  query: args => {
    const query = Array.isArray(args)
      ? args.join(' ').trim()
      : String(args || '').trim();

    return api.getConfig().then(store => {
      const currentStore = store || getConfigStore();

      if (!query) {
        return {
          items: buildCurrentItems(currentStore),
        };
      }

      const parts = query.split(/\s+/);
      const key = normalizeKey(parts[0]);
      const value = parts
        .slice(1)
        .join(' ')
        .trim();

      if (!value) {
        const currentValue = Object.prototype.hasOwnProperty.call(
          currentStore,
          key
        )
          ? currentStore[key]
          : '';
        return {
          items: [
            {
              title: `Set ${key}`,
              subtitle: `Current value: ${String(
                currentValue
              )}. Type a value to update.`,
              icon: {
                path: './icon.png',
              },
            },
          ],
        };
      }

      return {
        items: [buildSetItem(key, value)],
      };
    });
  },
};
