import { LevelSelectScene } from './scenes/levelselectscene.js'
import { LoadGameScene } from './scenes/loadgamescene.js';
import { SectorScene1, SectorScene2, SectorScene3 } from './scenes/sectorscene.js';
import { PauseScene } from './scenes/pausescene.js';
import { GameMenuScene } from './scenes/gamemenuscene.js';
import { GameSlotMenuScene } from './scenes/gameslotmenuscene.js';
import { SettingsMenuScene } from './scenes/settingsmenu.js';
import { AudioMenuScene } from './scenes/audiomenuscene.js';
import { VideoMenuScene } from './scenes/videomenuscene.js';
import { BootScene } from './scenes/bootscene.js';
import { EditorScene } from './scenes/editorscene.js';
const LineProgressPlugin = window.LineProgressPlugin || window.rexlineprogressplugin || window.rexPlugins?.LineProgressPlugin;
const RexUIPlugin = window.rexuiplugin;

export const CANVAS_WIDTH = 1024;
export const CANVAS_HEIGHT = 768;
export const GAME_GRAVITY = 900;

export const GlobalGameConfig = {
    type: Phaser.AUTO,
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    dom: {
        createContainer: true
    },
    // mipmapFilter: "LINEAR",
    plugins: {
        global: [
            { key: 'rexLineProgressPlugin', plugin: LineProgressPlugin, start: true }
        ],
        scene: [
            { key: 'rexUI', plugin: RexUIPlugin, mapping: 'rexUI' }
        ]
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: GAME_GRAVITY }, //600
            debug: false
            //,fixedStep: false
        }
    },
    scene: [
        EditorScene
    ],
    scale: {
        CANVAS_HEIGHT,
        CANVAS_WIDTH,
        parent: 'canvas',
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        autoRound: true,
    },
    render: {
        pixelArt: false,
        roundPixels: true,
        antialias: true,
    }
    //},
    //powerPreference: "high-performance"
};

export const game = new Phaser.Game(GlobalGameConfig);