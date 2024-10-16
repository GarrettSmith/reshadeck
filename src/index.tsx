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
import React, { useState, useCallback, useEffect, useMemo } from "react";
import { MdWbShade } from "react-icons/md";
import { useSettings, } from "./settings";
import { Backend } from "./backend";
import { DEFAULT_APP } from "./globals";
import { TitleView } from "./components/TitleView";

const BASE_SHADER = {
  data: "None",
  label: "No Shader",
} as SingleDropdownOption;

const BASE_SCREENSAVER = {
  data: "None",
  label: "No Screensaver",
} as SingleDropdownOption;

const getShaderOptions = (list: string[], baseOption: SingleDropdownOption) => {
  let options: DropdownOption[] = [baseOption];
  for (let item of list) {
    options.push({ data: item, label: item });
  }
  return options;
};

// Content Component
const Content = ({ backend, }: { backend: Backend; }) => {
  const [initialized, setInitialized] = useState<boolean>(false);

  const focusedApp = backend.focusedAppId;
  const settings = useSettings({ onChange: () => backend.applyShader(focusedApp) });

  const currentAppOverridable = !!focusedApp;
  const currentAppOverride = currentAppOverridable && !!settings.getApp(focusedApp);
  const currentSettings = settings.getApp(currentAppOverride ? focusedApp : DEFAULT_APP);

  const [shaderOptions, setShaderOptions] = useState<DropdownOption[]>([BASE_SHADER,]);
  const [screensaverOptions, setScreensaverOptions] = useState<DropdownOption[]>([BASE_SCREENSAVER]);

  const selectedShader = useMemo(
    () =>
      shaderOptions.find((o: DropdownOption) => o.data === currentSettings?.shader) ||
      BASE_SHADER,
    [currentSettings?.shader, shaderOptions]
  );

  const selectedScreensaver = useMemo(
    () =>
      screensaverOptions.find(
        (o: DropdownOption) => o.data === settings.screensaver
      ) || BASE_SCREENSAVER,
    [settings.screensaver, screensaverOptions]
  );

  // Load options
  useEffect(() => {
    const init = async () => {
      setInitialized(false);
      const shaderListResult = await backend.getShaders();
      const screensaverListResult = await backend.getScreensavers();

      const shaderOptions = getShaderOptions(shaderListResult, BASE_SHADER);
      setShaderOptions(shaderOptions);

      const screensaverOptions = getShaderOptions(
        screensaverListResult,
        BASE_SCREENSAVER
      );
      setScreensaverOptions(screensaverOptions);
      setInitialized(true);
    };
    init();
  }, []);

  const onCurrentOverrideChanged = useCallback(
    (override: boolean) => {
      if (!focusedApp) return;
      if (override) {
        settings.addAppOverride(focusedApp, currentSettings?.shader)
      } else {
        settings.removeAppOverride(focusedApp)
      }
    },
    [settings, focusedApp, currentSettings?.shader]
  );

  return (
    <>
      <PanelSection title="General">
        <PanelSectionRow>
          <ToggleField
            label="Enable Reshadeck"
            checked={settings.enabled}
            disabled={!initialized}
            onChange={settings.setEnabled}
          />
        </PanelSectionRow>
      </PanelSection>
      {initialized && settings.enabled ? (
        <>
          <PanelSection title="Profile">
            <PanelSectionRow>
              <ToggleField
                label="Use per-game profile"
                description={
                  "Currently using " +
                  (currentAppOverride ? "per-game" : "global") +
                  " profile"
                }
                checked={currentAppOverride}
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
                onChange={(option: DropdownOption) =>
                  settings.setAppShader(focusedApp ?? DEFAULT_APP, option.data)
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
                onChange={(option: DropdownOption) =>
                  settings.setScreensaver(option.data)
                }
              />
            </PanelSectionRow>
            <PanelSectionRow>
              <ButtonItem onClick={backend.startScreensaver}>
                Start Screensaver
              </ButtonItem>
            </PanelSectionRow>
          </PanelSection>
        </>
      ) : null}
    </>
  );
};

// Plugin Definition
export default definePlugin((serverApi: ServerAPI) => {
  const backend = new Backend(serverApi);

  const inputRegister = SteamClient.Input.RegisterForControllerStateChanges(backend.handleButtonInput);
  const suspendRegister = SteamClient.System.RegisterForOnSuspendRequest(backend.handleSuspend);
  const resumeRegister = SteamClient.System.RegisterForOnResumeFromSuspend(backend.handleSuspend);
  const focusRegister = SteamClient.System.UI.RegisterForFocusChangeEvents(backend.handleFocus);
  const lifetimeRegister = SteamClient.GameSessions.RegisterForAppLifetimeNotifications(backend.handleAppLifetime)

  return {
    title: <div className={staticClasses.Title}>Reshadeck</div>,
    titleView: <TitleView />,
    content: (
      <Content backend={backend} />
    ),
    icon: <MdWbShade />,
    onDismount() {
      inputRegister.unregister();
      suspendRegister.unregister();
      resumeRegister.unregister();
      focusRegister.unregister();
      lifetimeRegister.unregister();
    }
  };
});
