(function (deckyFrontendLib, React) {
  'use strict';

  function _interopDefaultLegacy (e) { return e && typeof e === 'object' && 'default' in e ? e : { 'default': e }; }

  var React__default = /*#__PURE__*/_interopDefaultLegacy(React);

  var DefaultContext = {
    color: undefined,
    size: undefined,
    className: undefined,
    style: undefined,
    attr: undefined
  };
  var IconContext = React__default["default"].createContext && React__default["default"].createContext(DefaultContext);

  var __assign = window && window.__assign || function () {
    __assign = Object.assign || function (t) {
      for (var s, i = 1, n = arguments.length; i < n; i++) {
        s = arguments[i];

        for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p)) t[p] = s[p];
      }

      return t;
    };

    return __assign.apply(this, arguments);
  };

  var __rest = window && window.__rest || function (s, e) {
    var t = {};

    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0) t[p] = s[p];

    if (s != null && typeof Object.getOwnPropertySymbols === "function") for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
      if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i])) t[p[i]] = s[p[i]];
    }
    return t;
  };

  function Tree2Element(tree) {
    return tree && tree.map(function (node, i) {
      return React__default["default"].createElement(node.tag, __assign({
        key: i
      }, node.attr), Tree2Element(node.child));
    });
  }

  function GenIcon(data) {
    return function (props) {
      return React__default["default"].createElement(IconBase, __assign({
        attr: __assign({}, data.attr)
      }, props), Tree2Element(data.child));
    };
  }
  function IconBase(props) {
    var elem = function (conf) {
      var attr = props.attr,
          size = props.size,
          title = props.title,
          svgProps = __rest(props, ["attr", "size", "title"]);

      var computedSize = size || conf.size || "1em";
      var className;
      if (conf.className) className = conf.className;
      if (props.className) className = (className ? className + ' ' : '') + props.className;
      return React__default["default"].createElement("svg", __assign({
        stroke: "currentColor",
        fill: "currentColor",
        strokeWidth: "0"
      }, conf.attr, attr, svgProps, {
        className: className,
        style: __assign(__assign({
          color: props.color || conf.color
        }, conf.style), props.style),
        height: computedSize,
        width: computedSize,
        xmlns: "http://www.w3.org/2000/svg"
      }), title && React__default["default"].createElement("title", null, title), props.children);
    };

    return IconContext !== undefined ? React__default["default"].createElement(IconContext.Consumer, null, function (conf) {
      return elem(conf);
    }) : elem(DefaultContext);
  }

  // THIS FILE IS AUTO GENERATED
  function MdWbShade (props) {
    return GenIcon({"tag":"svg","attr":{"viewBox":"0 0 24 24"},"child":[{"tag":"path","attr":{"fill":"none","d":"M0 0h24v24H0V0z"}},{"tag":"path","attr":{"d":"M14 12v2.5l5.5 5.5H22zm0 8h3l-3-3zM8 4l-6 6h2v10h8V10h2L8 4zm1 10H7v-4h2v4z"}}]})(props);
  }

  const SETTINGS_KEY = "reshadeck";
  const DEFAULT_APP_SETTINGS = {};
  const DEFAULT_SETTINGS = { enabled: false, perApp: { DEFAULT_APP: DEFAULT_APP_SETTINGS } };
  function loadSettingsFromLocalStorage() {
      console.log("Reshadeck: Loading settings");
      try {
          const settingsString = localStorage.getItem(SETTINGS_KEY);
          const settings = settingsString ? JSON.parse(settingsString) : DEFAULT_SETTINGS;
          console.log("Reshadeck: Settings loaded", settings);
          return settings;
      }
      catch (e) {
          console.error(e);
          console.log("Reshadeck: Settings failed to load, using defaults");
          return DEFAULT_SETTINGS;
      }
  }
  function saveSettingsToLocalStorage(settings) {
      console.log("Reshadeck: Saving settings");
      const settingsString = JSON.stringify(settings);
      console.log(`Reshadeck: Saving stringified settings\n${settingsString}`);
      localStorage.setItem(SETTINGS_KEY, settingsString);
      console.log("Reshadeck: Settings saved");
  }
  const useSettings = ({ onChange }) => {
      const [settings, setSettings] = React.useState(loadSettingsFromLocalStorage());
      const set = React.useCallback((newSettings) => {
          setSettings(newSettings);
          saveSettingsToLocalStorage(newSettings);
          onChange?.(newSettings);
      }, []);
      const setEnabled = (enabled) => set({ ...settings, enabled });
      const getApp = (appid) => settings.perApp[appid];
      const setAppShader = (appid, shader) => {
          const app = getApp(appid);
          set({ ...settings, perApp: { ...settings.perApp, [appid]: { ...app, shader } } });
      };
      const setScreensaver = (screensaver) => set({ ...settings, screensaver });
      const addAppOverride = (appid, shader) => set({ ...settings, perApp: { ...settings.perApp, [appid]: DEFAULT_APP_SETTINGS } });
      const removeAppOverride = (appid) => {
          const newPerApp = { ...settings.perApp };
          delete newPerApp[appid];
          set({ ...settings, perApp: newPerApp });
      };
      return React.useMemo(() => ({
          enabled: settings.enabled,
          screensaver: settings.screensaver,
          setEnabled,
          getApp,
          setAppShader,
          setScreensaver,
          addAppOverride,
          removeAppOverride,
      }), [settings]);
  };

  const DEFAULT_APP = "0";
  const OVERLAY_APP = "769";

  class Backend {
      constructor(serverAPI) {
          this.dataTakenAt = Date.now();
          this.screensaverActive = false;
          this.focusedAppId = undefined;
          this.appFocused = false;
          this.getShaders = () => {
              return this.backendCall("get_shader_list", {});
          };
          this.getScreensavers = () => {
              return this.backendCall("get_screensaver_list", {});
          };
          this.applyShader = async (appid = DEFAULT_APP) => {
              const settings = loadSettingsFromLocalStorage();
              const appSettings = settings.perApp[appid];
              const defaultSettings = settings.perApp[DEFAULT_APP];
              const shader = appSettings ? appSettings.shader : defaultSettings.shader;
              if (settings.enabled && shader) {
                  console.log(`Reshadeck: Applying shader ${shader} for app ${appid}`);
                  await this.backendCall("set_shader", {
                      "shader_name": shader,
                  });
              }
              else {
                  console.log(`Reshadeck: Disable shaders`);
                  await this.backendCall("set_shader", {
                      "shader_name": "0"
                  });
              }
          };
          this.startScreensaver = async () => {
              await this.backendCall("apply_shader", { screensaver: true, });
              await this.serverAPI.toaster.toast({
                  title: "Starting Screensaver",
                  body: "Starting Screensaver",
                  duration: 100,
                  critical: true,
              });
              setTimeout(() => {
                  this.screensaverActive = true;
              }, 5000);
          };
          this.handleButtonInput = async (val) => {
              if (!this.screensaverActive) {
                  return;
              }
              let cancel = false;
              const { flSoftwareGyroDegreesPerSecondPitch, flSoftwareGyroDegreesPerSecondYaw, flSoftwareGyroDegreesPerSecondRoll, ulButtons, sLeftStickX, sLeftStickY, sRightStickX, sRightStickY, } = val[0];
              if (ulButtons != 0) {
                  cancel = true;
              }
              if (Math.abs(sLeftStickX) > 5000 ||
                  Math.abs(sLeftStickY) > 5000 ||
                  Math.abs(sRightStickX) > 5000 ||
                  Math.abs(sRightStickY) > 5000) {
                  cancel = true;
              }
              if (!cancel && Date.now() - this.dataTakenAt < 1000) {
                  return;
              }
              this.dataTakenAt = Date.now();
              let degrees = 10;
              if ((!cancel && Math.abs(flSoftwareGyroDegreesPerSecondPitch) > degrees) ||
                  Math.abs(flSoftwareGyroDegreesPerSecondYaw) > degrees ||
                  Math.abs(flSoftwareGyroDegreesPerSecondRoll) > degrees) {
                  cancel = true;
              }
              if (cancel) {
                  await this.backendCall("apply_shader", {
                      screensaver: false,
                  });
                  await this.serverAPI.toaster.toast({
                      title: "Waking Up Screen",
                      body: "Waking Up Screen",
                      duration: 100,
                      critical: true,
                  });
                  this.screensaverActive = false;
              }
          };
          this.handleFocus = (fce) => {
              const appid = fce.focusedApp.appid.toString();
              if (appid === this.focusedAppId)
                  return;
              // Either we've focussed a non-overlay app
              const appFocused = appid !== OVERLAY_APP;
              // OR we are running a focusable overlay EG Home
              const homeFocused = !!fce.rgFocusable.find(x => x.appid.toString() === OVERLAY_APP);
              if (appFocused) {
                  console.log(`Reshadeck: Focused ${appid}`);
                  this.focusedAppId = appid;
                  this.applyShader(appid);
              }
              else if (homeFocused) {
                  console.log(`Reshadeck: Focused Steam`);
                  this.focusedAppId = undefined;
                  this.applyShader();
              }
          };
          this.handleAppLifetime = () => {
              const runningApp = deckyFrontendLib.Router.RunningApps.find(x => x.appid === this.focusedAppId);
              if (!runningApp) {
                  console.log(`Reshadeck: Stopping ${this.focusedAppId}`);
                  this.focusedAppId = undefined;
                  this.applyShader();
              }
          };
          this.handleSuspend = () => {
              this.backendCall("apply_shader", {
                  screensaver: false,
              });
          };
          this.serverAPI = serverAPI;
          this.applyShader();
      }
      async backendCall(name, params) {
          try {
              const res = await this.serverAPI.callPluginMethod(name, params);
              if (res.success)
                  return res.result;
              else {
                  console.error(res.result);
                  throw res.result;
              }
          }
          catch (e) {
              console.error(e);
              throw e;
          }
      }
  }

  // THIS FILE IS AUTO GENERATED
  function FaInfo (props) {
    return GenIcon({"tag":"svg","attr":{"viewBox":"0 0 192 512"},"child":[{"tag":"path","attr":{"d":"M20 424.229h20V279.771H20c-11.046 0-20-8.954-20-20V212c0-11.046 8.954-20 20-20h112c11.046 0 20 8.954 20 20v212.229h20c11.046 0 20 8.954 20 20V492c0 11.046-8.954 20-20 20H20c-11.046 0-20-8.954-20-20v-47.771c0-11.046 8.954-20 20-20zM96 0C56.235 0 24 32.235 24 72s32.235 72 72 72 72-32.235 72-72S135.764 0 96 0z"}}]})(props);
  }

  const Modal = ({ active }) => {
      return (window.SP_REACT.createElement(deckyFrontendLib.SimpleModal, { active: active },
          window.SP_REACT.createElement(deckyFrontendLib.PanelSection, { title: "Info" },
              window.SP_REACT.createElement(deckyFrontendLib.PanelSectionRow, null,
                  window.SP_REACT.createElement("div", null,
                      "Place any custom shaders in",
                      " ",
                      window.SP_REACT.createElement("pre", null, "~/.local/share/gamescope/reshade/Shaders"),
                      "so that the .fx files are in the root of the Shaders folder.")),
              window.SP_REACT.createElement(deckyFrontendLib.PanelSectionRow, null,
                  window.SP_REACT.createElement("div", null, "WARNING: Shaders can lead to dropped frames and possibly even severe performance problems.")))));
  };
  function TitleView({ onDocsClick }) {
      const [showModal, setShowModal] = React.useState(false);
      const onInfoClick = () => {
          setShowModal(true);
      };
      return (window.SP_REACT.createElement(React.Fragment, null,
          window.SP_REACT.createElement(deckyFrontendLib.Focusable, { style: {
                  display: "flex",
                  padding: "0",
                  width: "100%",
                  boxShadow: "none",
                  alignItems: "center",
                  justifyContent: "space-between",
              }, className: deckyFrontendLib.staticClasses.Title },
              window.SP_REACT.createElement("div", null, "Reshadeck"),
              window.SP_REACT.createElement(deckyFrontendLib.DialogButton, { style: {
                      height: "28px",
                      width: "40px",
                      minWidth: 0,
                      padding: "10px 12px",
                  }, onClick: onInfoClick },
                  window.SP_REACT.createElement(FaInfo, { style: { marginTop: "-4px", display: "block" } }))),
          window.SP_REACT.createElement(Modal, { active: showModal })));
  }

  const BASE_SHADER = {
      data: "None",
      label: "No Shader",
  };
  const BASE_SCREENSAVER = {
      data: "None",
      label: "No Screensaver",
  };
  const getShaderOptions = (list, baseOption) => {
      let options = [baseOption];
      for (let item of list) {
          options.push({ data: item, label: item });
      }
      return options;
  };
  // Content Component
  const Content = ({ backend, }) => {
      const [initialized, setInitialized] = React.useState(false);
      const focusedApp = backend.focusedAppId;
      const settings = useSettings({ onChange: () => backend.applyShader(focusedApp) });
      const currentAppOverridable = !!focusedApp;
      const currentAppOverride = currentAppOverridable && !!settings.getApp(focusedApp);
      const currentSettings = settings.getApp(currentAppOverride ? focusedApp : DEFAULT_APP);
      const [shaderOptions, setShaderOptions] = React.useState([BASE_SHADER,]);
      const [screensaverOptions, setScreensaverOptions] = React.useState([BASE_SCREENSAVER]);
      const selectedShader = React.useMemo(() => shaderOptions.find((o) => o.data === currentSettings?.shader) ||
          BASE_SHADER, [currentSettings?.shader, shaderOptions]);
      const selectedScreensaver = React.useMemo(() => screensaverOptions.find((o) => o.data === settings.screensaver) || BASE_SCREENSAVER, [settings.screensaver, screensaverOptions]);
      // Load options
      React.useEffect(() => {
          const init = async () => {
              setInitialized(false);
              const shaderListResult = await backend.getShaders();
              const screensaverListResult = await backend.getScreensavers();
              const shaderOptions = getShaderOptions(shaderListResult, BASE_SHADER);
              setShaderOptions(shaderOptions);
              const screensaverOptions = getShaderOptions(screensaverListResult, BASE_SCREENSAVER);
              setScreensaverOptions(screensaverOptions);
              setInitialized(true);
          };
          init();
      }, []);
      const onCurrentOverrideChanged = React.useCallback((override) => {
          if (!focusedApp)
              return;
          if (override) {
              settings.addAppOverride(focusedApp, currentSettings?.shader);
          }
          else {
              settings.removeAppOverride(focusedApp);
          }
      }, [settings, focusedApp, currentSettings?.shader]);
      return (window.SP_REACT.createElement(React__default["default"].Fragment, null,
          window.SP_REACT.createElement(deckyFrontendLib.PanelSection, { title: "General" },
              window.SP_REACT.createElement(deckyFrontendLib.PanelSectionRow, null,
                  window.SP_REACT.createElement(deckyFrontendLib.ToggleField, { label: "Enable Reshadeck", checked: settings.enabled, disabled: !initialized, onChange: settings.setEnabled }))),
          initialized && settings.enabled ? (window.SP_REACT.createElement(React__default["default"].Fragment, null,
              window.SP_REACT.createElement(deckyFrontendLib.PanelSection, { title: "Profile" },
                  window.SP_REACT.createElement(deckyFrontendLib.PanelSectionRow, null,
                      window.SP_REACT.createElement(deckyFrontendLib.ToggleField, { label: "Use per-game profile", description: "Currently using " +
                              (currentAppOverride ? "per-game" : "global") +
                              " profile", checked: currentAppOverride, disabled: !currentAppOverridable, onChange: onCurrentOverrideChanged }))),
              window.SP_REACT.createElement(deckyFrontendLib.PanelSection, { title: "Select Shader" },
                  window.SP_REACT.createElement(deckyFrontendLib.PanelSectionRow, null,
                      window.SP_REACT.createElement(deckyFrontendLib.Dropdown, { menuLabel: "Select shader", strDefaultLabel: selectedShader.label, rgOptions: shaderOptions, selectedOption: selectedShader, contextMenuPositionOptions: selectedShader, onChange: (option) => settings.setAppShader(focusedApp ?? DEFAULT_APP, option.data) }))),
              window.SP_REACT.createElement(deckyFrontendLib.PanelSection, { title: "Select Screensaver" },
                  window.SP_REACT.createElement(deckyFrontendLib.PanelSectionRow, null,
                      window.SP_REACT.createElement(deckyFrontendLib.Dropdown, { menuLabel: "Select screensaver", strDefaultLabel: selectedScreensaver.label, rgOptions: screensaverOptions, selectedOption: selectedScreensaver, contextMenuPositionOptions: selectedScreensaver, onChange: (option) => settings.setScreensaver(option.data) })),
                  window.SP_REACT.createElement(deckyFrontendLib.PanelSectionRow, null,
                      window.SP_REACT.createElement(deckyFrontendLib.ButtonItem, { onClick: backend.startScreensaver }, "Start Screensaver"))))) : null));
  };
  // Plugin Definition
  var index = deckyFrontendLib.definePlugin((serverApi) => {
      const backend = new Backend(serverApi);
      const inputRegister = SteamClient.Input.RegisterForControllerStateChanges(backend.handleButtonInput);
      const suspendRegister = SteamClient.System.RegisterForOnSuspendRequest(backend.handleSuspend);
      const resumeRegister = SteamClient.System.RegisterForOnResumeFromSuspend(backend.handleSuspend);
      const focusRegister = SteamClient.System.UI.RegisterForFocusChangeEvents(backend.handleFocus);
      const lifetimeRegister = SteamClient.GameSessions.RegisterForAppLifetimeNotifications(backend.handleAppLifetime);
      return {
          title: window.SP_REACT.createElement("div", { className: deckyFrontendLib.staticClasses.Title }, "Reshadeck"),
          titleView: window.SP_REACT.createElement(TitleView, null),
          content: (window.SP_REACT.createElement(Content, { backend: backend })),
          icon: window.SP_REACT.createElement(MdWbShade, null),
          onDismount() {
              inputRegister.unregister();
              suspendRegister.unregister();
              resumeRegister.unregister();
              focusRegister.unregister();
              lifetimeRegister.unregister();
          }
      };
  });

  return index;

})(DFL, SP_REACT);
