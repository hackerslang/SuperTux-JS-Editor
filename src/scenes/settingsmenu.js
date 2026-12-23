import { GameSettings } from '../object/game_settings.js';
import { MenuScene } from './menuscene.js';



export class SettingsMenuScene extends MenuScene {
    constructor() {
        super({ key: 'SettingsMenuScene' });
    }

    preload() {
        super.preload();
        this.imageLoader.loadImagesFromData("settingsmenu", this);
    }

    makeMenu() {
        const items = [
            { caption: 'Audio', callBack: () => { this.scene.start('AudioMenuScene'); } },
            { caption: 'Video', callBack: () => { this.scene.start('VideoMenuScene'); } },
            { caption: 'Gameplay', callBack: () => { /* Gameplay settings callback */ } },
            { caption: 'Key Bindings', callBack: () => { /* Key Bindings settings callback */ } },
            { caption: 'Reset to Defaults', callBack: () => { GameSettings.reset(); } },
            { caption: 'Back', callBack: () => { this.scene.start('GameMenuScene'); } }
        ];

        this.createMenu(items, "Settings");
    }
}