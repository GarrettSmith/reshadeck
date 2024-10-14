import {
  JsonObject,
  JsonProperty,
  JsonSerializer,
} from "typescript-json-serializer";
import { DEFAULT_APP } from "./utils";

const SETTINGS_KEY = "reshadeck.settings";

const serializer = new JsonSerializer();

@JsonObject()
export class AppSetting {
  @JsonProperty()
  shader?: string;
  @JsonProperty()
  screensaver?: string;

  hasSettings(): boolean {
    if (this.shader != undefined) return true;
    return false;
  }
}

@JsonObject()
export class Settings {
  @JsonProperty()
  enabled: boolean = true;
  @JsonProperty({ dataStructure: "dictionary", type: AppSetting })
  perApp: { [appId: string]: AppSetting } = {};

  ensureApp(appId: string): AppSetting {
    if (!(appId in this.perApp)) {
      this.perApp[appId] = new AppSetting();
    }
    return this.perApp[appId];
  }

  getShader(appId: string): string | null {
    if (this.perApp[appId]?.shader != undefined)
      return this.perApp[appId].shader!!;
    if (this.perApp[DEFAULT_APP]?.shader != undefined)
      return this.perApp[DEFAULT_APP].shader!!;
    return null;
  }

  getScreensaver(appId: string): string | null {
    if (this.perApp[appId]?.screensaver != undefined)
      return this.perApp[appId].screensaver!!;
    if (this.perApp[DEFAULT_APP]?.screensaver != undefined)
      return this.perApp[DEFAULT_APP].screensaver!!;
    return null;
  }
}

export function loadSettingsFromLocalStorage(): Settings {
  console.log("Reshadeck: Loading settings");
  const settingsString = localStorage.getItem(SETTINGS_KEY) || "{}";
  console.log(`Reshadeck: Loaded settings\n${settingsString}`);
  const settingsJson = JSON.parse(settingsString);
  try {
    const settings = serializer.deserializeObject(settingsJson, Settings);
    console.log("Reshadeck: Settings loaded");
    return settings || new Settings();
  } catch (e) {
    console.error(e);
    return new Settings();
  }
}

export function saveSettingsToLocalStorage(settings: Settings) {
  console.log("Reshadeck: Saving settings");
  const settingsJson = serializer.serializeObject(settings) || {};
  const settingsString = JSON.stringify(settingsJson);
  console.log(`Reshadeck: Saving stringified settings\n${settingsString}`);
  localStorage.setItem(SETTINGS_KEY, settingsString);
  console.log("Reshadeck: Settings saved");
}
