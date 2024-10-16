import { LifetimeNotification, Router, ServerAPI } from "decky-frontend-lib";
import { loadSettingsFromLocalStorage } from "./settings";
import { DEFAULT_APP, FocusChangeEvent, OVERLAY_APP } from "./globals";

export class Backend {
    serverAPI: ServerAPI;
    dataTakenAt: number = Date.now();
    screensaverActive: boolean = false;
    focusedAppId: string | undefined = undefined;
    appFocused: boolean = false;

    constructor(serverAPI: ServerAPI) {
        this.serverAPI = serverAPI;
        this.applyShader();
    }

    private async backendCall<I, O>(name: string, params: I): Promise<O> {
        try {
            const res = await this.serverAPI!.callPluginMethod<I, O>(name, params);
            if (res.success) return res.result;
            else {
                console.error(res.result);
                throw res.result;
            }
        } catch (e) {
            console.error(e);
            throw e;
        }
    }

    getShaders = () => {
        return this.backendCall<{}, string[]>("get_shader_list", {})
    }

    getScreensavers = () => {
        return this.backendCall<{}, string[]>("get_screensaver_list", {})
    }

    applyShader = async (appid: string = DEFAULT_APP) => {
        const settings = loadSettingsFromLocalStorage();
        const appSettings = settings.perApp[appid];
        const defaultSettings = settings.perApp[DEFAULT_APP];
        const shader = appSettings ? appSettings.shader : defaultSettings.shader;
        if (settings.enabled && shader) {
            console.log(`Reshadeck: Applying shader ${shader} for app ${appid}`);
            await this.backendCall("set_shader", {
                "shader_name": shader,
            });
        } else {
            console.log(`Reshadeck: Disable shaders`);
            await this.backendCall("set_shader", {
                "shader_name": "0"
            })
        }
    }

    startScreensaver = async () => {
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
    }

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

    handleFocus = (fce: FocusChangeEvent) => {
        const appid = fce.focusedApp.appid.toString();
        if (appid === this.focusedAppId) return;

        // Either we've focussed a non-overlay app
        const appFocused = appid !== OVERLAY_APP;
        // OR we are running a focusable overlay EG Home
        const homeFocused = !!fce.rgFocusable.find(x => x.appid.toString() === OVERLAY_APP);

        if (appFocused) {
            console.log(`Reshadeck: Focused ${appid}`);
            this.focusedAppId = appid;
            this.applyShader(appid);
        } else if (homeFocused) {
            console.log(`Reshadeck: Focused Steam`);
            this.focusedAppId = undefined;
            this.applyShader();
        }
    };

    handleAppLifetime = () => {
        const runningApp = Router.RunningApps.find(x => x.appid === this.focusedAppId);
        if (!runningApp) {
            console.log(`Reshadeck: Stopping ${this.focusedAppId}`)
            this.focusedAppId = undefined;
            this.applyShader();
        }
    }

    handleSuspend = () => {
        this.backendCall("apply_shader", {
            screensaver: false,
        });
    };
}
