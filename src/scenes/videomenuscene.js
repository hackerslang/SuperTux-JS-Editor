import { CANVAS_WIDTH } from '../game.js';
import { requestFullscreenKeyboardLock } from '../helpers/fullscreenscaling.js';
import { GameSettings } from '../object/game_settings.js';
import { MenuScene } from './menuscene.js';

export class VideoMenuScene extends MenuScene {
    constructor() {
        super({ key: 'VideoMenuScene' });
    }

    create() {
        super.create();

        const message = this.add.text(CANVAS_WIDTH / 2, 500, '', {
            fontFamily: 'SuperTux-Medium',
            fontSize: '20px',
            color: '#ffffff',
            stroke: '#1c1c2e',
            strokeThickness: 3
        }).setOrigin(0.5);

        const onFullscreenChanged = () => {
            message.setText('');
            GameSettings.setSetting('fullScreen', this.scale.isFullscreen, 'videoSettings');
        };
        const onUnsupported = () => message.setText('Fullscreen is not supported.');
        const onFailed = error => {
            console.error('Unable to change fullscreen mode:', error);
            message.setText('Unable to change fullscreen mode.');
        };
        this.scale.on(Phaser.Scale.Events.ENTER_FULLSCREEN, onFullscreenChanged);
        this.scale.on(Phaser.Scale.Events.LEAVE_FULLSCREEN, onFullscreenChanged);
        this.scale.on(Phaser.Scale.Events.FULLSCREEN_UNSUPPORTED, onUnsupported);
        this.scale.on(Phaser.Scale.Events.FULLSCREEN_FAILED, onFailed);
        this.events.once('shutdown', () => {
            this.scale.off(Phaser.Scale.Events.ENTER_FULLSCREEN, onFullscreenChanged);
            this.scale.off(Phaser.Scale.Events.LEAVE_FULLSCREEN, onFullscreenChanged);
            this.scale.off(Phaser.Scale.Events.FULLSCREEN_UNSUPPORTED, onUnsupported);
            this.scale.off(Phaser.Scale.Events.FULLSCREEN_FAILED, onFailed);
        });
    }

    makeMenu() {
        this.createMenu([
            { caption: 'Toggle fullscreen', callBack: () => {
                if (!this.scale.isFullscreen) requestFullscreenKeyboardLock();
                this.scale.toggleFullscreen();
            } },
            { caption: 'Back', callBack: () => this.scene.start('SettingsMenuScene') }
        ], 'Video');
    }
}
