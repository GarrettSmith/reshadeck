import {
  ButtonItem,
  definePlugin,
  PanelSection,
  PanelSectionRow,
  ToggleField,
  ServerAPI,
  staticClasses,
  Dropdown,
  DropdownOption,
  SingleDropdownOption,
} from "decky-frontend-lib";
import React, { VFC, useState, useCallback, useEffect, useMemo } from "react";
import { MdWbShade } from "react-icons/md";
import { DEFAULT_APP, RunningApps } from "./utils";
import {
  loadSettingsFromLocalStorage,
  saveSettingsToLocalStorage,
  Settings,
} from "./settings";

// Reshadeck Logic Class
class ReshadeckLogic {
  serverAPI: ServerAPI;
  settings: Settings;
  dataTakenAt: number = Date.now();
  screensaverActive: boolean = false;

  constructor(serverAPI: ServerAPI) {
    this.serverAPI = serverAPI;
    this.settings = loadSettingsFromLocalStorage();
  }

  applyShader = async (appId: string) => {
    if (!this.settings.enabled) {
      console.log(`Reshadeck: Disable shaders`);
      // Disable shader
      await this.serverAPI.callPluginMethod("disable_shader", {});
      return;
    } 

    const shader = this.settings.getShader(appId);
    const screensaver = this.settings.getScreensaver(appId);
    console.log(`Reshadeck: Applying shaders\nShader: ${shader}\nScreensaver: ${screensaver}`);

    // Apply shader
    // await this.serverAPI.callPluginMethod("apply_shader", {
    //   screensaver: false,
    // });

    await this.serverAPI.callPluginMethod("set_shader", {
      "shader_name": shader,
    });
    // await this.serverAPI.callPluginMethod("set_screensaver", {
    //   shader_name: screensaver,
    // });
  };

