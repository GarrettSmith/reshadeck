import { useCallback, useMemo, useState } from "react";

const SETTINGS_KEY = "reshadeck";

export type AppSetting = {
  shader?: string;
}

export type Settings = {
  enabled: boolean;
  perApp: Record<string, AppSetting>;
  screensaver?: string;
}

const DEFAULT_APP_SETTINGS: AppSetting = {};
const DEFAULT_SETTINGS: Settings = { enabled: false, perApp: { DEFAULT_APP: DEFAULT_APP_SETTINGS } };

export function loadSettingsFromLocalStorage(): Settings {
  console.log("Reshadeck: Loading settings");
  try {
    const settingsString = localStorage.getItem(SETTINGS_KEY);
    const settings = settingsString ? JSON.parse(settingsString) : DEFAULT_SETTINGS;
    console.log("Reshadeck: Settings loaded", settings);
    return settings;
  } catch (e) {
    console.error(e);
    console.log("Reshadeck: Settings failed to load, using defaults");
    return DEFAULT_SETTINGS;
  }
}

export function saveSettingsToLocalStorage(settings: Settings) {
  console.log("Reshadeck: Saving settings");
  const settingsString = JSON.stringify(settings);
  console.log(`Reshadeck: Saving stringified settings\n${settingsString}`);
  localStorage.setItem(SETTINGS_KEY, settingsString);
  console.log("Reshadeck: Settings saved");
}

export const useSettings = ({ onChange }: { onChange?: (newSettings: Settings) => void}) => {
  const [settings, setSettings] = useState<Settings>(loadSettingsFromLocalStorage());

  const set = useCallback((newSettings: Settings) => {
    setSettings(newSettings);
    saveSettingsToLocalStorage(newSettings);
    onChange?.(newSettings);
  }, [])

  const setEnabled = (enabled: boolean) =>  set({ ...settings, enabled }); 

  const getApp = (appid: string): AppSetting | undefined => settings.perApp[appid]; 

  const setAppShader = (appid: string, shader: string) => {
    const app = getApp(appid);
    set({ ...settings, perApp: { ... settings.perApp, [appid]: { ...app, shader }}});
  }

  const setScreensaver = (screensaver: string) => set({ ...settings, screensaver });

  const addAppOverride = (appid: string, shader?: string) => 
    set({ ...settings, perApp: { ...settings.perApp, [appid]: DEFAULT_APP_SETTINGS }});
  

  const removeAppOverride = (appid: string) => {
    const newPerApp = { ...settings.perApp };
    delete newPerApp[appid];
    set({ ...settings, perApp: newPerApp });
  }

  return useMemo(() => ({
    enabled: settings.enabled,
    screensaver: settings.screensaver,
    setEnabled,
    getApp,
    setAppShader,
    setScreensaver,
    addAppOverride,
    removeAppOverride,
  }), [settings])
}