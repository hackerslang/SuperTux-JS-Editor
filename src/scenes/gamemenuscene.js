import { game, CANVAS_WIDTH, CANVAS_HEIGHT } from '../game.js';
import { FontLoader } from '../object/ui/fontloader.js';
import { KeyController } from '../object/controller.js';
import { SectorSwapper } from '../object/level/sector_swapper.js';
import { Sector } from '../object/level/sector.js';
import { ImageButton, ClickableHoverableRecangle } from '../object/ui/menu.js';
import { ImageLoader } from '../helpers/imageloader.js';
import { MenuScene } from './menuscene.js';
import { Cursor } from '../object/ui/cursor.js';

export class GameMenuScene extends MenuScene {
    constructor() {
        super({ key: 'GameMenuScene' });
    }

    preload() {
        super.preload();
        this.imageLoader.loadImagesFromData("gamemenu", this);
    }

    create() {
        super.create();
    }

    makeMenu() {
        var items = [
            {
                caption: "Resume Game",
                callBack: this.resumeGame
            },
            {
                caption: "Load Game",
                callBack: this.launchLoadGameMenu
            },
            {
                caption: "Save Game",
                callBack: this.launchSaveGameMenu
            },
            {
                caption: "Settings",
                callBack: () => { this.scene.start('SettingsMenuScene'); }
            },
            {
                caption: "Restart Level",
                callBack: () => { }
            },
            {
                caption: "Abort Level",
                callBack: () => { }
            },
            {
                caption: "Exit to Main Menu",
                callBack: null
            }
        ];

        this.createMenu(items, "Game Menu");
    }

    menuItemDown(menuItem) {
        this.cursor.setCursorLink(false);
        this.cursor.setCursorLinkDown();
        this.currentMenuItemPointerDown = menuItem;
    }

    menuItemClick(menuItem) {
        menuItem.hover();
        this.cursor.setCursorLink(true);

        if (this.currentMenuItemPointerDown != null) {
            if (this.currentMenuItemPointerDown.text == menuItem.text) {
                menuItem.callBack();
            }
        }
    }

    getLongestMenuItemName(items) {
        var longestText = "";

        items.forEach((item) => {
            if (item.text.length > longestText.length) {
                longestText = item.text;
            }
        });

        return longestText;
    }

    generateKeyController() {
        this.keyController = new KeyController(this);
    }

    update(time, delta) {
        super.update(time, delta);
        this.keyController.update();

        if (this.keyController.pressed('menu')) {
            this.resumeGame();
        }
    }

    resumeGame() {
        super.resumeGame();
        game.scene.stop("GameMenuScene");
        game.scene.resume(SectorSwapper.getCurrentSceneKey());
        Sector.currentSectorScene.resumeGame();
    }

    launchSaveGameMenu() {
        game.scene.stop("GameMenuScene");
        game.scene.start("GameSlotMenuScene", "savegame");
    }

    launchLoadGameMenu() {
        game.scene.stop("GameMenuScene");
        game.scene.start("GameSlotMenuScene", "loadgame");
    }

    launchSettingsMenu() {
        game.scene.stop("GameMenuScene");
        game.scene.start("SettingsMenuScene"); 
    }
}

class ImageButtonMenuItem {
    constructor(config) {
        this.scene = config.scene;
        this.x = config.x;
        this.y = config.y;
        this.originX = config.originX || 0.5;
        this.originY = config.originY || 0.5;
        this.texture = config.texture;
        this.hoverTexture = config.hoverTexture;
        this.callBack = config.callBack;
        this.init();
    }

    init() {
        
    }
}

class TextMenuItem {
    constructor(config) {
        this.scene = config.scene;
        this.x = config.x;
        this.y = config.y;
        this.glyphWidth = config.glyphWidth;
        this.glyphHeight = config.glyphHeight;
        this.text = config.text;
        this.textLen = this.text.length;
        this.width = config.width || this.textLen * this.glyphWidth;
        this.height = this.glyphHeight;
        this.callBack = config.callBack;
        this.wasAlreadyInThis = false;

        this.init();
    }

    init() {
        this.createTexts();
        this.createRect();
    }

    createTexts() {
        var fontLoader = new FontLoader();

        this.menuText = fontLoader.displayTextFromAtlas({ scene: this.scene, fontName: "SuperTuxBigColorFul", scale: 0.5, x: this.x, y: this.y, text: this.text });
        this.menuHoverText = fontLoader.displayTextFromAtlas({ scene: this.scene, fontName: "SuperTuxBigColorFulWhite", scale: 0.5, x: this.x, y: this.y, text: this.text });
    }

    createRect() {
        this.rect = new ClickableHoverableRecangle({
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height,
            clickCallBack: this.callBack,
            scene: this.scene,
            item: this
        });
    }

    hover() {
        this.menuText.hide();
        this.menuHoverText.show();
        this.wasAlreadyInThis = true;
        this.scene.setCursorLink(true);
    }

    unHover() {
        this.menuText.show();
        this.menuHoverText.hide();
        this.wasAlreadyInThis = false;
        this.scene.setCursorLink(false);
    }
}