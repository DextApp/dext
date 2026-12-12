const electron = {};

electron.app = {
  getFileIcon: (path, callback) => {
    callback(null, null);
  },
  _loginItemSettings: {
    openAtLogin: false,
    openAsHidden: false,
    wasOpenedAtLogin: false,
    wasOpenedAsHidden: false,
  },
  getLoginItemSettings: () => electron.app._loginItemSettings,
  setLoginItemSettings: settings => {
    electron.app._loginItemSettings = Object.assign(
      {},
      electron.app._loginItemSettings,
      settings
    );
  },
};

module.exports = electron;
