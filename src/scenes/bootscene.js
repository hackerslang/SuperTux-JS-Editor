import { configureFullscreenScaling } from '../helpers/fullscreenscaling.js';
import { GameSession } from '../object/game_session.js';
import { GameSettings } from '../object/game_settings.js';

export class BootScene extends Phaser.Scene {
    constructor() { super({ key: 'BootScene' }); }
    preload() {
        this.load.plugin('rexlineprogressplugin', 'plugins/rexlineprogressplugin.min.js', true);
        this.load.plugin('rexlocalstoragedataplugin', 'plugins/rexlocalstoragedataplugin.min.js', true);
    }
    create() {
        const storagePlugin = this.plugins.get('rexlocalstoragedataplugin');
        GameSession.initializeStorage(storagePlugin);
        GameSettings.initializeStorage(GameSession.storage);
        GameSettings.loadSettings();
        configureFullscreenScaling(this.game);
        this.scene.start('LevelSelectScene');
    }
}