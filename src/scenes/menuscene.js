import { FontLoader } from '../object/ui/fontloader.js';
import { AudioLoader } from '../helpers/audioloader.js';
import { playSoundEffect } from '../helpers/audiosettings.js';
import { ImageLoader } from '../helpers/imageloader.js';
import { KeyController } from '../object/controller.js';
import { Cursor } from '../object/ui/cursor.js';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../game.js';
import { HorizontalLine } from '../object/ui/menu.js';

const BUTTON_COLOR = 0x515174;
const BUTTON_HOVER_COLOR = 0x7070a5;
const BUTTON_BORDER_COLOR = 0x1c1c2e;
const BUTTON_WIDTH = 320;
const BUTTON_MAX_HEIGHT = 54;
const MENU_TOP = 210;
const MENU_BOTTOM = 550;
const BUTTON_SPACING = 8;

export class MenuScene extends Phaser.Scene {
    constructor(config) {
        super({ key: config.key });

        this.dialogActive = false;

        this.isInMenu = true;
    }

    preload() {
        this.initSoundLoader();
        this.initImageLoader();
        this.generateKeyController();
        this.loadSounds();

        this.backgroundReady = false;
    }

    create() {
        this.initCursor();
        this.cursor = new Cursor({ scene: this });
        this.addSounds();
        this.makeMenu();
    }

    loadSounds() {
        var keys = ["menu"];

        this.loadSoundsForKeys(keys);
    }

    loadSoundsForKeys(keys) {
        var self = this;

        keys.forEach(key => self.audioLoader.loadAudioFromData(key));
    }

    addSounds() {
        var keys = ["menu"];

        this.addSoundsForKeys(keys);
    }

    addSoundsForKeys(keys) {
        var self = this;

        keys.forEach(key => self.audioLoader.addSoundsFromData(key));
    }

    setDialogActive(active) {
        this.dialogActive = active;
    }

    isDialogActive() {
        return this.dialogActive;
    }

    initImageLoader() {
        if (this.imageLoader === undefined) {
            this.imageLoader = new ImageLoader({ scene: this });
        }
    }

    initSoundLoader() {
        if (this.audioLoader === undefined) {
            this.audioLoader = new AudioLoader({ scene: this });
        }
    }

    generateKeyController() {
        this.keyController = new KeyController(this);
    }

    createMenu(items, titleText) {
        const title = this.add.text(CANVAS_WIDTH / 2, 130, titleText, {
            fontFamily: 'SuperTux-Medium',
            fontSize: '48px',
            color: '#ffffff',
            stroke: '#1c1c2e',
            strokeThickness: 6,
            resolution: 2,
            padding: { x: 8, y: 8 },
            shadow: {
                offsetX: 3,
                offsetY: 4,
                color: '#000000',
                blur: 4,
                stroke: true,
                fill: true
            }
        }).setOrigin(0.5);

        document.fonts.load('48px "SuperTux-Medium"').then(fonts => {
            if (fonts.length === 0) {
                console.error('Unable to load the SuperTux-Medium menu font.');
            } else if (title.scene) {
                title.updateText();
            }
        }).catch(error => console.error('Unable to load the SuperTux-Medium menu font:', error));

        const message = this.add.text(CANVAS_WIDTH / 2, 570, '', {
            fontFamily: 'SuperTux-Medium',
            fontSize: '20px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const buttonHeight = items.length > 0
            ? Math.min(BUTTON_MAX_HEIGHT, Math.floor((MENU_BOTTOM - MENU_TOP - BUTTON_SPACING * (items.length - 1)) / items.length))
            : BUTTON_MAX_HEIGHT;
        const bevel = buttonHeight / 2;
        const buttonPoints = [0, bevel, bevel, 0, BUTTON_WIDTH - bevel, 0,
            BUTTON_WIDTH, bevel, BUTTON_WIDTH - bevel, buttonHeight, bevel, buttonHeight];
        const menuHeight = items.length * buttonHeight + Math.max(0, items.length - 1) * BUTTON_SPACING;

        const buttons = items.map(item => this.rexUI.add.label({
            width: BUTTON_WIDTH,
            height: buttonHeight,
            background: this.add.polygon(0, 0, buttonPoints, BUTTON_COLOR)
                .setStrokeStyle(2, BUTTON_BORDER_COLOR, 1),
            text: this.add.text(0, 0, item.caption, {
                fontFamily: 'SuperTux-Medium',
                fontSize: '18px',
                color: '#ffffff',
                resolution: 2,
                padding: { x: 4, y: 4 },
                shadow: {
                    offsetX: 2,
                    offsetY: 2,
                    color: '#000000',
                    blur: 0,
                    fill: true
                }
            }),
            align: 'center'
        }));

        const menu = this.rexUI.add.buttons({
            x: CANVAS_WIDTH / 2,
            y: MENU_TOP + menuHeight / 2,
            orientation: 'y',
            buttons: buttons,
            space: { item: BUTTON_SPACING }
        });

        menu.layout();
        buttons.forEach(button => {
            const shadow = this.add.polygon(button.x + 3, button.y + 4, buttonPoints, 0x000000, 0.35);
            this.children.sendToBack(shadow);
        });

        menu
            .on('button.over', button => {
                button.getElement('background').setFillStyle(BUTTON_HOVER_COLOR);
                this.cursor.setCursorLink(true);
                playSoundEffect(this, "shoot");
            })
            .on('button.out', button => {
                button.getElement('background').setFillStyle(BUTTON_COLOR);
                this.cursor.setCursorLink(false);
            })
            .on('button.click', (button, index) => {
                items[index].callBack();
            });
    }

    preloadFonts() {
        var fontLoader = new FontLoader();

        fontLoader.loadRawTtfFont(this, "Supertux-Medium-TrueType", "./assets/fonts/Supertux-Medium.ttf");  
        fontLoader.loadFont(this, "SuperTuxBigFontFlashy");
        fontLoader.loadFont(this, "SuperTuxBigColorFul");
        fontLoader.loadFont(this, "SuperTuxBigColorFulWhite");
        fontLoader.loadFont(this, "SuperTuxSmallColorFul");
        fontLoader.loadFont(this, "SuperTuxBigFont");
        fontLoader.loadFont(this, "SuperTuxBigFontColored");
        fontLoader.loadFont(this, "SuperTuxSmallFont");
    }

    createOverlayDark() {
        var rect = this.add.rectangle(0, 0, this.game.canvas.width, this.game.canvas.height, 0x272c2f, 0.95);

        rect.setOrigin(0, 0);
    }

    initCursor() {
        this.cursor = new Cursor({ scene: this });

        this.cursor.setDefaultCursor();

        this.input.on('pointerdown', (pointer, gameObjects) => {
            this.cursor.setCursorDown();
        });

        this.input.on('pointerup', (pointer, gameObjects) => {
            this.cursor.setDefaultCursor();
        });
    }

    resumeGame() {

    }

    update(time, delta) {
        this.cursor.update(time, delta);
    }
}