  handleButtonInput = async (val: any[]) => {
    if (!this.screensaverActive) {
      return;
    }
    let cancel = false;
    const {
      flSoftwareGyroDegreesPerSecondPitch,
      flSoftwareGyroDegreesPerSecondYaw,
      flSoftwareGyroDegreesPerSecondRoll,
      ulButtons,
      sLeftStickX,
      sLeftStickY,
      sRightStickX,
      sRightStickY,
    } = val[0];
    if (ulButtons != 0) {
      cancel = true;
    }
    if (
      Math.abs(sLeftStickX) > 5000 ||
      Math.abs(sLeftStickY) > 5000 ||
      Math.abs(sRightStickX) > 5000 ||
      Math.abs(sRightStickY) > 5000
    ) {
      cancel = true;
    }

    if (!cancel && Date.now() - this.dataTakenAt < 1000) {
      return;
    }
    this.dataTakenAt = Date.now();
    let degrees = 10;
    if (
      (!cancel && Math.abs(flSoftwareGyroDegreesPerSecondPitch) > degrees) ||
      Math.abs(flSoftwareGyroDegreesPerSecondYaw) > degrees ||
      Math.abs(flSoftwareGyroDegreesPerSecondRoll) > degrees
    ) {
      cancel = true;
    }

    if (cancel) {
      await this.serverAPI.callPluginMethod("apply_shader", {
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

  handleSuspend = async (val: any) => {
    await this.serverAPI.callPluginMethod("apply_shader", {
      screensaver: false,
    });
  };
}

// Content Component
const Content: VFC<{
  serverAPI: ServerAPI;
  logic: ReshadeckLogic;
  runningApps: RunningApps;
}> = ({
  serverAPI,
  logic,
  runningApps,
}: {
  serverAPI: ServerAPI;
  logic: ReshadeckLogic;
  runningApps: RunningApps;
}) => {
  const baseShader = {
    data: "None",
    label: "No Shader",
  } as SingleDropdownOption;
  const baseScreensaver = {
    data: "None",
    label: "No Screensaver",
  } as SingleDropdownOption;

  const [shaderOptions, setShaderOptions] = useState<DropdownOption[]>([
    baseShader,
  ]);
  const [screensaverOptions, setScreensaverOptions] = useState<
    DropdownOption[]
  >([baseScreensaver]);

  const [initialized, setInitialized] = useState<boolean>(false);

  const [currentEnabled, setCurrentEnabled] = useState<boolean>(
    logic.settings.enabled
  );
  const [activeAppId, setActiveAppId] = useState<string>(DEFAULT_APP);
  const [currentAppOverride, setCurrentAppOverride] = useState<boolean>(false);

  const currentAppOverridable = activeAppId !== DEFAULT_APP;
  const activeApp = logic.settings.ensureApp(activeAppId);
  const defaultApp = logic.settings.ensureApp(DEFAULT_APP);
  const currentApp = useMemo(
    () =>
      currentAppOverride && currentAppOverridable ? activeApp : defaultApp,
    [currentAppOverride, currentAppOverridable, activeApp, defaultApp]
  );

  const selectedShader = useMemo(
    () =>
      shaderOptions.find((o: DropdownOption) => o.data === currentApp.shader) ||
      baseShader,
    [currentApp.shader, shaderOptions]
  );

  const selectedScreensaver = useMemo(
    () =>
      screensaverOptions.find(
        (o: DropdownOption) => o.data === currentApp.screensaver
      ) || baseScreensaver,
    [currentApp.screensaver, screensaverOptions]
  );

  // Load options
  const init = async () => {
    setInitialized(false);
    const shaderListResult = (
      await serverAPI.callPluginMethod("get_shader_list", {})
    ).result as string[];
    const screensaverListResult = (
      await serverAPI.callPluginMethod("get_screensaver_list", {})
    ).result as string[];

    const shaderOptions = getShaderOptions(shaderListResult, baseShader);
    setShaderOptions(shaderOptions);

    const screensaverOptions = getShaderOptions(
      screensaverListResult,
      baseScreensaver
    );
    setScreensaverOptions(screensaverOptions);
    setInitialized(true);
  };
  useEffect(() => {
    init();
  }, []);

  const refreshApp = async (activeAppId: string) => {
    setActiveAppId(activeAppId);
    setCurrentAppOverride(logic.settings.ensureApp(activeAppId).hasSettings());
    logic.applyShader(activeAppId);
  };

  useEffect(() => {
    refreshApp(RunningApps.active());

    // return unregister handler
    return runningApps.listenActiveChange(refreshApp);
  }, [runningApps]);

  const onEnableChanged = useCallback(
    (enabled: boolean) => {
      setCurrentEnabled(enabled);
      logic.settings.enabled = enabled;
      saveSettingsToLocalStorage(logic.settings);
      logic.applyShader(activeAppId);
    },
    [activeAppId]
  );

  const onCurrentOverrideChanged = useCallback(
    (currentOverride: boolean) => {
      setCurrentAppOverride(currentOverride);
      // copy over shader when switching to per-app, otherwise remove it
      const newShader = currentOverride ? currentApp.shader : undefined;
      activeApp.shader = newShader;
      saveSettingsToLocalStorage(logic.settings);
      logic.applyShader(activeAppId);
    },
    [activeAppId]
  );

  const onShaderChanged = useCallback(
    (shader: DropdownOption) => {
      currentApp.shader = shader.data;
      saveSettingsToLocalStorage(logic.settings);
      logic.applyShader(activeAppId);
    },
    [currentApp]
  );

  const onScreensaverChanged = useCallback((screensaver: DropdownOption) => {
    currentApp.screensaver = screensaver.data;
    saveSettingsToLocalStorage(logic.settings);
    logic.applyShader(activeAppId);
  }, []);

  const getShaderOptions = (list: string[], baseOption: any) => {
    let options: DropdownOption[] = [baseOption];
    for (let item of list) {
      options.push({ data: item, label: item } as SingleDropdownOption);
    }
    return options;
  };

  return (
    <>
      <PanelSection title="General">
        <PanelSectionRow>
          <ToggleField
            label="Enable Reshadeck"
            checked={currentEnabled}
            disabled={!initialized}
            onChange={onEnableChanged}
          />
        </PanelSectionRow>
      </PanelSection>
      {initialized && currentEnabled ? (
        <>
          <PanelSection title="Profile">
            <PanelSectionRow>
              <ToggleField
                label="Use per-game profile"
                description={
                  "Currently using " +
                  (currentAppOverride && currentAppOverridable
                    ? "per-game"
                    : "global") +
                  " profile"
                }
                checked={currentAppOverride && currentAppOverridable}
                disabled={!currentAppOverridable}
                onChange={onCurrentOverrideChanged}
              />
            </PanelSectionRow>
          </PanelSection>
          <PanelSection title="Select Shader">
            <PanelSectionRow>
              <Dropdown
                menuLabel="Select shader"
                strDefaultLabel={selectedShader.label as string}
                rgOptions={shaderOptions}
                selectedOption={selectedShader}
                onChange={(newSelectedShader: DropdownOption) =>
                  onShaderChanged(newSelectedShader)
                }
              />
            </PanelSectionRow>
          </PanelSection>
          <PanelSection title="Select Screensaver">
            <PanelSectionRow>
              <Dropdown
                menuLabel="Select screensaver"
                strDefaultLabel={selectedScreensaver.label as string}
                rgOptions={screensaverOptions}
                selectedOption={selectedScreensaver}
                onChange={(newSelectedScreensaver: DropdownOption) =>
                  onScreensaverChanged(newSelectedScreensaver)
                }
              />
            </PanelSectionRow>
            <PanelSectionRow>
              <ButtonItem
                onClick={async () => {
                  await serverAPI.callPluginMethod("apply_shader", {
                    screensaver: true,
                  });
                  await serverAPI.toaster.toast({
                    title: "Starting Screensaver",
                    body: "Starting Screensaver",
                    duration: 100,
                    critical: true,
                  });
                  setTimeout(() => {
                    logic.screensaverActive = true;
                  }, 5000);
                }}
              >
                Start Screensaver
              </ButtonItem>
            </PanelSectionRow>
          </PanelSection>
        </>
      ) : null}
      <PanelSection title="Info">
        <PanelSectionRow>
          <div>
            Place any custom shaders in{" "}
            <pre>~/.local/share/gamescope/reshade/Shaders</pre> so that the .fx
            files are in the root of the Shaders folder.
          </div>
        </PanelSectionRow>
        <PanelSectionRow>
          <div>
            WARNING: Shaders can lead to dropped frames and possibly even severe
            performance problems.
          </div>
        </PanelSectionRow>
      </PanelSection>
    </>
  );
};

// Plugin Definition
export default definePlugin((serverApi: ServerAPI) => {
  const logic = new ReshadeckLogic(serverApi);

  const runningApps = new RunningApps();
  const listenForRunningApps = (enabled: boolean) => {
    if (enabled) {
      console.log("Listening for actively running apps");
      runningApps.register();
    } else {
      console.log("Stopped listening for actively running apps");
      runningApps.unregister();
    }
  };

  listenForRunningApps(logic.settings.enabled);

  const input_register =
    window.SteamClient.Input.RegisterForControllerStateChanges(
      logic.handleButtonInput
    );
  const suspend_registers = [
    window.SteamClient.System.RegisterForOnSuspendRequest(logic.handleSuspend),
    window.SteamClient.System.RegisterForOnResumeFromSuspend(
      logic.handleSuspend
    ),
  ];

  return {
    title: <div className={staticClasses.Title}>Reshadeck</div>,
    content: (
      <Content serverAPI={serverApi} logic={logic} runningApps={runningApps} />
    ),
    icon: <MdWbShade />,
    onDismount() {
      input_register.unregister();
      suspend_registers[0].unregister();
      suspend_registers[1].unregister();
    },
        alwaysRender: true
  };
});
