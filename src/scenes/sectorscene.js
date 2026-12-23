import { CollisionSystem } from '../collision/collision_system.js';
import { LavaFishJumping } from '../creatures/fish.js';
import { FlyingSnowBall } from '../creatures/flying_snowball.js';
import { Jumpy } from '../creatures/jumpy.js';
import { MrIceBlock } from '../creatures/mr_iceblock.js';
import { LeanTux, Tux } from '../creatures/player.js';
import { SnowBall } from '../creatures/snowball.js';
import { HellSpiky, Spiky } from '../creatures/spiky.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH, game, GlobalGameConfig } from '../game.js';
import { AnimationCreator } from '../helpers/animationcreator.js';
import { AnimationLoader } from '../helpers/animationloader.js';
import { AtlasLoader } from '../helpers/atlasloader.js';
import { AudioLoader } from '../helpers/audioloader.js';
import { getMusicVolume, registerMusic } from '../helpers/audiosettings.js';
import { ImageLoader } from '../helpers/imageloader.js';
import { FallingPlatform } from '../object/blocks/fallingplatform.js';
import { InvisibleWallBlock } from '../object/blocks/invisiblewallblock.js';
import { Platform } from '../object/blocks/platform.js';
import { Coin } from '../object/coin.js';
import { KeyController } from '../object/controller.js';
import { StompEffect } from '../object/effects/tremble_effect.js';
import { GameSession } from '../object/game_session.js';
import { Lava } from '../object/lava.js';
import { Level } from '../object/level/level.js';
import { Sector } from '../object/level/sector.js';
import { SectorSwapper } from '../object/level/sector_swapper.js';
import { Tile } from '../object/level/tile.js';
import { SpriteKeyConstants } from '../object/level/tile_creator.js';
import { TilemapParser } from '../object/level/tilemap_parser.js';
import { EggPowerUp } from '../object/powerup/egg.js';
import { PlusPowerUp } from '../object/powerup/plus.js';
import { Flower, FlowerType } from '../object/powerup/flower.js';
import { Spike } from '../object/spike.js';
import { CoinsDisplay } from '../object/ui/coinsdisplay.js';
import { Cursor } from '../object/ui/cursor.js';
import { CameraButtons } from '../object/ui/debug/camerabuttons.js';
import { FontLoader } from '../object/ui/fontloader.js';
import { HealthBar } from '../object/ui/healthbar.js';
import { LivesDisplay } from '../object/ui/livesdisplay.js';
import { BonusBlock } from '../object/blocks/bonusblock.js';
import { Brick } from '../object/blocks/brick.js';
import { BouncyCoin } from '../object/powerup/bouncy_coin.js';
import { PowerUpContent } from '../object/blocks/bonusblock.js';
import { Particle } from '../object/particles/sparkle.js';
import { Bullet, BonusType } from '../object/bullet.js';
import { SecretArea } from '../object/secret_area.js';
import { Util } from '../common/util.js';
import { TuxCamera } from '../object/ui/camera.js';
import { Alignment, BackGround } from '../object/background.js';
import { InvisibleBlock } from '../object/blocks/invisibleblock.js';

export var currentSceneKey = "";

export class SectorScene extends Phaser.Scene {
    constructor(config) {
        super({ key: config.key });
        this.key = config.key;
        this.authors = config.authors || ["Hackerslang"];
        this.isFirstPlay = true;
    }

    static currentSectorScene = null;
    static getCurrentSectorScene() {
        return SectorSwapper.getCurrentSectorScene();
    }

    generateKeyController() {
        this.keyController = new KeyController(this);
    }
    
    activateAndPausePrevious(sectorScene) {
        this.pausePrevious(sectorScene);
        this.activate();
    }
      
    activateAndDestroyPrevious(sectorScene) {
        this.destroyPrevious(sectorScene);
        this.activate();
    }

    activate() {
        this.sector.makeCurrent();
    }
    
    startDestroying() {
        this.createDarkeningOverlayAndRestartScene();
    }

    createDarkeningOverlayAndRestartScene(startAlpha, endAlpha) {
        startAlpha = startAlpha === undefined ? 0 : startAlpha;
        endAlpha = endAlpha === undefined ? 1 : endAlpha;

        var startColor = startAlpha === 0 ? 0x000000 : 0xffffff;

        try {
            if (this.deathOverlay === undefined) {
                const width = (this.sys && this.sys.game && this.sys.game.config && this.sys.game.config.width) ? this.sys.game.config.width : (this.cameras && this.cameras.main ? this.cameras.main.width : 800);
                const height = (this.sys && this.sys.game && this.sys.game.config && this.sys.game.config.height) ? this.sys.game.config.height : (this.cameras && this.cameras.main ? this.cameras.main.height : 600);

                this.deathOverlay = this.add.rectangle(0, 0, width, height, 0x000000)
                    .setOrigin(0, 0)
                    .setScrollFactor(0)
                    .setDepth(10000)
                    .setAlpha(startAlpha);
            }

            var self = this;
            this.fadeTweenComplete = true;
            this.tweens.add({
                targets: self.deathOverlay,
                alpha: endAlpha,
                duration: 1000,
                ease: 'Linear',
                onComplete: () => {
                    self.fadeTweenComplete = true;
                    if (endAlpha === 1) {
                        SectorSwapper.restartScene(self);
                    }
                }
            });
        } catch (e) {
            console.warn('Failed to start death fade tween', e);
        }
    }

    pausePrevious(sectorScene) {
        sectorScene.pause();
    }

    destroyPrevious(sectorScene) {
        sectorScene.stop();
    }

    addHealthBar() {
        this.healthBar = new HealthBar({
            key: 'healthbar',
            scene: this,
            x: 90,
            y: 20,
            initHealth: GameSession.session.sectorKey == this.sector.sectorData.key ? GameSession.session.health : null
        });
    }

    addCoinsDisplay() {
        this.coinsDisplay = new CoinsDisplay({
            scene: this,
            level: this.currentLevel
        });

        this.coinsDisplay.create();
    }

    addLivesDisplay() {
        this.livesDisplay = new LivesDisplay({
            scene: this,
            level: this.currentLevel
        });

        this.livesDisplay.create();
    }

