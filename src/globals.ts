import { AppOverview, DisplayStatus, LifetimeNotification } from "decky-frontend-lib";

export const DEFAULT_APP = "0";
export const OVERLAY_APP = "769";

// only the needed subset of the SteamClient
declare var SteamClient: {
  GameSessions: {
    RegisterForAppLifetimeNotifications: (
      cb: (app: LifetimeNotification) => void
    ) => { unregister: () => void };
  };
  Apps: {
    RegisterForGameActionStart: (
      cb: (actionType: number, gameID: string, status: string) => void
    ) => { unregister: () => void };
    RegisterForGameActionTaskChange: (
      cb: (
        actionType: number,
        gameID: string,
        action: string,
        status: string
      ) => void
    ) => { unregister: () => void };
  };
  System: {
    RegisterForOnSuspendRequest: (cb: () => Promise<any> | void) => {
      unregister: () => void;
    };
    RegisterForOnResumeFromSuspend: (cb: () => Promise<any> | void) => {
      unregister: () => void;
    };
    UI: {
      // careful it's firing a lot in intervals, should be throttled
      RegisterForFocusChangeEvents: (cb: (fce: FocusChangeEvent) => void) => {
        unregister: () => void;
      };
      RegisterForSystemKeyEvents: (cb: (key: SystemKeyEvent) => void) => void;
    };
  };
};

export interface SystemKeyEvent {
  eKey: number;
  nControllerIndex: number;
  nAppId: number;
}

export interface AppOverviewExt extends AppOverview {
  appid: string; // base
  display_name: string; // base
  display_status: DisplayStatus; // base
  sort_as: string; // base
  icon_data: string; // base, base64 encoded image
  icon_data_format: string; // base, image type without "image/" (e.g.: jpg, png)
  icon_hash: string; // base, url hash to fetch the icon for steam games (e.g.: "/assets/" + appid + "_icon.jpg?v=" + icon_hash)
  m_gameid: string; // base, id for non-steam games
}

export interface AppOverviewExtPG {
  instanceid: number; // keep track of the pid of the reaper process
  is_paused: boolean; // keep track of a paused application
  last_pause_state: boolean; // keep track the state before suspend
  pause_state_callbacks: ((state: boolean) => void)[]; // pause state callbacks
  sticky_state: boolean; // keep track of the sticky state
  sticky_state_callbacks: ((state: boolean) => void)[]; // sticky state callbacks
}

export interface FocusChangeEvent {
  rgFocusable: Focusable[];
  focusedApp: Focusable;
} 

export interface Focusable {
    appid: number; // Steam AppID
    pid: number; // pid of the focused process
    strExeName: string; // name of the running executable getting focus e.g.: 'steamwebhelper' when not in a game, or something like 'Shadows Over Loathing.exe' when in game
    windowid: number; // window id number
}