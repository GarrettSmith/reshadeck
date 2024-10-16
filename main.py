import decky_plugin
from pathlib import Path
import subprocess
import shutil

logger = decky_plugin.logger
logger.name = 'Reshadeck'

destination_folder = decky_plugin.DECKY_USER_HOME + "/.local/share/gamescope/reshade/Shaders"
shaders_folder = decky_plugin.DECKY_PLUGIN_DIR + "/shaders"

class Plugin:
    _enabled = False
    _current = "0"
    _current_screensaver = "SS_ScreenOff.fx"

    def _get_all_shaders():
        return sorted([str(p.name) for p in Path(destination_folder).glob("*.fx")])

    async def get_shader_list(self):
        shaders = [s for s in Plugin._get_all_shaders() if not s.startswith("SS_")]
        return shaders

    async def get_screensaver_list(self):
        shaders = [s for s in Plugin._get_all_shaders() if s.startswith("SS_")]
        return shaders

    async def get_current_shader(self):
        return Plugin._current

    async def get_current_screensaver(self):
        return Plugin._current_screensaver

    def _set_gamescope_effect(effect):
        try:
            ret = subprocess.run(
                [
                    "xprop", "-root",
                    "-f", "GAMESCOPE_RESHADE_EFFECT", "8u",
                    "-set", "GAMESCOPE_RESHADE_EFFECT", effect,
                ],
                env={"DISPLAY": ":0"},
                capture_output=True
            )
            logger.info(ret)
            return ret
        except Exception:
            logger.exception("Failed to set effect")

    async def apply_shader(self, screensaver):
        shader_name = Plugin._current if not screensaver else Plugin._current_screensaver
        logger.info("Applying shader " + shader_name)
        Plugin._set_gamescope_effect(shader_name)

    async def set_shader(self, shader_name):
        logger.info("Setting and applying shader " + shader_name)
        Plugin._set_gamescope_effect(shader_name)
        Plugin._current = shader_name

    async def set_screensaver(self, shader_name):
        logger.info("Setting screensaver " + shader_name)
        Plugin._current_screensaver = shader_name

    async def _main(self):
        try:
            Path(destination_folder).mkdir(parents=True, exist_ok=True)

            for item in Path(shaders_folder).glob("*.fx"):
                try:
                    logger.info(f"copy {item}")
                    shutil.copy(item, destination_folder)
                except Exception:
                    logger.exception(f"could not copy {item}")
            logger.info("Initialized")
            logger.info(str(await Plugin.get_shader_list(self)))
        except Exception:
            logger.exception("main")
