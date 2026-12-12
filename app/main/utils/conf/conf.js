const Conf = require('conf');
const { utils } = require('dext-core-utils');

const { DEXT_PATH } = utils.paths;

module.exports = class extends Conf {
  constructor(opts) {
    const defaultOpts = {
      defaults: {
        theme: '',
        // specify the accelerators for toggling the Dext Bar.
        // @link http://electron.atom.io/docs/api/accelerator/
        hotKey: 'alt+space',
        plugins: [],
        // Intentionally no `openAtLogin` default: an unset value means
        // the user has not toggled it in Dext, so the login item state
        // managed by the OS (e.g. System Preferences) is left alone.
        // Set to `true`/`false` in ~/.dext/config.json (or via the
        // tray menu) to open Dext automatically at login.
      },
    };
    const o = Object.assign({}, opts, defaultOpts);
    o.cwd = DEXT_PATH;
    super(o);
  }
};
