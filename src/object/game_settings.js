const SETTINGS_SLOT = '4';

export class GameSettings
{
    static session = {};
    static storage = null;
    static audioSettings = {
        sounds: true,
        music: true,
        soundsVolume: 1,
        musicVolume: 1
    };
    static videoSettings = {
        fullScreen: false
    };

    static initialize(config = {}) {
        Object.assign(GameSettings.audioSettings, {
            sounds: true,
            music: true,
            soundsVolume: 1,
            musicVolume: 1
        }, config.audioSettings);
        Object.assign(GameSettings.videoSettings, {
            fullScreen: false
        }, config.videoSettings);
    }

    static reset() {
        GameSettings.initialize();
        GameSettings.saveSettings();
    }

    static getSetting(name, group) {
        if (group === undefined) {
            return GameSettings[name];
        }

        return GameSettings[group][name];
    }

    static setSetting(name, value, group) {
        if (group === undefined) {
            GameSettings[name] = value;
        } else {
            GameSettings[group][name] = value;
        }

        this.saveSettings();
    }

    static saveSettings() {
        GameSettings.storage.save(SETTINGS_SLOT, {
            audioSettings: GameSettings.audioSettings,
            videoSettings: GameSettings.videoSettings
        });
    }

    static loadSettings() {
        const settings = GameSettings.storage.load(SETTINGS_SLOT);

        GameSettings.initialize(settings || {});
    }

    static initializeStorage(storage)
    {
        GameSettings.storage = storage;
    }
}