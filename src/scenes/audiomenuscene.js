import { CANVAS_WIDTH } from '../game.js';
import { MenuScene } from './menuscene.js';
import { Cursor } from '../object/ui/cursor.js';
import { audioSettings, playSoundEffect, setAudioSetting } from '../helpers/audiosettings.js';

const BUTTON_COLOR = 0x515174;
const BUTTON_HOVER_COLOR = 0x7070a5;

const TEXT_STYLE = {
    fontFamily: 'SuperTux-Medium',
    fontSize: '22px',
    color: '#ffffff',
    stroke: '#1c1c2e',
    strokeThickness: 3
};

export class AudioMenuScene extends MenuScene {
    constructor() {
        super({ key: 'AudioMenuScene' });
        this.audioSettings = audioSettings;
    }

    create() {
        this.cursor = new Cursor({ scene: this });
        this.rexUI.add.roundRectangle(CANVAS_WIDTH / 2, 340, 560, 560, 28, 0x272c2f, 0.95)
            .setStrokeStyle(3, 0x1c1c2e);

        this.add.text(CANVAS_WIDTH / 2, 130, 'Audio', {
            ...TEXT_STYLE,
            fontSize: '48px',
            strokeThickness: 6
        }).setOrigin(0.5);

        this.createCheckbox('Sounds', 'sounds', 260);
        this.createCheckbox('Music', 'music', 320);
        this.createSlider('Sounds Volume', 'soundsVolume', 380);
        this.createSlider('Music Volume', 'musicVolume', 440);

        const back = this.rexUI.add.label({
            width: 220,
            height: 54,
            background: this.add.polygon(0, 0, [0, 27, 27, 0, 193, 0, 220, 27, 193, 54, 27, 54], BUTTON_COLOR)
                .setStrokeStyle(2, 0x1c1c2e),
            text: this.add.text(0, 0, 'Back', TEXT_STYLE),
            align: 'center'
        });
        this.rexUI.add.buttons({
            x: CANVAS_WIDTH / 2,
            y: 540,
            buttons: [back]
        }).layout()
            .on('button.over', button => {
                button.getElement('background').setFillStyle(BUTTON_HOVER_COLOR);
                this.cursor.setCursorLink(true);
                playSoundEffect(this, "shoot");
            })
            .on('button.out', button => {
                button.getElement('background').setFillStyle(BUTTON_COLOR);
                this.cursor.setCursorLink(false);
            })
            .on('button.click', () => {
                this.cursor.setCursorLink(false);
                this.scene.start('SettingsMenuScene');
            });
    }

    createCheckbox(label, key, y) {
        this.add.text(320, y, label, TEXT_STYLE).setOrigin(0, 0.5);
        this.rexUI.add.checkbox({
            x: 650,
            y,
            width: 32,
            height: 32,
            color: 0x7070a5,
            uncheckedColor: 0x515174,
            value: this.audioSettings[key]
        }).on('valuechange', value => {
            setAudioSetting(this.sound, key, value);
        });
    }

    createSlider(label, key, y) {
        this.add.text(320, y, label, TEXT_STYLE).setOrigin(0, 0.5);
        const valueLabel = this.add.text(731, y, String(Math.round(this.audioSettings[key] * 100)), TEXT_STYLE)
            .setOrigin(0, 0.5);
        this.rexUI.add.slider({
            x: 625,
            y,
            width: 180,
            height: 24,
            orientation: 'x',
            track: this.add.rectangle(0, 0, 180, 8, 0x515174),
            indicator: this.add.rectangle(0, 0, 180, 8, 0x7070a5),
            thumb: this.add.circle(0, 0, 12, 0xffffff),
            input: 'drag',
            tick: 0.01,
            value: this.audioSettings[key],
            valuechangeCallback: value => {
                setAudioSetting(this.sound, key, value);
                valueLabel.setText(String(Math.round(value * 100)));
            }
        }).layout();
    }
}