    addTimerDisplay() {
        this.timerElapsed = 0;
        this.timerSeconds = 0;
        this.timerClock = this.add.sprite(CANVAS_WIDTH - 20, 36, 'clock')
            .setOrigin(1, 0.5).setDisplaySize(32, 32).setScrollFactor(0).setDepth(9999);

        this.timerText = this.add.text(CANVAS_WIDTH - 60, 36, '0', {
            fontFamily: 'SuperTux-Medium',
            fontSize: '20px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4,
            resolution: 2,
            padding: { x: 4, y: 4 },
            shadow: {
                offsetX: 2,
                offsetY: 2,
                color: '#000000',
                blur: 0,
                fill: true
            }
        }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(9999);
    }

    setCollectedCoins(coins) {
        this.coinsDisplay.setCollectedCoins(coins);
    }

    setHealthBar(newHealth) {
        this.healthBar.setHealth(newHealth);
    }

    getKeyController() {
        return this.keyController;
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

    loadFonts() {
        var fontLoader = new FontLoader();

        fontLoader.loadFont(this, "SuperTuxSmallFont");
        fontLoader.loadFont(this, "SuperTuxBigColorFul");
    }

    init(data) {
        // store reference in the slot so SectorSwapper can find this scene instance
        if (data && data.slot) {
            data.slot.loadedScene = this;
        }

        // If launched with preloadOnly flag, remember it so we can sleep after create
        this._preloadOnly = data && data.preloadOnly;
    }

    createTitle() {
        this.titleText = this.add.text(CANVAS_WIDTH / 2, (CANVAS_HEIGHT / 2) + 50, this.levelTitle, {
            fontFamily: 'SuperTux-Medium',
            fontSize: '24px',
            color: '#007fb4'
        }).setOrigin(0.5, 0.5).setDepth(10005);
    }

    createAuthors() {
        var authors = this.authors.join(", ");
        var contributedBy = "Created by " + authors;

        this.authorsText =this.add.text(CANVAS_WIDTH / 2, (CANVAS_HEIGHT / 2) + 50 + 35, contributedBy , {
            fontFamily: 'SuperTux-Medium',
            fontSize: '24px',
            color: '#ffffff'
        }).setScale(0.7).setOrigin(0.5, 0.5).setDepth(100005);
    }

    addLeanPlayer() {
        this.leanPlayer = new LeanTux({ x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 + 200, key: "tux", scene: this }).setDepth(100003);
    }

    createLevelScreen() {
        this.progressBar = this.add.rexLineProgress(CANVAS_WIDTH / 2, CANVAS_HEIGHT - 50, CANVAS_WIDTH * 0.8, 20, 0x366237).setDepth(100003);
        this.progressBar.setScrollFactor(0);
        this.progressBar.setValue(0.05);

        // progress update
        this.load.on('progress', (value) => {
            if (this.progressBar) {
                this.progressBar.setValue(value);
            }
        });

        var self = this;

        // queue font
        this.levelTitle = "Antarctica, the beginning";
        this.load.font('SuperTux-Medium', '../../assets/fonts/SuperTux-Medium.ttf', 'truetype');
        this.load.once('complete', () => {
            self.createTitle();
            self.createAuthors();
        });

        // Background should be behind UI -> give it a low depth
        this.background = this.add.rectangle(0, 0, CANVAS_WIDTH * 2, CANVAS_HEIGHT * 2, 0x000000)
            .setOrigin(0, 0)
            .setDepth(0)          // low depth so UI is above it
            .setScrollFactor(0);

        const dismissLoadingScreen = () => {
            if (this.createHasEnded) {
                this.endLoadingScreen();
            }
        };
        const removeLoadingScreenHandlers = () => {
            this.input.keyboard.off('keydown-ENTER', dismissLoadingScreen);
            this.input.keyboard.off('keydown-SPACE', dismissLoadingScreen);
            this.events.off('shutdown', removeLoadingScreenHandlers);
        };
        this.removeLoadingScreenHandlers = removeLoadingScreenHandlers;
        this.input.keyboard.on('keydown-ENTER', dismissLoadingScreen);
        this.input.keyboard.on('keydown-SPACE', dismissLoadingScreen);
        this.events.once('shutdown', removeLoadingScreenHandlers);

        this.load.start();
    }

    endLoadingScreen() {
        if (this.levelIntroHasEnded) return;

        this.levelIntroHasEnded = true;
        this.removeLoadingScreenHandlers();
        this.clearLevelScreen();
        this.presentByOverlay();
        this.physics.resume();
        this.readyToPlay = true;
        this.addAndPlayMusic();
    }

    addAndPlayMusic() {
        const music = this.sector.sectorData.music;
        const group = this.audioLoader.audioData.sounds[music.file];

        if (!group || !group.sounds || group.sounds.length === 0) {
            throw new Error(`No music configured for audio group: ${music.file}`);
        }

        const soundKey = group.sounds[0].name;
        const musicSound = this.sound.add(soundKey, { loop: music.loop, volume: getMusicVolume() });
        registerMusic(musicSound);
        this.musicSound = musicSound;
        musicSound.play();

        const pauseMusic = () => musicSound.pause();
        const resumeMusic = () => musicSound.resume();

        this.events.on('pause', pauseMusic);
        this.events.on('resume', resumeMusic);
        this.events.once('shutdown', () => {
            this.events.off('pause', pauseMusic);
            this.events.off('resume', resumeMusic);
            musicSound.destroy();
        });
    }

    startLevelIntro() {
        if (!this.isFirstPlay) {
            this.presentByOverlay();
            this.levelIntroHasEnded = true;
            this.readyToPlay = true;
        }
    }

    clearLevelScreen() {
        if (this.titleText) {
            this.titleText.destroy();
            this.titleText = null;
        }

        if (this.authorsText) {
            this.authorsText.destroy();
            this.authorsText = null;
        }

        if (this.progressBar) {
            this.progressBar.destroy();
            this.progressBar = null;
        }

        if (this.leanPlayer) {
            this.leanPlayer.destroy();
            this.leanPlayer = null;
        }

        if (this.background) {
            this.background.destroy();
            this.background = null;
        }
    }

    createTitle() {
        // create text and push it above overlays; lock to camera with setScrollFactor(0)
        this.titleText = this.add.text(CANVAS_WIDTH / 2, (CANVAS_HEIGHT / 2) + 50, this.levelTitle, {
            fontFamily: 'SuperTux-Medium',
            fontSize: '24px',
            color: '#007fb4'
        }).setOrigin(0.5, 0.5)
            .setDepth(20000)
            .setScrollFactor(0);
    }

    createAuthors() {
        var authors = this.authors ? this.authors.join(", ") : "";
        var contributedBy = "Created by " + authors;

        this.authorsText = this.add.text(CANVAS_WIDTH / 2, (CANVAS_HEIGHT / 2) + 85, contributedBy, {
            fontFamily: 'SuperTux-Medium',
            fontSize: '24px',
            color: '#ffffff'
        }).setScale(0.7).setOrigin(0.5, 0.5)
            .setDepth(20000)
            .setScrollFactor(0);
    }

    loadTexturesLeanTux() {
        if (!this.textures.exists('tux')) {
            this.atlasLoader.loadAtlasFromData('tux');
        }
    }

    loadAnimationsLeanTux() {
        var keys = [/*"tux-lean-startlvlscreen"*/];
        for (const key of keys) {
            this.animationLoader.loadAnimationsFromData(key, this);
        }
    }
    
    preload() {
        this.leanTuxLoaded = false;
        this.levelIntroHasEnded = false;
        this.readyToPlay = false;

        this.createHasEnded = false;

        this.imageLoader = new ImageLoader({ scene: this });
        this.atlasLoader = new AtlasLoader({scene:  this });
        this.animationLoader = new AnimationLoader({ scene: this });
        this.audioLoader = new AudioLoader({ scene: this });

        this.loadTexturesLeanTux();

        if (this.isFirstPlay) {
            this.createLevelScreen();

            this.physics.pause();
        }

        this.DEFAULT_FRAMERATE = 10;
        this.REPEAT_INFINITELY = -1;

        this.canSaveOrLoad = false;

        this.readyToPlay = false;

        this.canSaveOrLoad = false;
        this.sector = Sector.getCurrentSector();

        this.initProgressBar();

        if (this.sector != null) {
            this.creatures = this.sector.sectorData.creatures;
            this.objects = this.sector.sectorData.objects; // Not CollisionObjects!! Sprites, p.e. rocks, stones, frozen fish, skeletons, etc.
            this.sectorCoinsCollected = 0;

            this.collisionObjects = [];

            this.hasPaused = false;
            this.player = {};

            this.loadFonts();
            this.loadImages();
            this.loadSounds();
            this.loadMusic();

            this.setProgressBarValue(20);

            this.fillTilesForeground();
            this.preloadTilesets();
            this.preloadTileAttributes();
            this.loadCoinTiles();
            this.loadBackgroundImages(this.sector.getBackgrounds());
            this.generateKeyController();

            this.collisionSystem = new CollisionSystem({ sectorScene: this });
        }
        
        this.setProgressBarValue(0.35);
    }

    initProgressBar() {
        if (this.isFirstPlay) {
            this.progressBar.setValue(0, 10, 100);
        }
    }

    setProgressBarValue(value) {
        if (this.isFirstPlay) {
            this.progressBar.setValue(value);
        }
    }

    preloadTilesets() {
        const sectorTilesets = this.sector.getTilesets() || [];
        const tilemapTilesets = this.sector.getTileMaps().flatMap(tileMap => tileMap.tilesets || []);
        const queuedNames = new Set();

        for (const ts of [...sectorTilesets, ...tilemapTilesets]) {
            if (queuedNames.has(ts.name) || this.textures.exists(ts.name)) {
                continue;
            }
            queuedNames.add(ts.name);

            // loadImages() may already have queued this texture before it enters the cache.
            const alreadyQueued = [this.load.list, this.load.inflight, this.load.queue].some(files =>
                Array.isArray(files?.entries) && files.entries.some(file => file.key === ts.name)
            );
            if (!alreadyQueued) {
                this.load.image(ts.name, ts.value);
            }
        }
    }

    getCollisionTilesets() {
        const sectorTilesets = this.sector.getTilesets() || [];
        const entries = sectorTilesets.map(tileset => ({ tileset, sectorLevel: true }));
        for (const tileMap of this.sector.getTileMaps()) {
            for (const tileset of tileMap.tilesets || []) {
                entries.push({ tileset, sectorLevel: false });
            }
        }
        return entries;
    }

    getTileAttributesUrl(tileset, sectorLevel) {
        if (tileset.jsonUrl !== undefined) {
            return tileset.jsonUrl;
        }
        return sectorLevel && tileset.value ? tileset.value.replace(/\.[^/.]+$/, '.json') : null;
    }

    preloadTileAttributes() {
        const queuedUrls = new Set();
        for (const { tileset, sectorLevel } of this.getCollisionTilesets()) {
            const url = this.getTileAttributesUrl(tileset, sectorLevel);
            if (!url || queuedUrls.has(url) || this.cache.json.exists('tile-attributes:' + url)) {
                continue;
            }
            queuedUrls.add(url);
            this.load.json('tile-attributes:' + url, url);
        }
        const hasIndustrialTiles = this.sector.getTileMaps().some(tileMap =>
            tileMap.data.some(row => row.some(tile => typeof tile === 'string' && /^ind-\d+$/.test(tile)))
        );
        if (hasIndustrialTiles && !this.cache.json.exists('tile-attributes:industrial')) {
            this.load.json('tile-attributes:industrial', './assets/tilemaps/industrial.json');
        }
    }

    applyTileAttributes() {
        this.sector.industrialTileMetadata = this.cache.json.get('tile-attributes:industrial');
        for (const { tileset, sectorLevel } of this.getCollisionTilesets()) {
            const url = this.getTileAttributesUrl(tileset, sectorLevel);
            const metadata = url && this.cache.json.get('tile-attributes:' + url);
            if (metadata) {
                tileset.attributes = metadata.attributes;
                tileset.datas = metadata.datas;
            } else if (url) {
                console.warn('Tile collision metadata not loaded:', url);
            }
        }
    }

    create() {
        this.canSaveOrLoad = false;

        if (this.isFirstPlay) {
            this.loadAnimationsLeanTux();
            this.addLeanPlayer();
        }

        this.createDarkOverlay();
        if (this.sector != null) {
            this.applyTileAttributes();
            this.staticObjects = [];
            this.textsToUpdate = [];

            this.creatureObjects = [];

            if (this.creatures == null) {
                this.creatures = [];
            }

            if (this.collisionObjects === undefined) {
                this.collisionObjects = [];
            }

            if (this.climbableTiles === undefined) {
                this.climbableTiles = [];
            }

            this.createGradientBackground();
            this.createBackgrounds();
            this.makeAnimations();

            this.parseAntarcticWater();

            // In create(), after the image is loaded:
            this.textures.get('lava').setFilter(Phaser.Textures.FilterMode.NEAREST);
            if (this.textures.exists('lava-extruded')) {
                this.textures.get('lava-extruded').setFilter(Phaser.Textures.FilterMode.NEAREST);
            }

            this.addSounds();
            this.addMusic();
            this.createMap();

            this.setProgressBarValue(0.45);

            // Create collision groups (Phaser)
            this.addPlayer();
            this.createSecretAreas();

            this.createCoinGroup();

            for (var tileMap of this.sector.getTileMaps()) {
                this.tilemapParser = new TilemapParser({ sectorScene: this, sector: this.sector, sectorData: tileMap.data });
                this.tilemapParser.parse();
            }

            this.setProgressBarValue(0.65);

            this.createEnemySpritesGroup();

            this.parseInvisibleWallBlocks();
            this.createFallingPlatforms();
            
            this.createLevelObjects();

            this.setProgressBarValue(0.75);

            this.addHealthBar();
            this.addLivesDisplay();
            this.addCoinsDisplay();
            this.addTimerDisplay();
            this.initCamera();

            this.setProgressBarValue(0.87);

            this.initCursor();

            this.createPowerupGroup();

            this.groundLayer = this.tileLayers[0];
            this.groundLayer.setDepth(3);

            this.physics.world.enable(this.player);

            this.createDynamicForeGrounds();
            this.parseLava();

            this.initEffects();

            this.cameraDebugButtons = null;

            if (this.isDebug()) {
                this.cameraDebugButtons = new CameraButtons({ scene: this });
            }

            this.tilesets = Tile.getTileDataAndAttributes(this);
        }

        this.setProgressBarValue(1);

        this.startLevelIntro();

        //this.cameras.main.setRoundPixels(true);

        this.createHasEnded = true;
        this.setProgressBarValue(1);
    }

    async createDarkOverlay() {
        if (this.deathOverlay !== undefined) {
            this.deathOverlay.destroy();
        }

        const width = (this.sys && this.sys.game && this.sys.game.config && this.sys.game.config.width) ? this.sys.game.config.width : (this.cameras && this.cameras.main ? this.cameras.main.width : 800);
        const height = (this.sys && this.sys.game && this.sys.game.config && this.sys.game.config.height) ? this.sys.game.config.height : (this.cameras && this.cameras.main ? this.cameras.main.height : 600);

        this.overlay = this.add.rectangle(0, 0, width, height, 0x000000)
            .setOrigin(0, 0)
            .setScrollFactor(0)
            .setDepth(10000)
            .setAlpha(1);
    }

    presentByOverlay() {
        var self = this;
        this.fadeTweenComplete = false;
        try {
            var alpha = 1;
            var self = this;
            this.tweens.add({
                targets: self.overlay,
                alpha: 0,
                duration: 1500,
                ease: 'Linear',
                onComplete: () => {
                    self.fadeTweenComplete = true;
                }
            });
        } catch (e) {
            console.warn('Failed to start life again fade tween', e);
        }
    }

    isDebug() {
        return GlobalGameConfig.physics.arcade.debug;
    }

    createMap() {
        this.tileLayers = [];
        const tileMaps = this.sector.getTileMaps();
        const sectorTilesets = this.sector.getTilesets() || [];
        var index = 0;

        for (const tileMap of tileMaps) {
            const tileDataElement = tileMap.data;

            // 1. Do NOT pass key: 'map' when passing raw 2D array data
            const map = this.make.tilemap({
                data: tileDataElement,
                tileWidth: 32,
                tileHeight: 32
            });

            const addedTilesets = [];
            let isGPU = false;

            if (tileMap.tilesets !== undefined) {
                if (tileMap.isGPU !== undefined) {
                    isGPU = tileMap.isGPU;
                }
                console.log("tilesets", tileMap.tilesets); 
                for (const tilesetObject of tileMap.tilesets) {
                    console.log(tilesetObject);
                    
                    const tileset = map.addTilesetImage(
                        tilesetObject.name,
                        tilesetObject.name,
                        32,
                        32,
                        tilesetObject.margin ?? 1,
                        tilesetObject.spacing ?? 2,
                        tilesetObject.firstgid
                    );

                    if (tileset) {
                        addedTilesets.push(tileset);
                    } else {
                        console.warn('Failed to add tileset:', tilesetObject.name);
                    }
                }
            } else {
                for (let i = 0; i < sectorTilesets.length; i++) {
                    const tilesetObject = sectorTilesets[i];
                    const isLava = tilesetObject.name === 'lava';
                    console.log(tilesetObject);
                    // Force NEAREST filtering directly on the texture
                    const tex = this.textures.get(tilesetObject.name);
                    if (tex) {
                        tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
                    }

                    const tileset = map.addTilesetImage(
                        tilesetObject.name,
                        tilesetObject.name,
                        32,
                        32,
                        tilesetObject.margin ?? 1,
                        tilesetObject.spacing ?? 2,
                        tilesetObject.firstgid
                    );

                    if (tileset) {
                        addedTilesets.push(tileset);
                    }
                }
            }

            let layer = map.createLayer(0, addedTilesets, 0, 0);
            if (layer && tileMap.depth != null) {
                layer.setDepth(tileMap.depth);
            }
            
            this.tileLayers.push(layer);

            if (layer && tileMap.stillLavaRectangle) {
                const rectangle = tileMap.stillLavaRectangle;
                for (let y = rectangle.startY; y < map.height; y++) {
                    for (let x = 0; x < map.width; x++) {
                        const tile = map.getTileAt(x, y, false, 0);
                        if (tile && tile.index === rectangle.tileIndex) {
                            tile.alpha = 0.96;
                        }
                    }
                }

                this.add.rectangle(
                    0,
                    rectangle.startY * map.tileHeight,
                    map.width * map.tileWidth,
                    (map.height - rectangle.startY) * map.tileHeight,
                    rectangle.color
                ).setOrigin(0, 0).setDepth(3);
            }
        }

        // 2. Ensure camera rounds pixels on every frame
        //this.cameras.main.setRoundPixels(true);
    }

    createSecretAreas() {
        this.sectorSecretsFound = 0;
        const tileMaps = this.sector.getTileMaps();
        this.secretAreas = (this.sector.sectorData.secretAreas || []).flatMap(config => {
            if (![config.x, config.y, config.width, config.height].every(Number.isFinite) ||
                config.width <= 0 || config.height <= 0) {
                console.warn('Invalid secret area:', config);
                return [];
            }

            const name = config['fade-tilemap'];
            const layers = name ? this.tileLayers.filter((layer, index) => layer && tileMaps[index].name === name) : [];
            if (name && layers.length === 0) {
                console.warn('Secret area tilemap not found:', name);
            }
            return [new SecretArea(this, config, layers)];
        });
    }

    addPlayer() {
        var playerPositionX = this.sector.sectorData.playerPosition.x * 32;
        var playerPositionY = this.sector.sectorData.playerPosition.y * 32;

        if (GameSession.session.sectorKey == this.sector.sectorData.key) {
            if (GameSession.session.playerPosition != null) {
                playerPositionX = GameSession.session.playerPosition.x;
                playerPositionY = GameSession.session.playerPosition.y;
            }
        }
        
        this.player = new Tux({
            key: "tux",
            scene: this,
            x: playerPositionX,
            y: playerPositionY,
            health: GameSession.session.sectorKey == this.sector.sectorData.key ? GameSession.session.health : 3,
            level: Level.getCurrentLevel()
        });

        if (GameSession.session.sectorKey == this.sector.sectorData.key) {
            if (GameSession.session.playerVelocity != null) {
                this.player.body.velocity.x = GameSession.session.playerVelocity.x;
                this.player.body.velocity.y = GameSession.session.playerVelocity.y;
            }
        }

        //this.player.body.setCollideWorldBounds(true);
        this.collisionObjects.push(this.player.getCollisionObject());
    }

    createEnemySpritesGroup() {
        this.enemyGroupCreated = false;
        this.parseEnemyLayer();
        this.enemyGroupCreated = true;
    }

    createHurtableTilesGroup() {
        this.hurtableTiles = [];
    }

    createPowerupGroup() {
        if (this.powerUps === undefined) {
            this.powerUps = [];
        }
    }

    createCoinGroup() {
        this.coinSprites = [];
    }

    parseCoinLayer() {
        var coinTiles = this.sector.getCoinTiles();
        var coinSprites = [];
        var self = this;

        coinTiles.forEach(function (preloadedCoin, idx) {
            let coin = new Coin({
                id: "coin-" + idx,
                key: 'coin',
                scene: self,
                x: preloadedCoin.x,
                y: preloadedCoin.y,
                player: self.player,
                level: self.level
            });

            coinSprites.push(coin);
            self.collisionObjects.push(coin.getCollisionObject());
        });
    }

    addCoinSprite(i, j, coinType) {
        if (coinType === undefined) {
            coinType = "coin";
        }

        let coin = new Coin({
            id: this.getCoinId(),
            key: 'coin',
            scene: this,
            x: i * 32,
            y: j * 32,
            player: this.player,
            level: this.level,
            coinType: coinType
        });

        coin.setDepth(100);
        this.coinSprites.push(coin);
        this.collisionObjects.push(coin.getCollisionObject());
    }

    addCollectedCoin(coinValue) {
        this.sectorCoinsCollected += coinValue;
        Level.getCurrentLevel().addCollectedCoin();
        this.updateTotalCoinsCollectedUI();
    }

    updateTotalCoinsCollectedUI() {
        this.setCollectedCoins(this.sectorCoinsCollected);
    }

    addSnowBallEnemyFromTile(i, j) {
        var snowBall = new SnowBall({
            id: this.getEnemyId(),
            scene: this,
            key: "snowball",
            direction: "left",
            x: i * 32,
            y: j * 32,
            realY: 20,
            player: this.player,
            sector: this.sector
        });

        this.addCreature(snowBall);
    }

    addSpikyFromTile(i, j, sleeping) {
        let spiky = new Spiky({
            id: this.getEnemyId(),
            scene: this,
            key: "spiky",
            x: i * 32,
            y: j * 32,
            sleeping: false,
            player: this.player,
            sector: this.sector
        });

        this.addCreature(spiky);
    }

    addFlyingSnowBallEnemyFromTile(i, j) {
        let flyingSnowBall = new FlyingSnowBall({
            id: this.getEnemyId(),
            scene: this,
            key: "flying-snowball",
            x: i * 32,
            y: j * 32,
            realY: j * 32,
            player: this.player,
            sector: this.sector
        });

        this.addCreature(flyingSnowBall);
    }

    getEnemyId() {
        if (this.enemyId === undefined) {
            this.enemyId = 0;
        } else {
            this.enemyId++;
        }

        return "enemy-" +this.enemyId;
    }

    getPowerUpId() {
        if (this.powerupCounter === undefined) {
            this.powerupCounter = 0;
        } else {
            this.powerupCounter++;
        }

        return "powerup-" + this.powerupCounter;
    }

    pushPreCreaturesList(enemy) {
        if (this.preCreatures === undefined) {
            this.preCreatures = [];
        }

        this.preCreatures.push(enemy);
    }

    getMovableObjectId() {
        if (this.movableObjectId === undefined) {
            this.movableObjectId = 0;
        } else {
            this.movableObjectId++;
        }

        return "movobj-" + this.movableObjectId;
    }

    getObjectId() {
        if (this.objectId === undefined) {
            this.objectId = 0;
        } else {
            this.objectId++;
        }

        return "obj-" + this.objectId;
    }

    getCoinId() {
        if (this.coinId === undefined) {
            this.coinId = 0;
        } else {
            this.coinId++;
        }

        return "coin-" + this.coinId;
    }

    createLevelObjects() {
        if (this.objects === undefined) {
            this.objects = [];
        }

        for (var i = 0; i < this.objects.length; i++) {
            var object = this.objects[i];
            if (object.name.startsWith("smallSnowRock")) {
                var n = parseInt(object.name.replace("smallSnowRock", ""));
                var frame = 0;

                switch (n) {
                    case 4:
                        frame = 7;
                        break;
                    default:
                        frame = 0;
                }

                this.addObject({
                    id: this.getObjectId(),
                    scene: this,
                    // the tile for this object lives in the 'snow-rocks' spritesheet
                    texture: 'snow-rocks',
                    frame: frame,
                    x: object.position.x * 32,
                    y: object.position.y * 32,
                    depth: object.depth || 2
                });
            }
        }
    }

    addObject(config) {
        // create a static sprite from a spritesheet or image texture
        let depth = config.depth !== undefined ? config.depth : 100;
        const tex = config.texture || config.key;
        const frame = config.frame;

        // create sprite at world coordinates (origin top-left)
        const sprite = this.add.sprite(config.x, config.y, tex, frame).setOrigin(0, 0).setDepth(depth);

        // enable arcade physics and make it static/immovable
        this.physics.world.enable(sprite);
        if (sprite.body) {
            sprite.body.allowGravity = false;
            if (typeof sprite.body.setImmovable === 'function') {
                sprite.body.setImmovable(true);
            } else {
                sprite.body.immovable = true;
            }
        }

        // keep track of static objects for collision checks and cleanup
        if (this.staticObjects === undefined) {
            this.staticObjects = [];
        }
        this.staticObjects.push(sprite);

        return sprite;
    }

    parseEnemyLayer() {
        //var enemies = this.sector.getEnemyObjects();
        var creatureObjects = [];
        var self = this;

        //enemies.forEach((enemy) => self.creatures.push(enemy));



        if (this.sector.sectorData.key == GameSession.session.sectorKey) {
            if (GameSession.session.enemiesPositions != null && GameSession.session.enemiesPositions.length > 0) {
                this.creatures = this.creatures.filter((creature) =>
                    GameSession.session.enemiesPositions.findIndex((ep) => ep.id == creature.id) > -1);
            }
        }

        if (this.preCreatures !== undefined) {
            for (var i = 0; i < this.preCreatures.length; i++) {
                var preCreature = this.preCreatures[i];

                this.addCreature(preCreature);
            }
        }

        for (var i = 0; i < this.creatures.length; i++) {
            var creature = this.creatures[i];
            var creatureObject = undefined;
            var enemyId = this.getEnemyId();

            switch (creature.name) {
                case "snowball":
                    creatureObject = new SnowBall({
                        id: enemyId,
                        scene: this,
                        key: "snowball",
                        x: creature.position.x * 32,
                        y: creature.position.y * 32,
                        realY: creature.position.realY,
                        player: this.player,
                        sector: this.sector,
                        powerUps: creature.powerUps
                    });

                    break;

                case "flying-snowball":
                    creatureObject = new FlyingSnowBall({
                        id: enemyId,
                        scene: this,
                        key: "flying-snowball",
                        x: creature.position.x * 32,
                        y: creature.position.y * 32,
                        realY: creature.position.realY,
                        player: this.player,
                        sector: this.sector,
                    });

                    break;

                case "iceblock":
                    creatureObject = new MrIceBlock({
                        id: enemyId,
                        scene: this,
                        key: "mriceblock",
                        x: creature.position.x * 32,
                        y: creature.position.y * 32,
                        realY: creature.position.realY,
                        player: this.player,
                        sector: this.sector,
                        powerUps: creature.powerUps
                    });

                    break;

                case "jumpy":
                    creatureObject = new Jumpy({
                        id: enemyId,
                        scene: this,
                        key: "jumpy",
                        x: creature.position.x * 32,
                        y: creature.position.y * 32,
                        realY: creature.position.realY,
                        player: this.player,
                        sector: this.sector,
                    });

                    break;

                case "plasma-gun":
                    creatureObject = new PlasmaGun({
                        id: enemyId,
                        scene: this,
                        key: "plasma-gun",
                        x: creature.position.x * 32,
                        y: creature.position.y * 32,
                        player: this.player,
                        sector: this.sector,
                    });

                    break;
                    
                case "lava-fish-jumping":
                    creatureObject = new LavaFishJumping({
                        id: enemyId,
                        scene: this,    
                        key: "lava-fish-jumping",
                        x: creature.position.x * 32,
                        y: creature.position.y * 32,
                        realY: creature.position.realY,
                        up: creature.up,
                        down: creature.down,
                        flip: creature.flip,
                        player: this.player,
                        sector: this.sector,
                    });

                    break;

                case "hellspiky":
                    creatureObject = new HellSpiky({
                        iid: enemyId,
                        scene: this,
                        key: "hellspiky",
                        x: creature.position.x * 32,
                        y: creature.position.y * 32,
                        angry: creature.angry,
                        player: this.player,
                        sector: this.sector,
                    });

                    break;

                case "spiky":
                    creatureObject = new Spiky({
                        id: enemyId,
                        scene: this,
                        key: "spiky",
                        x: creature.position.x * 32,
                        y: creature.position.y * 32,
                        sleeping: creature.sleeping,
                        player: this.player,
                        sector: this.sector,
                    });

                    break;
            }

            this.addCreature(creatureObject);
        }

        if (this.sector.sectorData.key == GameSession.session.sectorKey) {
            if (GameSession.session.enemiesPositions != null && GameSession.session.enemiesPositions.length > 0) {
                this.creatureObjects.forEach((creature) =>
                    creature.initWithGameSession(GameSession.session.enemiesPositions.find((ep) => ep.id == creature.id)));
            }
        }


    }

    addCreature(creatureObject) {
        if (creatureObject != null) {
            this.creatureObjects.push(creatureObject);
            this.collisionObjects.push(creatureObject.getCollisionObject());
        }
    }

    parseHurtableTiles() {
        var sectorHurtableTiles = this.sector.getHurtableTiles();

        this.hurtableTiles = [];

        for (var i = 0; i < sectorHurtableTiles.length; i++) {
            let hurtableTile = sectorHurtableTiles[i];
            var hurtableTileSprite = {};

            if (hurtableTile.type.startsWith("spk-")) {
                hurtableTileSprite = new Spike({ scene: this, x: hurtableTile.x, y: hurtableTile.y, type: hurtableTile.type, player: this.player });
            }

            this.addHurtableTileToList(hurtableTileSprite);
        }
    }

    createHurtableTile(i, j, type) {
        var hurtableTileSprite = {};

        if (type.startsWith("spk-")) {
            hurtableTileSprite = new Spike({ scene: this, x: i * 32, y: j * 32, type: type, player: this.player });
        }

        this.addHurtableTileToList(hurtableTileSprite);
    }

    addHurtableTileToList(tile) {
        if (this.hurtableTiles === undefined) {
            this.hurtableTiles = [];
        }

        this.hurtableTiles.push(tile);
    }

    parseCollisionTilesLayer() {
        var sectorCollisionTiles = this.sector.getCollisionTiles();
        var self = this;

        sectorCollisionTiles.forEach(function (collisionTile, idx) {
           var tile;

           if (collisionTile.type.startsWith("icebridge-")) {
               let tileIndex = 2;

               if (collisionTile.type == "icebridge-start") {
                   tileIndex = 0;
               } else if (collisionTile.type == "icebridge-mid") {
                   tileIndex = 1;
               }

               tile = self.add.sprite(collisionTile.x, collisionTile.y, "icebridge", tileIndex);
           } else if (collisionTile.type == "single-wood") {
               tile = self.add.sprite(collisionTile.x, collisionTile.y, "wood-single");
           } else if (collisionTile.type == "wood-start") {
               tile = self.add.sprite(collisionTile.x, collisionTile.y, "wood", 0);
           } else if (collisionTile.type == "wood-mid") {
               tile = self.add.sprite(collisionTile.x, collisionTile.y, "wood", 1);
           } else if (collisionTile.type == "wood-end") {
               tile = self.add.sprite(collisionTile.x, collisionTile.y, "wood", 4);
           } else if (collisionTile.type == "ind-ladder") {
               tile = self.add.sprite(collisionTile.x, collisionTile.y, "ind-ladder");
           } else if (collisionTile.type.startsWith(SpriteKeyConstants.INDUSTRIAL)) {
               tile = self.add.sprite(collisionTile.x, collisionTile.y, "industrial", collisionTile.type.replace(SpriteKeyConstants.INDUSTRIAL, ""));
           } else {
               return;
           }

           self.physics.world.enableBody(tile, 0);
           tile.body.setAllowGravity(false);
           tile.body.setImmovable(true);
           tile.setOrigin(0, 0);

           if (collisionTile.climbable !== undefined && collisionTile.climbable === true) {
               tile.body.setCollideWorldBounds(false);
               self.climbableTiles.push(tile);
           } else {
               self.collisionTiles.push(tile);
           }
        });
    }

    addSprite(i, j, type, index) {
        let sprite;

        if (index !== undefined) {
            sprite = this.add.sprite(i * 32, j * 32, type, index);
        } else {
            sprite = this.add.sprite(i * 32, j * 32, type);
        }

        sprite.setDepth(1000);

        return sprite;
    }

    //createCollisionTile(i, j, collisionTileType) {
    //    var sectorCollisionTiles = this.sector.getCollisionTiles();
    //    var self = this;
    //    var x = i * 32;
    //    var y = j * 32;
    //    var tile = {};

    //    if (collisionTileType.startsWith("icebridge-")) {
    //        let tileIndex = 2;

    //        if (collisionTileType == "icebridge-start") {
    //            tileIndex = 0;
    //        } else if (collisionTileType == "icebridge-mid") {
    //            tileIndex = 1;
    //        }

    //        tile = self.add.sprite(x, y, "icebridge", tileIndex);
    //    } else if (collisionTileType == "single-wood") {
    //        tile = self.add.sprite(x, y, "wood-single");
    //    } else if (collisionTileType == "wood-start") {
    //        tile = self.add.sprite(x, y, "wood", 0);
    //    } else if (collisionTileType == "wood-mid") {
    //        tile = self.add.sprite(x, y, "wood", 1);
    //    } else if (collisionTileType == "wood-end") {
    //        tile = self.add.sprite(x, y, "wood", 4);
    //    } else if (collisionTileType == "ind-ladder") {
    //        tile = self.add.sprite(x, y, "ind-ladder");
    //    } else if (collisionTileType.startsWith(SpriteKeyConstants.INDUSTRIAL)) {
    //        tile = self.add.sprite(x, y, "industrial", collisionTileType.replace(SpriteKeyConstants.INDUSTRIAL, ""));
    //    } else {
    //        return;
    //    }

    //    self.physics.world.enableBody(tile, 0);
    //    tile.body.setAllowGravity(false);
    //    tile.body.setImmovable(true);
    //    tile.setOrigin(0, 0);

    //    if (collisionTile.climbable !== undefined && collisionTile.climbable === true) {
    //        tile.body.setCollideWorldBounds(false);
    //        self.climbableTilesGroup.add(tile);
    //    } else {
    //        self.collisionTilesGroup.add(tile);
    //    }
    //}

    addCollisionTile(collisionTileSprite, originalKey) {
        // let sectorData = Sector.getCurrentSector().sectorData;
        // let climbable = originalKey && sectorData.climbableTiles && sectorData.climbableTiles.includes(originalKey);

        // this.physics.world.enableBody(collisionTileSprite, 0);
        // collisionTileSprite.body.setAllowGravity(false);
        // collisionTileSprite.body.setImmovable(true);
        // collisionTileSprite.setOrigin(0, 0);

        // collisionTileSprite.climbable = climbable;

        // if (collisionTileSprite.climbable !== undefined && collisionTileSprite.climbable === true) {
        //     collisionTileSprite.body.setCollideWorldBounds(false);
        //     this.climbableTilesGroup.add(collisionTileSprite);
        // } else {
        //     this.collisionTilesGroup.add(collisionTileSprite);
        // }
    }

    createMovablePlatform(i, j, movablePlatformType) {
        if (this.movablePlatformsSprites === undefined) {
            this.movablePlatformsSprites = [];
        }

        var platform = new Platform({
            id: this.getMovableObjectId(),
            scene: this,
            key: 'platforms',
            x: i * 32,
            y: j * 32,
            player: this.player,
            sector: this.sector,
            level: Level.getCurrentLevel(),
            type: movablePlatformType,
        });

        this.movablePlatformsSprites.push(platform);
        this.staticObjects.push(platform);
    }

    createBackgrounds() {
        const backgrounds = this.sector.getBackgrounds() || [];
        const alignments = {
            left: Alignment.LEFT_ALIGNMENT,
            right: Alignment.RIGHT_ALIGNMENT,
            top: Alignment.TOP_ALIGNMENT,
            bottom: Alignment.BOTTOM_ALIGNMENT
        };

        for (const background of backgrounds) {
            var backgroundObject = new BackGround({
                color: 0xffffff,
                alignment: alignments[background.alignment] ?? Alignment.NO_ALIGNMENT,
                scrollSpeed: background.scrollspeedx,
                speed: background.speed,
                imageTop: background.imagetop,
                image: background.image,
                imageBottom: background.imagebottom,
                depth: background.zpos ?? background['z-pos'],
                scene: this
            });

            this.addBackground(backgroundObject);
        }
    }

    createGradientBackground() {
        const gradient = this.sector.sectorData.gradient;
        if (!gradient) {
            return;
        }

        const key = 'gradient-' + Phaser.Utils.String.UUID();
        const texture = this.textures.createCanvas(key, 1, 256);
        const context = texture.getContext();
        const fill = context.createLinearGradient(0, 0, 0, 256);
        fill.addColorStop(0, '#' + Number(gradient.topcolor).toString(16).padStart(6, '0'));
        fill.addColorStop(1, '#' + Number(gradient.bottomcolor).toString(16).padStart(6, '0'));
        context.fillStyle = fill;
        context.fillRect(0, 0, 1, 256);
        texture.refresh();

        const background = this.add.image(0, 0, key)
            .setOrigin(0, 0)
            .setScrollFactor(0)
            .setDepth(Number.NEGATIVE_INFINITY);
        const resize = size => background.setDisplaySize(size.width, size.height);
        resize(this.scale.gameSize);
        this.scale.on('resize', resize);
        this.events.once('shutdown', () => {
            this.scale.off('resize', resize);
            background.destroy();
            this.textures.remove(key);
        });
    }

    createBackgroundObject(i, j, offsetX, offsetY, objectType) {
        let bg = this.add.sprite(i * 32 + offsetX, j * 32 + offsetY, objectType);
    }

    addBackground(backgroundObject) {
        if (this.backgrounds === undefined) {
            this.backgrounds = [];
        }

        this.backgrounds.push(backgroundObject);
    }


    addHome(i, j) {
        var foreground = this.add.sprite(i * 32 + 100, j * 32 - 65, 'igloo_fg');
        var background = this.add.sprite(i * 32 + 100, j * 32 - 65, 'igloo_bg');

        foreground.flipX = true;
        background.flipX = true;

        background.setDepth(100);
        foreground.setDepth(1000);
    }

    parseLava() {
        //var lavaTiles = this.sector.getLava();

        //if (this.lavaSprites == null) {
        //    this.lavaSprites = [];
        //}

        //for (var i = 0; i < lavaTiles.length; i++) {
        //    var preloadedLava = lavaTiles.lava[i];
        //    let lava = {};
            
        //    if (preloadedLava.type == 'plain') {
        //        lava = this.add.sprite(preloadedLava.x, preloadedLava.y, 'lava');
        //        lava.setOrigin(0, 0);
        //        lava.setDepth(120);
        //        lava.alpha = this.LAVA_ALPHA;
        //    } else /*if (preloadedAntarcticWater.type == 'top')*/ {
        //        lava = new Lava({
        //            id: i,
        //            key: 'lava-' + i,
        //            player: this.player,
        //            scene: this,
        //            x: preloadedLava.x,
        //            y: preloadedLava.y,
        //            level: Level.currentLevel,
        //            alpha: this.LAVA_ALPHA
        //        });

        //        this.lavaSprites.push(lava);
        //    }
        //}
    }

    initEffects() {
        var events = this.sector.getEvents();

        if (events !== undefined) {
            for (var i = 0; i < events.length; i++) {
                var event = events[i];

                if (event.type == "stomp") {
                    var trembleIntensity = 0;

                    switch (event.intensity) {
                        case "low":
                            trembleIntensity = 5;
                            break;
                        case "medium":
                            trembleIntensity = 15;
                            break;
                        case "high":
                            trembleIntensity = 25;
                            break;
                        default:
                            break;
                    }

                    var stompEffect = new StompEffect({
                        scene: this,
                        player: this.player,
                        intensity: trembleIntensity,
                        targets: event.targets,
                        waitBetween: event.waitBetween
                    });
                }
            }
        }
    }

    parseAntarcticWater() {
        // for (var i = 0; i < this.sector.additionalTiles.water.length; i++) {
        //    var preloadedAntarcticWater = this.additionalTiles.water[i];

        //    let water = {};

        //    if (preloadedAntarcticWater.type == 'plain') {
        //        water = this.add.sprite(preloadedAntarcticWater.x, preloadedAntarcticWater.y, 'antarctic-water');
        //        water.setOrigin(0, 0);
        //    } else /*if (preloadedAntarcticWater.type == 'top')*/ {
        //        water = new Water({
        //            id: i,
        //            key: 'water-' + i,
        //            scene: this.scene,
        //            x: preloadedAntarcticWater.x,
        //            y: preloadedAntarcticWater.y,
        //            player: this.player,
        //            level: this
        //        });
        //    }
        // }
    }

    parseInvisibleWallBlocks() {
        this.invisibleWalls = [];

        var sectorInvisibleWalls = this.sector.getInvisibleWalls();

        if (sectorInvisibleWalls != null) {
            for (var i = 0; i < sectorInvisibleWalls.length; i++) {
                var invisibleBlockPoint = sectorInvisibleWalls[i];
                var invisibleBlock = new InvisibleWallBlock({
                    scene: this,
                    player: this.player,
                    x: invisibleBlockPoint.x,
                    y: invisibleBlockPoint.y
                });

                this.invisibleWalls.push(invisibleBlock);
                this.staticObjects.push(invisibleBlock);
            }
        }
    }

    loadBackgroundImages(backgroundImages) {
        const queued = new Set();
        for (const background of backgroundImages || []) {
            for (const image of [background.image, background.imagetop, background.imagebottom]) {
                if (!image) {
                    continue;
                }
                const key = this.makeBackgroundImageKey(image);
                if (!queued.has(key) && !this.textures.exists(key)) {
                    this.preloadImage(key, image);
                    queued.add(key);
                }
            }
        }
    }

    makeBackgroundImageKey(image) {
        return Level.getCurrentLevel().levelData.key + '-' + Sector.getCurrentSector().sectorData.key + '-background-' + image;
    }

    loadCoinTiles() {
        this.preloadImage('coin-2', './assets/images/objects/coins.png');
    }

    preloadImage(name, value) {
        return this.load.image(name, value);
    }

    initCamera() {
        this.cameras.main.setBounds(0, 0, this.sector.sectorData.tilemaps[0].data[0].length * 32, (this.sector.sectorData.tilemaps[0].data.length - 3) * 32);
        this.cameras.main.startFollow(this.player, true);
        this.cameras.main.roundPixels = true;

        this.tuxCamera = new TuxCamera({ camera: this.cameras.main, player: this.player });
    }

    loadAtlas() {
        var keys = ["tux"];

        this.loadAtlassesForKeys(keys);
    }

    loadImages() {
        var keys =
            ["arrow", "invisible-wall", "UI", "debug-camera", "backgrounds", "coin", "hell-coin", "powerup",
                "sparkle", "smoke",

                "bullets", "blocks", "blocks2", "industrial", "snow", "lava", "home-exit", "acid-rain", "spike",

                "snow-rocks", "freeze", "melting",

                "snowball", "bouncing-snowball", "flying-snowball", "plasma-gun", "platforms",
                "mr-iceblock", "mr-bomb", "hell-crusher", "krosh", "fish", "ghoul", "jumpy", "spiky", "creature-thinking",

                "level-misc"];

        this.loadImagesForKeys(keys);
        //this.loadBulletTexturesFallback();
    }

    loadAtlassesForKeys(keys) {
        for (var key of keys) {
            this.atlasLoader.loadAtlasFromData(key);
        }
    }

    loadBulletTexturesFallback() {
        this.load.image("firebullet", "./assets/images/objects/bullets/fire_bullet.png");
        this.load.image("fire_bullet", "./assets/images/objects/bullets/fire_bullet.png");
        this.load.image("icebullet", "./assets/images/objects/bullets/ice_bullet.png");
        this.load.image("ice_bullet", "./assets/images/objects/bullets/ice_bullet.png");
    }

    loadNecessaryAtlas() {
        var keys = ["ice-spikes"];

        this.loadAtlasForKeys(keys);
    }

    loadSounds() {
        var keys = ["tux", "common", "enemy"];

        this.loadSoundsForKeys(keys);
    }

    loadMusic() {
        var music = Sector.getCurrentSector().sectorData.music;
        var keys = [music.file];

        this.loadSoundsForKeys(keys);
    }

    loadSoundsForKeys(keys) {
        var self = this;

        keys.forEach(key => self.audioLoader.loadAudioFromData(key));
    }

    addSounds() {
        var keys = ["tux", "common", "enemy"];

        this.addSoundsForKeys(keys);
    }

    addMusic() {
        var music = Sector.getCurrentSector().sectorData.music;
        var keys = [music.file];

        this.addSoundsForKeys(keys);
    }

    addSoundsForKeys(keys) {
        var self = this;

        keys.forEach(key => self.audioLoader.addSoundsFromData(key));
    }

    loadAtlasFromData(caption) {
        this.atlasLoader.loadAtlasFromData(caption);
    }

    loadImage(caption, path) {
        this.imageLoader.loadImage(caption, path, 'png', scene);
    }

    loadMultipleImages(caption, path, start, end) {
        this.imageLoader.loadMultipleImages(caption, path, 'png', start, end, scene);
    }

    loadSpriteSheet(caption, path, frameWidth, frameHeight, n) {
        this.imageLoader.loadSpriteSheet(caption, path, frameWidth, frameHeight, n, scene);
    }

    animationIsLoaded(key) {
        return this.anims.anims.entries != null && this.anims.anims.entries.length > 0 && this.anims.exists(key) != null;
    }

    loadAtlasForKeys(atlasKeys) {
        var self = this;

        atlasKeys.forEach(atlasKey => self.loadAtlasFromData(atlasKey));
    }

    loadImagesForKeys(imageKeys) {
        var imageLoader = new ImageLoader({ scene: this });
        var self = this;

        imageKeys.forEach(imageKey => imageLoader.loadImagesFromData(imageKey, self));
    }

    createAnimation(key, frames, frameRate, repeat) {
        if (frameRate == null) {
            frameRate = this.DEFAULT_FRAMERATE;
        }

        if (repeat == null) {
            repeat = this.REPEAT_INFINITELY;
        }

        AnimationCreator.getInstance({ scene: this }).createAnimation(key, frames, frameRate, repeat);
    }

    makeAnimations() {
        var animationKeys = [
            "mr-bomb", "sparkle", "smoke", "ghoul", "lava", "brick", "bullets",
            "bouncing-snowball", "flying-snowball", "snowball", "mr-iceblock", "spiky", "freeze","melting",
            "fish", "lava-fish", "antarctic-water", "star-moving", "plus-flickering", "fire-flower", "coin", "hell-coin"
        ];

        this.makeAnimationsForKeys(animationKeys);
    }

    isFreeOfTiles(rect, ignoreUnisolid, tiletype) {
        return this.collisionSystem.isFreeOfTiles(rect, ignoreUnisolid, tiletype);
    }

    isFreeOfSolidTiles(rect, ignoreUnisolid) {
        return this.isFreeOfTiles(rect, ignoreUnisolid, Tile.SOLID);
    }

    isFreeOfStatics(rect, ignoreObject, ignoreUnisolid, tiletype) {
        return this.collisionSystem.isFreeOfStatics(rect,
            ignoreObject ? ignoreObject.getCollisionObject() : null,
            ignoreUnisolid,
            tiletype);
    }

    isFreeOfMovingStatics(rect, ignoreObject, ignoreUnisolid) {
        return this.collisionSystem.isFreeOfMovingStatics(rect, ignoreObject, ignoreUnisolid);
    }

    static loadedAnimations = [];

    makeAnimationsForKeys(animationKeys) {
        var animationLoader = this.animationLoader;
        var self = this;

        animationKeys.forEach(animationKey => {
            if (SectorScene.loadedAnimations.indexOf(animationKey) === -1) {
                animationLoader.loadAnimationsFromData(animationKey, this);
                SectorScene.loadedAnimations.push(animationKey);
            }
        });

        this.createAnimation(
            {
                key: 'lava',
                framesConfig: {
                    caption: 'lava-',
                    start: 1,
                    end: 8
                },
                frameRate: 5,
                repeat: -1
            }
        );
    }

    createDynamicForeGrounds() {
        var sectorDynamicForegrounds = this.sector.getDynamicForegrounds();

        if (sectorDynamicForegrounds == null) { return; }

        var i = 0;
        var level = this;
        var self = this;
        var player = self.player;

        if (this.lavaSprites == null) {
            this.lavaSprites = [];
        }

        for (var i = 0; i < sectorDynamicForegrounds.length; i++) {
            var foreground = sectorDynamicForegrounds[i];
            var foregroundImage = {};

            if (foreground.startX == null) {
                foreground.startX = 0;
            }

            if (foreground.width == null) {
                foreground.width = self.sector.sectorData.tilemaps[0].data[0].length;
            }

            foreground.endX = foreground.startX + foreground.width;

            if (foreground.tile == "la") {
                for (var x = foreground.startX; x < foreground.endX; x++) {
                    for (var y = foreground.y; y < foreground.y + foreground.height; y++) {
                        if (self.sector.getTileDataValue(x, y) != -1) {
                            self.createDynamicForeGroundStillTile(level, x, y, 'lava', level.LAVA_ALPHA, 120, 33);
                        }
                    }
                }
            } else if (foreground.tile == "la2") {
                if (foreground.continuous) {
                    this.createContinuousLavaSurface(foreground);
                    continue;
                }
                for (var x = foreground.startX; x < foreground.endX; x += 4) {
                    for (var y = foreground.y; y < foreground.y + foreground.height; y++) {
                        if (self.sector.getTileDataValue(x, y) != -1) {
                            var lavaForeground = new Lava({
                                id: i,
                                key: 'lava-' + i,
                                player: this.player,
                                scene: this,
                                x: x * 32,
                                y: y * 32,
                                alpha: Level.currentLevel.LAVA_ALPHA
                            });

                            this.lavaSprites.push(lavaForeground);

                            i++;
                        }
                    }
                }
            }
        }
    }

    createContinuousLavaSurface(foreground) {
        if (!this.textures.exists('lava-1')) {
            console.warn('Cannot create lava surface: lava-1 texture is missing');
            return;
        }

        const frame = this.textures.get('lava-1').get();
        const startX = foreground.startX * 32;
        const endX = foreground.endX * 32;

        for (let x = startX; x < endX; x += frame.width) {
            const lava = new Lava({
                id: this.lavaSprites.length,
                key: 'lava-1',
                player: this.player,
                scene: this,
                x: x,
                y: foreground.y * 32,
                hitWidth: Math.min(frame.width, endX - x),
                alpha: Level.currentLevel.LAVA_ALPHA
            });

            if (x + frame.width > endX) {
                lava.setCrop(0, 0, endX - x, frame.height);
            }
            this.lavaSprites.push(lava);
        }
    }

    createDynamicForeGroundStillTile(level, x, y, key, alpha, depth, otherTileSize) {
        var tileSize = otherTileSize !== undefined ? otherTileSize : 32;
        var foregroundImage = this.add.sprite(x * 32, y * 32, key);

        if (key == "lava") {
            foregroundImage.setSize(33, 33);
        }

        foregroundImage.setOrigin(0, 0);
        foregroundImage.alpha = Level.currentLevel.LAVA_ALPHA;
        foregroundImage.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
        if (depth != null) {
            foregroundImage.setDepth(120);
        }
    }


    fillTilesForeground() {
        var i = 0;
        var level = this;
        var self = this;

        for (var i = 0; i < this.sector.getTileMaps().length; i++) {
            var sectorStaticForegrounds = this.sector.getFillTilesForegrounds(i);

            if (sectorStaticForegrounds == null) { return; }

            sectorStaticForegrounds.forEach(function (foreground, ids) {
                var foregroundImage = {};
                if (typeof foreground.tile == 'number') {
                    foreground.endX = foreground.startX + foreground.width;

                    for (var x = foreground.startX; x < foreground.endX; x++) {
                        for (var y = foreground.y; y < foreground.y + foreground.height; y++) {
                            if (self.sector.getTileDataValue(x, y, i) == 0) {
                                self.sector.setTileDataValue(x, y, foreground.tile, i);
                            } else if (self.sector.getTileDataValue(x, y, i) == -1) {
                                self.sector.setTileDataValue(x, y, 0, i);
                            }
                        }
                    }
                }
            });
        }
    }

    createFallingPlatforms() {
        this.fallingPlatformSprites = [];

        var fallingPlatforms = this.sector.getFallingPlatforms();

        if (fallingPlatforms == null) { return; }

        var level = this;
        var self = this;

        fallingPlatforms.forEach(function (platform, idx) {
            var platformImage = new FallingPlatform({
                id: idx + 10000,
                key: "falling-platform-" + idx,
                player: self.player,
                scene: self,
                texture: platform.texture,
                x: platform.x * 32,
                y: platform.y * 32,
                width: platform.width,
                height: platform.height
            });

            self.collisionObjects.push()
            self.fallingPlatformSprites.push(platformImage.getCollisionObject());
            self.staticObjects.push(platformImage);
        });
    }

    pauseWithBlurredImage(callBack) {
        this.time.delayedCall(0, () => {
            this.game.renderer.snapshot((image) => {
                const blurRadius = 8;
                const w = image.width;
                const h = image.height;

                // Step 1: Create a canvas with extended borders filled with edge pixels
                const canvas = document.createElement('canvas');
                canvas.width = w + blurRadius * 2;
                canvas.height = h + blurRadius * 2;
                const ctx = canvas.getContext('2d');

                // Fill top and bottom borders
                for (let y = 0; y < blurRadius; y++) {
                    ctx.drawImage(image, 0, 0, w, 1, blurRadius, y, w, 1); // top
                    ctx.drawImage(image, 0, h - 1, w, 1, blurRadius, h + blurRadius + y, w, 1); // bottom
                }
                // Fill left and right borders
                for (let x = 0; x < blurRadius; x++) {
                    ctx.drawImage(image, 0, 0, 1, h, x, blurRadius, 1, h); // left
                    ctx.drawImage(image, w - 1, 0, 1, h, w + blurRadius + x, blurRadius, 1, h); // right
                }
                // Fill corners
                ctx.drawImage(image, 0, 0, 1, 1, 0, 0, blurRadius, blurRadius); // top-left
                ctx.drawImage(image, w - 1, 0, 1, 1, w + blurRadius, 0, blurRadius, blurRadius); // top-right
                ctx.drawImage(image, 0, h - 1, 1, 1, 0, h + blurRadius, blurRadius, blurRadius); // bottom-left
                ctx.drawImage(image, w - 1, h - 1, 1, 1, w + blurRadius, h + blurRadius, blurRadius, blurRadius); // bottom-right

                // Draw the center image
                ctx.drawImage(image, blurRadius, blurRadius);

                // Step 2: Blur the entire extended canvas
                const blurredCanvas = document.createElement('canvas');
                blurredCanvas.width = canvas.width;
                blurredCanvas.height = canvas.height;
                const blurredCtx = blurredCanvas.getContext('2d');
                blurredCtx.filter = `blur(${blurRadius}px)`;
                blurredCtx.drawImage(canvas, 0, 0);

                // Step 3: Crop the blurred center to the original size
                const cropped = document.createElement('canvas');
                cropped.width = w;
                cropped.height = h;
                const croppedCtx = cropped.getContext('2d');
                croppedCtx.drawImage(
                    blurredCanvas,
                    blurRadius, blurRadius, w, h,
                    0, 0, w, h
                );

                const blurredBase64 = cropped.toDataURL('image/png');

                if (this.textures.exists('blurred-bg')) {
                    this.textures.remove('blurred-bg');
                }

                this.textures.once('addtexture', (key) => {
                    if (key === 'blurred-bg') {
                        this.pausedBlurredImage = this.add.image(
                            this.sys.game.config.width / 2,
                            this.sys.game.config.height / 2,
                            'blurred-bg'
                        ).setOrigin(0.5).setDepth(10001).setScrollFactor(0);

                        callBack.call(this);
                    }
                });
                this.textures.addBase64('blurred-bg', blurredBase64);
                this.backgroundReady = true;
            });
        });
    }

    resumeGame() {
        if (this.pausedBlurredImage != null) {
            this.pausedBlurredImage.destroy();
            this.pausedBlurredImage = null;
        }
    }

    updateReadyToPlay(time, delta) {

    }

    update(time, delta) {

        if (!this.levelIntroHasEnded) {
            if (this.leanPlayer) {
                this.leanPlayer.update(time, delta);
            } else {
            }
        }

        if(!this.readyToPlay) {
            this.updateReadyToPlay(time, delta);
            return;
        }
        
        if (this.destroyingScene) { return; }   
        if (this.sector == null) { return; }

        this.canSaveOrLoad = true;

        if (this.quickSaveGameText != null) { this.quickSaveGameText.update(time, delta); }

        this.getKeyController().update();
        this.handleOptionsKeys();

        if (this.interruptUpdate) { return; }

        this.timerElapsed += delta;
        const elapsedSeconds = Math.floor(this.timerElapsed / 1000);
        if (elapsedSeconds !== this.timerSeconds) {
            this.timerSeconds = elapsedSeconds;
            this.timerText.setText(String(elapsedSeconds));
        }

        this.player.update(time, delta);
        this.healthBar.update(time, delta);

        this.validateCurrentSectorEnds();
        this.cursor.update(time, delta);
        this.forceUpdateSprites(this.creatureObjects, time, delta);
        this.forceUpdateSprites(this.coinSprites, time, delta);
        this.forceUpdateSprites(this.lavaSprites, time, delta);
        this.forceUpdateSprites(this.particleSprites, time, delta);
        this.forceUpdateSprites(this.blockSprites, time, delta);
        this.forceUpdateSprites(this.fallingPlatformSprites, time, delta);
        this.forceUpdateSprites(this.hurtableTiles, time, delta);
        this.forceUpdateSprites(this.movablePlatformsSprites, time, delta);
        this.forceUpdateSprites(this.blocks, time, delta);
        this.forceUpdateSprites(this.powerUps, time, delta);
        this.forceUpdateSprites(this.bullets, time, delta);
        this.forceUpdateSprites(this.backgrounds, time, delta);

        this.collisionSystem.update(time, delta);
        for (const secretArea of this.secretAreas) {
            secretArea.update(this.player);
        }
        // tux.draw must appear after collisionSystem.update to ensure its onGround state is updated before drawing
        this.player.draw(time, delta);

        this.tuxCamera.update(delta);

        this.updateCameraButtonsIfNeeded(time, delta);
        this.updatePowerups(time, delta);
    }

    updateCameraButtonsIfNeeded(time, delta) {
        if (this.cameraDebugButtons !== null) {
            this.cameraDebugButtons.update(time, delta);
        }
    }

    handleOptionsKeys() {
        this.interruptUpdate = false;

        if (this.getKeyController().pressed('menu') && !this.player.killed) {
            this.launchMenu();
        }

        if (this.getKeyController().pressed('quicksave') && !this.player.killed) {
            this.quickSave();
        }

        if (this.getKeyController().pressed('quickload')) {
            this.interruptUpdate = this.quickLoad();
        }

        if (this.getKeyController().pressed('pause')) {
            this.pause();
        }
    }

    quickSave() {
        if (!this.canSaveOrLoad) { return; }

        var fontLoader = new FontLoader();
        var session = GameSession.createSaveSessionDuringScene(this);
        var saved = "Saved ...";

        GameSession.quickSaveGame(session);

        this.quickSaveGameText = fontLoader.displayTextFromAtlas({ scene: this, fontName: "SuperTuxBigColorFul", x: CANVAS_WIDTH - 30 - (saved.length * 18), y: 70, text: saved, fade: true, fadeFactor: 1 });
    }

    createSaveSession() {

    }

    quickLoad() {
        if (!this.canSaveOrLoad) { return false; }

        var session = GameSession.quickLoadGame();
        if (session === null) {
            var message = "No quick save";
            var fontLoader = new FontLoader();
            this.quickSaveGameText = fontLoader.displayTextFromAtlas({ scene: this, fontName: "SuperTuxBigColorFul", x: CANVAS_WIDTH - 30 - (message.length * 18), y: 70, text: message, fade: true, fadeFactor: 1 });
            return false;
        }

        this.scene.start("LoadGameScene", { loadSlot: "SuperTuxWeb-QuickSave", loadGameType: "loadgame" });
        return true;
    }

    restartCurrentSector() {
        var sceneKey = SectorSwapper.getCurrentSceneKey();

        this.scene.stop(sceneKey);
        this.scene.start("LoadGameScene", { loadGameType: "resetsector" });
    }
    
    pause() {
        this.pauseWithBlurredImage(this.pauseGame);
    }

    pauseGame() {
        var sceneKey = SectorSwapper.getCurrentSceneKey();

        game.scene.pause(sceneKey);
        game.scene.start("PauseScene");
    }

    launchMenu() {
        Sector.currentSectorScene = this;
        this.pauseWithBlurredImage(this.pauseAndLaunchMenu);
    }

    pauseAndLaunchMenu() {
        var sceneKey = SectorSwapper.getCurrentSceneKey();

        game.scene.pause(sceneKey);
        game.scene.start("GameMenuScene");
    }

    validateCurrentSectorEnds() {
        var tileX = Math.floor(this.player.x / 32);
        var tileY = Math.floor(this.player.y / 32);

        var remainderX = tileX % 32;
        var remainderY = tileY % 32;

        const remainderMarginX = 13;
        const remainderMarginY = 13;

        if (this.sector.sectorData.sectorExits != null && this.sector.sectorData.sectorExits.length > 0) {
            for (var i = 0; i < this.sector.sectorData.sectorExits.length; i++) {
                var sectorExit = this.sector.sectorData.sectorExits[i];
                var nextSector = sectorExit.sector.toLowerCase();

                if (sectorExit.x != null) {
                    //fixed end position
                    if (sectorExit.y != null) {

                    } else {
                        //endx or startx
                        if (sectorExit.x == "endx") {
                            if (tileX == this.sector.sectorData.data[0].length - 1 && 32 - remainderX > remainderMarginX) {
                                //load next sector endx
                                this.loadSector(sectorExit);
                            }
                        } else if (sectorExit.x == "startx") {
                            if (tileX == 0 && remainderX < 32 - remainderMarginX) {
                                //load next sector startx
                                this.loadSector(sectorExit);
                            }
                        }
                    }
                } else if (sectorExit.y != null) {
                    //endy or starty
                    if (sectorExit == "endy") {

                    } else if (sectorExit == "starty") {

                    }
                }
            }
        }
    }

    loadSector(sectorExit) {
        if (sectorExit.sector == "prev") {
            this.loadPreviousSector();
        } else if (sectorExit.sector == "next") {
            this.loadNextSector();
        } else {
            this.loadNewSector(sectorExit.sector);
        }
    }

    loadNewSector(key) {
        var sector = Level.getCurrentLevel().createSectorByKey(key);

        this.createNewSectorScene(sector);
    }

    loadPreviousSector() {
        var level = Level.getCurrentLevel();
        var sectorData = level.getPreviousSector(this.sector.sectorData.key);
        var sector = level.createSectorByData(sectorData);

        this.createNewSectorScene(sector);
    }

    async loadNextSector() {
        var level = Level.getCurrentLevel();
        var sectorData = await level.getNextSector(this.sector.sectorData.key);
        var sector = level.createSectorByData(sectorData);

        this.createNewSectorScene(sector);
    }

    createNewSectorScene(sector) {
        sector.makeCurrent();
        SectorSwapper.createNewSectorScene(this);
    }

    forceUpdateSprites(sprites, time, delta) {
        if (sprites != null) {
            for (var i = 0; i < sprites.length; i++) {
                var sprite = sprites[i];

                if (sprite != null) {
                    sprite.update(time, delta);
                }
            }
        }
    }

    updatePowerups(time, delta) {
        if (this.powerUps === undefined) {
            return;
        }
        this.powerUps.forEach(
            (powerup) => {
                powerup.update(time, delta);
            });
    }

    addEgg(x, y, direction, timer) {
        let egg = new EggPowerUp({
            scene: this,
            key: "egg",
            id: this.getObjectId(),
            x: x,
            y: y,
            player: this.player,
            sector: this.sector,
            direction: direction,
            incollectableForTimer: timer
        });

        this.addPowerUp(egg);
    }

    addFlower(x, y, type, bonusBlock) {
        let flower = new Flower({
            scene: this,
            key: "flower",
            id: this.getObjectId(),
            x: x,
            y: y,
            player: this.player,
            sector: this.sector,
            type: type,
            block: bonusBlock
        });

        this.addPowerUp(flower);
    }

    addPlus(x, y, direction, timer) {
        let plus = new PlusPowerUp({
            scene: this,
            key: "plus",
            id: this.getObjectId(),
            x: x,
            y: y,
            player: this.player,
            sector: this.sector,
            direction: direction,
            incollectableForTimer: timer
        });

        this.addPowerUp(plus);
    }

    addBullet(x, y, velocity, direction, bonus, player, isWaterLogged) {
        const bulletKey = bonus === BonusType.BONUS_ICE ? "icebullet" : "firebullet";

        let bullet = new Bullet({
            scene: this,
            key: bulletKey,
            id: this.getObjectId(),
            x: x,
            y: y,
            velocity: velocity,
            direction: direction,
            player: player,
            sector: this.sector,
            bonus: bonus,
            isWaterLogged: isWaterLogged
        });

        this.addBulletToGroup(bullet);
    }

    addSnowyTree(x, y, type) {
        let snowyTree = this.add.image(x * 32, y * 32, 'snowy-tree' + type);
        snowyTree.y -= snowyTree.height - 60;
        this.physics.world.enableBody(snowyTree, 0);
        snowyTree.body.setAllowGravity(false);
        snowyTree.body.setImmovable(true);
        snowyTree.setDepth(1);
        snowyTree.setOrigin(0, 0);
    }

    addBouncyCoin(x, y, emerge, type) {
        emerge = emerge === undefined ? true : emerge;

        let bouncyCoin = new BouncyCoin({
            scene: this,
            key: "bouncy-coin",
            id: this.getObjectId(),
            x: x,
            y: y,
            type: type,
            player: this.player,
            sector: this,
            emerge: emerge,
            id: this.getObjectId()
        });

        this.addPowerUp(bouncyCoin);
    }

    addBonusBlock(x, y, key) {
        var powerupType = "";
        key = key.replace("bb-", "");

        var powerupType = key.replace(/-or|-bl|-ppl|-rtr/g, "");
        
        switch (powerupType) {
            case "e":
                powerupType = PowerUpContent.EGG;
                break;
            case "c":
                powerupType = PowerUpContent.COIN;
                break;
            case "ff":
                powerupType = PowerUpContent.FIREGROW;
                break;
        }

        var color = "blue";
        var powerupLength = powerupType === undefined ? 0 : powerupType.length;
        var clr = key.substring(powerupLength).trim('-');

        if (clr !== "") {
            var color = "blue";

            switch (clr) {
                case "bl":
                    color = "blue";
                    break;
                case "ppl":
                    color = "purple";
                    break;
                case "rtr":
                    color = "retro";
                    break;
                default:
                    color = "blue";
                    break;
            }
        }

        let bonusBlock = new BonusBlock({
            scene: this,
            key: "bonus-block",
            x: x * 32,
            y: y * 32,
            player: this.player,
            contents: powerupType,
            color: color,
            id: this.getObjectId(),
            sector: this
        });

        this.addBlock(bonusBlock);
        this.collisionObjects.push(bonusBlock.getCollisionObject());
    }
    
    addBrick(x, y) {
        let brick = new Brick({
            scene: this,
            key: "brick",
            x: x * 32,
            y: y * 32,
            player: this.player,
            id: this.getObjectId(),
            brickSprite: "brick-ice"
        });

        this.addBlock(brick);
        this.collisionObjects.push(brick.getCollisionObject());
    }

    addInvisibleBlock(x, y) {
        let invisibleBlock = new InvisibleBlock({
            scene: this,
            key: "ivblock",
            x: x * 32,
            y: y * 32,
            player: this.player,
            id: this.getObjectId()
        });

        this.addBlock(invisibleBlock);
        this.collisionObjects.push(invisibleBlock.getCollisionObject());
    }

    addBlock(bounceableBlock) {
        if (this.blocks === undefined) {
            this.blocks = [];
        }

        this.blocks.push(bounceableBlock);
    }

    addParticle(x, y, texture, velocity, acceleration, animation) {
        let particle = new Particle({
            scene: this,
            key: "particle",
            x: x,
            y: y,
            velocity: velocity,
            texture: texture,
            animation: animation,
            id: this.getObjectId()
        });

        this.addParticleSprite(particle);
    }

    addParticleSprite(particle) {
        if (this.particleSprites === undefined) {
            this.particleSprites = [];
        }

        this.particleSprites.push(particle);
    }

    addPowerUp(powerup) {
        if (this.powerUps === undefined) {
            this.powerUps = [];
        }

        this.powerUps.push(powerup);

        if (powerup.getCollisionObject !== undefined) {
            this.collisionObjects.push(powerup.getCollisionObject());
        }
    }   

    addBulletToGroup(bullet) {
        if (this.bullets === undefined) {
            this.bullets = [];
        }

        this.bullets.push(bullet);

        if (bullet.getCollisionObject !== undefined) {
            this.collisionObjects.push(bullet.getCollisionObject());
        }
    }

    removeEnemy(enemy) {
        this.removeCollisionObject(enemy);

        if (enemy !== undefined || enemy.isScheduledForRemoval) {
            enemy.isScheduledForRemoval = true;

            this.creatureObjects = this.creatureObjects.filter(creature => creature.id != enemy.id);
        }
    }

    removeBullet(bullet) {
        this.removeCollisionObject(bullet);

        if (bullet !== undefined || bullet.isScheduledForRemoval) {
            bullet.isScheduledForRemoval = true;

            this.bullets = this.bullets.filter(b => b.id != bullet.id);
        }
    }

    removeBlock(block) {
        this.removeCollisionObject(block);

        if (block !== undefined || block.isScheduledForRemoval) {
            block.isScheduledForRemoval = true;

            this.blocks = this.blocks.filter(bl => bl.id != block.id);
        }
    }

    removeCoin(coin) {
        this.removeCollisionObject(coin);

        coin.isScheduledForRemoval = true;

        this.coinSprites = this.coinSprites.filter(c => c.id != coin.id);
    }

    removePowerUp(powerup) {
        this.removeCollisionObject(powerup);

        powerup.isScheduledForRemoval = true;

        this.powerUps = this.powerUps.filter(p => p.id != powerup.id);
    }

    removeBouncyCoin(bouncyCoin) {
        this.powerUps = this.powerUps.filter(powerUp => powerUp.id != bouncyCoin.id);
    }

    removeCollisionObject(object) {
        var collisionObject = this.collisionObjects.find(obj => obj.getId() == object.id);

        if (collisionObject !== undefined && !collisionObject.isScheduledForRemoval) {
            collisionObject.isScheduledForRemoval = true;

            this.collisionObjects = this.collisionObjects.filter(collisionObject => collisionObject.getId() != object.id);
        }
    }
}

export class SectorScene1 extends SectorScene {
    constructor(config) {
        super({ key: "SectorScene1" });
    }

    update(time, delta) {
        super.update(time, delta);
    }
}

export class SectorScene2 extends SectorScene {
    constructor(config) {
        super({ key: "SectorScene2" });
    }

    update(time, delta) {
        super.update(time, delta);
    }
}

export class SectorScene3 extends SectorScene {
    constructor(config) {
        super({ key: "SectorScene3" });
    }

    update(time, delta) {
        super.update(time, delta);
    }
}