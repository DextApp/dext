import autoLaunch from './auto-launch';

const createFakeApp = initialSettings => {
  const app = {
    loginItemSettings: Object.assign(
      {
        openAtLogin: false,
        openAsHidden: false,
        wasOpenedAtLogin: false,
        wasOpenedAsHidden: false,
      },
      initialSettings
    ),
    getLoginItemSettings: jest.fn(() => app.loginItemSettings),
    setLoginItemSettings: jest.fn(settings => {
      app.loginItemSettings = Object.assign(
        {},
        app.loginItemSettings,
        settings
      );
    }),
  };
  return app;
};

const createFakeConfig = initial => {
  const store = Object.assign({}, initial);
  return {
    get: jest.fn(key => store[key]),
    set: jest.fn((key, value) => {
      store[key] = value;
    }),
    store,
  };
};

describe('isSupportedPlatform', () => {
  it('should support darwin and win32 only', () => {
    expect(autoLaunch.isSupportedPlatform('darwin')).toBe(true);
    expect(autoLaunch.isSupportedPlatform('win32')).toBe(true);
    expect(autoLaunch.isSupportedPlatform('linux')).toBe(false);
  });
});

describe('buildLoginItemSettings', () => {
  it('should open as hidden when enabled', () => {
    expect(autoLaunch.buildLoginItemSettings(true)).toEqual({
      openAtLogin: true,
      openAsHidden: true,
    });
  });

  it('should not open as hidden when disabled', () => {
    expect(autoLaunch.buildLoginItemSettings(false)).toEqual({
      openAtLogin: false,
      openAsHidden: false,
    });
    expect(autoLaunch.buildLoginItemSettings()).toEqual({
      openAtLogin: false,
      openAsHidden: false,
    });
  });
});

describe('getOpenAtLogin', () => {
  it('should read the login item setting on darwin', () => {
    const app = createFakeApp({ openAtLogin: true });
    expect(autoLaunch.getOpenAtLogin(app, 'darwin')).toBe(true);
  });

  it('should return false on unsupported platforms', () => {
    const app = createFakeApp({ openAtLogin: true });
    expect(autoLaunch.getOpenAtLogin(app, 'linux')).toBe(false);
    expect(app.getLoginItemSettings).not.toBeCalled();
  });

  it('should return false without login item APIs', () => {
    expect(autoLaunch.getOpenAtLogin(null, 'darwin')).toBe(false);
    expect(autoLaunch.getOpenAtLogin({}, 'darwin')).toBe(false);
  });
});

describe('setOpenAtLogin', () => {
  it('should enable opening at login as hidden on darwin', () => {
    const app = createFakeApp();
    expect(autoLaunch.setOpenAtLogin(app, true, 'darwin')).toBe(true);
    expect(app.setLoginItemSettings).toBeCalledWith({
      openAtLogin: true,
      openAsHidden: true,
    });
  });

  it('should disable opening at login on darwin', () => {
    const app = createFakeApp({ openAtLogin: true });
    expect(autoLaunch.setOpenAtLogin(app, false, 'darwin')).toBe(true);
    expect(app.setLoginItemSettings).toBeCalledWith({
      openAtLogin: false,
      openAsHidden: false,
    });
  });

  it('should be a no-op on unsupported platforms', () => {
    const app = createFakeApp();
    expect(autoLaunch.setOpenAtLogin(app, true, 'linux')).toBe(false);
    expect(app.setLoginItemSettings).not.toBeCalled();
  });

  it('should refuse to enable while running unpackaged', () => {
    const app = createFakeApp();
    process.defaultApp = true;
    try {
      expect(autoLaunch.setOpenAtLogin(app, true, 'darwin')).toBe(false);
      expect(app.setLoginItemSettings).not.toBeCalled();
      // disabling is still allowed
      expect(autoLaunch.setOpenAtLogin(app, false, 'darwin')).toBe(true);
    } finally {
      delete process.defaultApp;
    }
  });
});

describe('wasOpenedAsHidden', () => {
  it('should detect a hidden login item launch on darwin', () => {
    const app = createFakeApp({
      wasOpenedAtLogin: true,
      wasOpenedAsHidden: true,
    });
    expect(autoLaunch.wasOpenedAsHidden(app, 'darwin')).toBe(true);
  });

  it('should return false for a normal launch', () => {
    const app = createFakeApp();
    expect(autoLaunch.wasOpenedAsHidden(app, 'darwin')).toBe(false);
  });

  it('should return false on unsupported platforms', () => {
    const app = createFakeApp({ wasOpenedAsHidden: true });
    expect(autoLaunch.wasOpenedAsHidden(app, 'linux')).toBe(false);
  });
});

describe('syncOpenAtLogin', () => {
  it('should apply a stored preference to the OS', () => {
    const app = createFakeApp();
    const config = createFakeConfig({ openAtLogin: true });
    expect(autoLaunch.syncOpenAtLogin(app, config, 'darwin')).toBe(true);
    expect(app.setLoginItemSettings).toBeCalledWith({
      openAtLogin: true,
      openAsHidden: true,
    });
    expect(config.set).not.toBeCalled();
  });

  it('should remove the login item when the stored preference is false', () => {
    const app = createFakeApp({ openAtLogin: true });
    const config = createFakeConfig({ openAtLogin: false });
    expect(autoLaunch.syncOpenAtLogin(app, config, 'darwin')).toBe(false);
    expect(app.setLoginItemSettings).toBeCalledWith({
      openAtLogin: false,
      openAsHidden: false,
    });
  });

  it('should adopt an OS login item added outside Dext', () => {
    const app = createFakeApp({ openAtLogin: true });
    const config = createFakeConfig();
    expect(autoLaunch.syncOpenAtLogin(app, config, 'darwin')).toBe(true);
    expect(app.setLoginItemSettings).not.toBeCalled();
    expect(config.set).toBeCalledWith('openAtLogin', true);
    expect(config.store.openAtLogin).toBe(true);
  });

  it('should adopt a missing OS login item when unset', () => {
    const app = createFakeApp();
    const config = createFakeConfig();
    expect(autoLaunch.syncOpenAtLogin(app, config, 'darwin')).toBe(false);
    expect(config.set).toBeCalledWith('openAtLogin', false);
  });

  it('should be a no-op on unsupported platforms', () => {
    const app = createFakeApp({ openAtLogin: true });
    const config = createFakeConfig({ openAtLogin: true });
    expect(autoLaunch.syncOpenAtLogin(app, config, 'linux')).toBe(false);
    expect(app.setLoginItemSettings).not.toBeCalled();
    expect(config.set).not.toBeCalled();
  });
});
