/**
 * EditorScene - Main editor scene for SuperTux-JS
 * Ported from SuperTux C++ editor.cpp/editor.hpp
 * Provides level editing functionality with toolbox, layers, toolbar, and overlay widgets
 */

import { Level } from '../object/level/level.js';
import { SectorParser } from '../object/level/sector_parser.js';
import { EditorToolboxWidget } from './editor/toolbox_widget.js';
import { EditorGroupMenu } from './editor/group_menu.js';
import { EditorLayersWidget } from './editor/layers_widget.js';
import { EditorOverlayWidget } from './editor/overlay_widget.js';
import { EditorObjectWidget } from './editor/object_widget.js';
import { preloadCreatureSprites } from './editor/creature_previews.js';
import { EditorToolbarWidget } from './editor/toolbar_widget.js';
import { LayerSettingsMenu } from './editor/layer_settings_menu.js';
import { supertuxTextStyle } from './editor/editor_text.js';
import { prepareSectorWithCatalog, restoreCatalogTileIds } from '../object/level/tileset_catalog.js';
import { Cursor } from '../object/ui/cursor.js';
import { Timer } from '../object/timer.js';
import { BackGround } from '../object/background.js';
import { backgroundConfig, createGradientLayer } from '../object/visual_layers.js';
import { createWeatherLayer, preloadWeather, validateWeather, WEATHER_DEFAULTS } from '../object/weather_layers.js';

export class EditorScene extends Phaser.Scene {
  constructor(config) {
    super(config);
    
    // Constants
    this.CAMERA_MIN_ZOOM = 0.39;
    this.CAMERA_MAX_ZOOM = 3.0;
    this.CAMERA_ZOOM_SENSITIVITY = 0.05;
    this.CAMERA_ZOOM_FOCUS_PROGRESSION = 8.0;
    this.DEFAULT_SECTOR_NAME = "main";
    this.LEVEL_DEFAULT_LICENSE = "CC-BY-SA 4.0+";
    this.LAYER_GUI = 10000;
    this.SCREEN_WIDTH = 1280;
    this.SCREEN_HEIGHT = 800;
    this.LINE_THICKNESS = 1.0;

    // Core state
    this.level = null;
    this.world = null;
    this.sector = null;
    this.tileset = null;

    // Level state flags
    this.levelLoaded = false;
    this.levelTested = false;
    this.afterSetup = false;
    this.tempLevel = true;
    this.enabled = true;

    // File management
    this.levelFile = "";
    this.loadedFile = null;
    this.dirty = false;
    this.loadRevision = 0;
    this.editVersion = 0;
    this.autosaveLevelFile = "";
    this.timeSinceLastSave = 0.0;
    this.autosaveFrequency = 5 * 60; // 5 minutes in seconds

    // Input state
    this.ctrlPressed = false;
    this.shiftPressed = false;
    this.rightShiftPressed = false;
    this.altPressed = false;
    this.keyZoomed = false;
    this.penDown = false;
    this.activeTool = 'TILE';
    this.mousePos = { x: 0, y: 0 };

    // Editor UI widgets
    this.toolboxWidget = null;
    this.layersWidget = null;
    this.overlayWidget = null;
    this.toolbarWidget = null;
    this.widgets = [];
    this.controls = [];

    // Object selection and editing
    this.selectedObject = null;
    this.selectedObjectControls = [];
    this.layersWidgetNeedsRefresh = false;
    this.undoStack = [];
    this.redoStack = [];

    // Camera and display state
    this.newScale = 0.0;
    this.scrollSpeed = 32.0;
    this.showDraggables = true;
    this.gridSize = 32;
    this.showDraggablesHint = new Timer(1.0);

    // Request flags (for state changes)
    this.quitRequest = false;
    this.newLevelRequest = false;
    this.reloadRequest = false;
    this.reactivateRequest = false;
    this.deactivateRequest = false;
    this.saveRequest = false;
    this.saveRequestFilename = "";
    this.saveRequestSwitch = false;
    this.testRequest = false;
    this.testPos = null;
    this.particleEditorRequest = false;
    this.particleEditorFilename = null;

    // Callbacks
    this.postSave = null;
    this.onExitCallback = null;
    this.saveTempLevel = false;

    // Background surface
    this.backgroundSurface = null;

    // Test level tracking
    this.lastTestPos = null;
    this.testIcon = null;

    // Testing disabled flag (when editing from worldmap)
    this.testingDisabled = false;

    // Static state
    EditorScene.resavingInProgress = false;
    EditorScene.currentEditor = this;
  }

  preload() {
    preloadWeather(this);
    preloadCreatureSprites(this);
    this.load.text('editor:object-info', './assets/images/editor/objects.stoi');
    this.load.text('editor:tile-info', './assets/images/tiles.json');
    for (const name of [
      'undo', 'redo', 'grid_button', 'play_button', 'save', 'toggle_tile_object_mode',
      'arrow', 'rubber', 'path_node', 'select-mode0', 'select-mode1', 'select-mode2', 'select-mode3',
      'tilemap', 'tilemap_nonsolid', 'selection', 'add', 'spawnpoint', 'background',
      'gradient', 'clock', 'snow', 'rain', 'thunderstorm', 'clouds', 'ghostparticles',
      'particle', 'particle_file', 'textscroller', 'sound'
    ]) {
      this.load.image(`editor:${name}`, `./assets/images/editor/${name}.png`);
    }
    this.load.image('editor:snow-hills', './assets/images/backgrounds/antarctic/snow_hills.png');
    this.load.image('editor:snow-panorama', './assets/images/backgrounds/antarctic/snow_panorama.png');
  }

  create() {
    // Initialize editor widgets
    this.toolboxWidget = new EditorToolboxWidget(this);
    this.layersWidget = new EditorLayersWidget(this);
    this.overlayWidget = new EditorOverlayWidget(this);
    this.objectWidget = new EditorObjectWidget(this);
    this.toolbarWidget = new EditorToolbarWidget(this);
    this.groupMenu = new EditorGroupMenu(this);
    this.layerSettings = new LayerSettingsMenu(this);

    this.widgets = [
      this.toolboxWidget,
      this.layersWidget,
      this.overlayWidget,
      this.toolbarWidget,
      this.groupMenu,
      this.layerSettings
    ];

    // Setup camera
    this.setupCamera();

    // Setup input handling
    this.setupInputHandling();

    const camera = this.cameras.main;
    camera.setBackgroundColor('#000000');
    this.backdrop = this.add.graphics();
    this.panorama = this.add.tileSprite(0, 0, 1, 720, 'editor:snow-panorama').setOrigin(0);
    this.hills = this.add.tileSprite(0, 0, 1, 720, 'editor:snow-hills').setOrigin(0);
    this.tileWorld = this.add.container(0, 0);
    this.workspace = this.add.graphics();
    this.tilePreview = this.add.graphics();
    this.tilePreviewSprites = this.add.container(0, 0).setAlpha(0.5).setVisible(false);
    this.tilePreviewCache = null;
    this.previewPointer = null;
    this.spawnMarker = this.add.image(0, 0, 'editor:spawnpoint').setOrigin(0);
    this.hudCamera = this.cameras.add(0, 0, camera.width, camera.height);
    this.hudCamera.ignore([this.backdrop, this.panorama, this.hills, this.tileWorld,
      this.workspace, this.tilePreview, this.tilePreviewSprites, this.spawnMarker]);
    this.objectWidget.setup();
    this.layersWidget.setup();
    this.toolbarWidget.setup();
    this.toolboxWidget.setup();
    this.groupMenu.setup();
    this.cursor = new Cursor({ scene: this, autoHide: false });
    this.cursorIcon = this.add.image(0, 0, 'editor:select-mode0')
      .setOrigin(0).setDepth(this.LAYER_GUI + 100).setVisible(false);
    camera.ignore(this.cursorIcon);
    this.events.once('shutdown', () => {
      this.layerSettings.close();
      this.destroyVisualLayers();
      this.cursor.destroy();
    });

    if (!this.levelLoaded) {
      this.levelFromNothing();
    } else {
      this.refreshWorkspace();
      this.objectWidget.refresh();
      this.layersWidget.refresh();
      this.toolboxWidget.refresh();
    }
    this.afterSetup = true;
  }

  refreshWorkspace() {
    if (!this.workspace || !this.sector) return;

    const width = this.sector.sectorWidth;
    const height = this.sector.sectorHeight;
    const showDefaultBackground = this.sector === this.defaultSector &&
      !this.sector.getBackgrounds().length && !this.sector.getGradients().length;
    this.backdrop.clear();
    if (showDefaultBackground) {
      this.backdrop.fillGradientStyle(0x80b3ff, 0x80b3ff, 0xffffff, 0xffffff);
    } else {
      this.backdrop.fillStyle(0x263e53, 1);
    }
    this.backdrop.fillRect(0, 0, width, height);
    for (const background of [this.panorama, this.hills]) {
      background.setVisible(showDefaultBackground);
      background.setPosition(0, height - 720);
      background.setSize(width, 720);
    }
    const graphics = this.workspace;
    graphics.clear();
    if (this.gridSize) {
      graphics.lineStyle(1, 0x243b52, 0.35);
      for (let x = 0; x <= width; x += this.gridSize) {
        graphics.lineBetween(x, 0, x, height);
      }
      for (let y = 0; y <= height; y += this.gridSize) {
        graphics.lineBetween(0, y, width, y);
      }
    }

    const spawn = this.sector.getData().playerPosition;
    this.spawnMarker.setVisible(!!spawn);
    if (spawn) this.spawnMarker.setPosition(spawn.x * 32, spawn.y * 32);
  }

  renderTilemaps() {
    if (!this.tileWorld || !this.sector || !this.toolboxWidget) return;
    this.destroyVisualLayers();
    this.tileWorld.removeAll(true);
    this.renderedLayers = new Map();
    const tilemaps = this.sector.getTileMaps().slice().sort((a, b) =>
      (a.depth ?? a['z-pos'] ?? a.zpos ?? 0) - (b.depth ?? b['z-pos'] ?? b.zpos ?? 0));
    for (const layer of tilemaps) {
      const tilesets = layer.tilesets ?? this.sector.getTilesets() ?? [];
      const lookup = new Map();
      for (const group of this.toolboxWidget.createGroups(tilesets).groups) {
        for (const tile of group.tiles) if (tile.id) lookup.set(tile.id, tile);
      }
      const rendered = { container: this.add.container(0, 0), lookup, sprites: new Map() };
      rendered.container.setDepth(layer.depth ?? layer['z-pos'] ?? layer.zpos ?? 0);
      const tint = layer.tint;
      const tintAlpha = Array.isArray(tint) && Number.isFinite(tint[3]) ? tint[3] : 1;
      rendered.container.setAlpha((layer.alpha ?? 1) * tintAlpha);
      this.renderedLayers.set(layer, rendered);
      this.tileWorld.add(rendered.container);
      for (let y = 0; y < layer.data.length; y++) {
        for (let x = 0; x < layer.data[y].length; x++) {
          if (layer.data[y][x] !== 0) this.renderTileCell(layer, rendered, x, y);
        }
      }
    }
    this.renderVisualLayers();
  }

  destroyVisualLayers() {
    for (const layer of this.visualLayers ?? []) layer.destroy();
    this.visualLayers = [];
  }

  refreshVisualLayers() {
    this.refreshWorkspace();
    this.renderTilemaps();
  }

  renderVisualLayers() {
    const sector = this.sector;
    for (const layer of sector.getData().weatherLayers ?? []) {
      this.visualLayers.push(createWeatherLayer(this, layer, this.tileWorld));
    }
    for (const gradient of sector.getGradients()) {
      this.visualLayers.push(createGradientLayer(this, sector, gradient, this.tileWorld));
    }
    this.visualImageLoads ??= new Map();
    for (const background of sector.getBackgrounds()) {
      const config = backgroundConfig(background);
      const paths = [config.image, config.imageTop, config.imageBottom].filter(Boolean);
      const imageKey = path => `editor:background:${path}`;
      let ready = true;
      for (const path of paths) {
        const key = imageKey(path);
        if (this.textures.exists(key)) continue;
        ready = false;
        if (!this.visualImageLoads.has(key)) {
          this.visualImageLoads.set(key, 'loading');
          const image = new Image();
          image.onload = () => {
            if (!this.textures.exists(key)) this.textures.addImage(key, image);
            this.visualImageLoads.set(key, 'loaded');
            if (this.sector === sector && this.tileWorld?.scene) this.refreshVisualLayers();
          };
          image.onerror = () => {
            this.visualImageLoads.set(key, 'failed');
            console.error(`Unable to load background image: ${path}`);
            window.alert(`Unable to load background image: ${path}`);
          };
          image.src = path;
        }
      }
      if (ready && config.image) {
        this.visualLayers.push(new BackGround({
          ...config, scene: this, sector, container: this.tileWorld, imageKey
        }));
      }
    }
    if (this.visualLayers.length) this.tileWorld.sort('depth');
  }

  renderTileCell(layer, rendered, x, y) {
    const key = `${x},${y}`;
    rendered.sprites.get(key)?.destroy();
    rendered.sprites.delete(key);
    const value = layer.data[y][x];
    const tile = rendered.lookup.get(value);
    const px = (layer.x ?? 0) + x * 32;
    const py = (layer.y ?? 0) + y * 32;
    let sprite;
    if (tile?.key && this.textures.exists(tile.key)) {
      this.toolboxWidget.prepareTileFrames([tile]);
      sprite = this.add.image(px, py, tile.key, tile.frame).setOrigin(0);
    }
    else if (value !== 0) {
      sprite = this.add.text(px, py, String(value).slice(0, 4), {
        ...supertuxTextStyle({
          fontSize: '11px',
          color: '#ffffff',
          backgroundColor: '#59436b'
        })
      });
    }
    if (sprite) {
      if (Array.isArray(layer.tint) && layer.tint.length >= 3 &&
          layer.tint.slice(0, 3).every(value => Number.isFinite(value) && value >= 0 && value <= 1)) {
        const [red, green, blue] = layer.tint.map(value => Math.round(value * 255));
        sprite.setTint((red << 16) | (green << 8) | blue);
      }
      rendered.container.add(sprite);
      rendered.sprites.set(key, sprite);
    }
  }

  renderTileChanges(layer, changes) {
    const rendered = this.renderedLayers?.get(layer);
    if (!rendered) {
      this.renderTilemaps();
      return;
    }
    for (const cell of changes) this.renderTileCell(layer, rendered, cell.x, cell.y);
  }

  updateTilePreview(pointer) {
    this.tilePreview.clear();
    this.tilePreviewSprites.setVisible(false);
    if (!this.enabled || pointer.x < 0 || pointer.y < 0 ||
        pointer.x >= this.cameras.main.width || pointer.y >= this.cameras.main.height ||
        this.groupMenu.isOpen || this.layerSettings?.isOpen || this.layersWidget.addMenuOpen ||
        this.activeTool === 'SELECT' || this.toolboxWidget.inputType !== 'TILE' ||
        this.toolboxWidget.contains(pointer) ||
        this.toolbarWidget.contains(pointer) || this.layersWidget.contains(pointer)) return;
    const cell = this.overlayWidget.getCell?.(pointer);
    const layer = this.layersWidget.getSelectedTilemap();
    if (!cell || !layer) return;
    const stroke = this.overlayWidget.stroke;
    const box = stroke && stroke.mode === 'BOX';
    const x = box ? Math.min(stroke.start.x, cell.x) : cell.x;
    const y = box ? Math.min(stroke.start.y, cell.y) : cell.y;
    const width = box ? Math.abs(stroke.start.x - cell.x) + 1 :
      (this.toolboxWidget.selectMode === 'ERASE' ? 1 : this.toolboxWidget.selectionWidth);
    const height = box ? Math.abs(stroke.start.y - cell.y) + 1 :
      (this.toolboxWidget.selectMode === 'ERASE' ? 1 : this.toolboxWidget.selectionHeight);
    const mode = stroke?.mode ?? this.toolboxWidget.selectMode;
    if (mode !== 'ERASE') {
      const tiles = stroke ? stroke.tiles : this.toolboxWidget.getTiles();
      const selectionWidth = stroke ? stroke.width : this.toolboxWidget.selectionWidth;
      const selectionHeight = stroke ? stroke.height : this.toolboxWidget.selectionHeight;
      const columns = Math.min(selectionWidth, layer.data[0].length - x, box ? width : selectionWidth);
      const rows = Math.min(selectionHeight, layer.data.length - y, box ? height : selectionHeight);
      const rendered = this.renderedLayers?.get(layer);
      const signature = JSON.stringify([tiles, selectionWidth, columns, rows]);
      if (!this.tilePreviewCache || this.tilePreviewCache.rendered !== rendered ||
          this.tilePreviewCache.layer !== layer || this.tilePreviewCache.signature !== signature) {
        this.tilePreviewSprites.removeAll(true);
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < columns; col++) {
            const value = tiles[row * selectionWidth + col];
            if (value === 0 || value === undefined) continue;
            const tile = rendered?.lookup.get(value);
            let sprite;
            if (tile?.key && this.textures.exists(tile.key)) {
              this.toolboxWidget.prepareTileFrames([tile]);
              sprite = this.add.image(col * 32, row * 32, tile.key, tile.frame).setOrigin(0);
            } else {
              sprite = this.add.text(col * 32, row * 32, String(value).slice(0, 4),
                supertuxTextStyle({ fontSize: '11px', color: '#ffffff', backgroundColor: '#59436b' }));
            }
            if (Array.isArray(layer.tint) && layer.tint.length >= 3 &&
                layer.tint.slice(0, 3).every(value => Number.isFinite(value) && value >= 0 && value <= 1)) {
              const [red, green, blue] = layer.tint.map(value => Math.round(value * 255));
              sprite.setTint((red << 16) | (green << 8) | blue);
            }
            this.tilePreviewSprites.add(sprite);
          }
        }
        this.tilePreviewCache = { rendered, layer, signature };
      }
      this.tilePreviewSprites.setPosition((layer.x ?? 0) + x * 32, (layer.y ?? 0) + y * 32)
        .setVisible(true);
    }
    this.tilePreview.lineStyle(2, 0xffffff, 0.9);
    this.tilePreview.strokeRect((layer.x ?? 0) + x * 32, (layer.y ?? 0) + y * 32, width * 32, height * 32);
  }

  clearTilePreview() {
    this.tilePreview.clear();
    this.tilePreviewSprites.setVisible(false);
  }

  /**
   * Setup camera for editor
   */
  setupCamera() {
    const camera = this.cameras.main;
    camera.setZoom(1.0);
    camera.centerOn(camera.width / 2, camera.height / 2);
  }

  /**
   * Setup input event handling
   */
  setupInputHandling() {
    this.input.mouse?.disableContextMenu();
    this.cameraKeys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,DOWN,W,A,S,D');
    // Keyboard input
    this.input.keyboard.on('keydown', (event) => {
      this.handleKeyDown(event);
    });

    this.input.keyboard.on('keyup', (event) => {
      this.handleKeyUp(event);
    });

    // Mouse events
    this.input.on('pointermove', (pointer) => {
      this.handlePointerMove(pointer);
    });

    this.input.on('pointerdown', (pointer) => {
      this.handlePointerMove(pointer);
      this.handlePointerDown(pointer);
      this.updateEditorCursor(pointer);
      if (this.enabled && (pointer.event?.button === 0 || pointer.event?.button === 1)) {
        this.cursor.setCursorDown();
      }
    });

    this.input.on('pointerup', (pointer) => {
      this.handlePointerUp(pointer);
      this.updateEditorCursor(pointer);
      if (!(pointer.event?.buttons & 5)) this.cursor.setCursorUp();
    });

    this.input.on('pointerupoutside', (pointer) => {
      this.handlePointerUp(pointer);
      if (!(pointer.event?.buttons & 5)) this.cursor.setCursorUp();
    });

    this.input.on('gameout', () => {
      this.cursorIcon.setVisible(false);
      this.cursor.setCursorLink(false);
      this.previewPointer = null;
      this.clearTilePreview();
    });

    this.input.on('gameover', () => {
      if (this.enabled) this.handlePointerMove(this.input.activePointer);
    });

    // Widget scrolling takes priority over camera scrolling.
    this.input.on('wheel', (pointer, over, deltaX, deltaY, deltaZ) => {
      if (this.layerSettings?.isOpen) return;
      if (this.groupMenu.isOpen) {
        this.groupMenu.onWheel(deltaY);
        return;
      }
      if (this.layersWidget.addMenuOpen) {
        this.layersWidget.onWheel(pointer, deltaY);
        this.layersWidget.onPointerMove(pointer);
        this.updateEditorCursor(pointer);
        return;
      }
      if (!this.layersWidget.onWheel(pointer, deltaY) &&
          !this.toolbarWidget.onWheel(pointer, deltaY) &&
          !this.toolboxWidget.onWheel(pointer, deltaY)) {
        this.handleMouseWheel(deltaX, deltaY, pointer.event?.deltaMode);
      }
      this.handlePointerMove(pointer);
    });
  }

  handlePointerMove(pointer) {
    this.mousePos = { x: pointer.x, y: pointer.y };
    this.previewPointer = pointer;
    if (this.layerSettings?.isOpen) {
      this.clearTilePreview();
      this.cursorIcon?.setVisible(false);
      this.cursor?.setCursorLink(false);
      return;
    }
    if (this.groupMenu.isOpen) {
      this.groupMenu.onPointerMove(pointer);
      this.clearTilePreview();
      this.updateEditorCursor(pointer);
      return;
    }
    if (this.layersWidget.addMenuOpen) {
      this.layersWidget.onPointerMove(pointer);
      this.clearTilePreview();
      this.updateEditorCursor(pointer);
      return;
    }
    this.layersWidget.onPointerMove(pointer);
    this.toolbarWidget.onPointerMove(pointer);
    this.toolboxWidget.onPointerMove(pointer);
    this.overlayWidget.onPointerMove?.(pointer);
    this.updateTilePreview(pointer);
    this.updateEditorCursor(pointer);
  }

  updateEditorCursor(pointer) {
    if (!this.cursor || !this.cursorIcon || !this.enabled) return;
    if (this.layerSettings?.isOpen) {
      this.cursorIcon.setVisible(false);
      this.cursor.setCursorLink(false);
      return;
    }
    const camera = this.cameras.main;
    if (pointer.x < 0 || pointer.y < 0 || pointer.x >= camera.width || pointer.y >= camera.height) {
      this.cursorIcon.setVisible(false);
      this.cursor.setCursorLink(false);
      return;
    }
    if (this.groupMenu.isOpen) {
      this.cursorIcon.setVisible(false);
      this.cursor.setCursorLink(this.groupMenu.itemAt(pointer) >= 0);
      return;
    }
    if (this.layersWidget.addMenuOpen) {
      this.cursorIcon.setVisible(false);
      this.cursor.setCursorLink(this.layersWidget.addMenuHovered === 0);
      return;
    }
    this.cursorIcon.setPosition(pointer.x + 16, pointer.y - 32)
      .setVisible(this.activeTool === 'OBJECT_ERASE' ||
        (this.activeTool !== 'SELECT' && this.toolboxWidget.inputType === 'TILE'));

    const toolbarButton = this.toolbarWidget.buttons[this.toolbarWidget.hovered];
    const toolbarAction = !!toolbarButton && toolbarButton.isEnabled();
    const layerAction = this.layersWidget.hovered >= 0;
    const toolbox = this.toolboxWidget;
    const x = pointer.x - Math.max(0, toolbox.width - toolbox.panelWidth);
    const groupAction = toolbox.contains(pointer) && pointer.y < toolbox.top + 64;
    const toolAction = toolbox.contains(pointer) && pointer.y >= toolbox.top + 64 &&
      pointer.y < toolbox.paletteTop && (x < 64 || x >= 96);
    const objectAction = this.activeTool === 'SELECT' && !toolbox.contains(pointer) &&
      !this.toolbarWidget.contains(pointer) && !this.layersWidget.contains(pointer) &&
      !!this.objectWidget.at(camera.getWorldPoint(pointer.x, pointer.y));
    this.cursor.setCursorLink(toolbarAction || layerAction || toolbox.hovered >= 0 ||
      groupAction || toolAction || objectAction);
  }

  /**
   * Handle keyboard input
   */
  handleKeyDown(event) {
    if (!this.enabled) return;
    if (this.layerSettings?.isOpen) {
      if (event.key === 'Escape' || event.keyCode === Phaser.Input.Keyboard.KeyCodes.ESC) {
        this.layerSettings.close();
      }
      event.preventDefault();
      return;
    }
    if (this.groupMenu?.isOpen) {
      this.groupMenu.onKeyDown(event);
      if (!this.groupMenu.isOpen && this.input.activePointer) {
        this.handlePointerMove(this.input.activePointer);
      }
      event.preventDefault();
      return;
    }
    if (this.layersWidget?.addMenuOpen) {
      if (event.key === 'Escape' || event.keyCode === Phaser.Input.Keyboard.KeyCodes.ESC) {
        this.layersWidget.closeAddMenu();
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        this.layersWidget.onWheel(this.input.activePointer, event.key === 'ArrowUp' ? -1 : 1);
      }
      event.preventDefault();
      return;
    }

    switch (event.keyCode) {
      case Phaser.Input.Keyboard.KeyCodes.CTRL:
        this.ctrlPressed = true;
        break;
      case Phaser.Input.Keyboard.KeyCodes.SHIFT:
        this.shiftPressed = true;
        if (event.code === 'ShiftRight') this.rightShiftPressed = true;
        break;
      case Phaser.Input.Keyboard.KeyCodes.ALT:
        this.altPressed = true;
        break;
      case Phaser.Input.Keyboard.KeyCodes.S:
        if (this.ctrlPressed) {
          this.saveLevel();
          event.preventDefault();
        }
        break;
      case Phaser.Input.Keyboard.KeyCodes.Z:
        if (this.ctrlPressed && !this.shiftPressed) {
          this.undo();
          event.preventDefault();
        } else if (this.ctrlPressed && this.shiftPressed) {
          this.redo();
          event.preventDefault();
        }
        break;
      case Phaser.Input.Keyboard.KeyCodes.T:
        if (this.ctrlPressed && this.shiftPressed) {
          this.testLevel(this.mousePos);
          event.preventDefault();
        }
        break;
      case Phaser.Input.Keyboard.KeyCodes.H:
        if (this.ctrlPressed) {
          this.toggleDraggables();
          event.preventDefault();
        }
        break;
      case Phaser.Input.Keyboard.KeyCodes.DELETE:
        this.deleteSelected();
        break;
      case Phaser.Input.Keyboard.KeyCodes.ESC:
        this.onEscapePress();
        event.preventDefault();
        break;
      case Phaser.Input.Keyboard.KeyCodes.PLUS:
      case Phaser.Input.Keyboard.KeyCodes.EQUALS:
        if (this.ctrlPressed) {
          this.zoomCamera(this.CAMERA_ZOOM_SENSITIVITY, true);
          this.keyZoomed = true;
          event.preventDefault();
        }
        break;
      case Phaser.Input.Keyboard.KeyCodes.MINUS:
        if (this.ctrlPressed) {
          this.zoomCamera(-this.CAMERA_ZOOM_SENSITIVITY, true);
          this.keyZoomed = true;
          event.preventDefault();
        }
        break;
      case Phaser.Input.Keyboard.KeyCodes.LEFT:
      case Phaser.Input.Keyboard.KeyCodes.RIGHT:
      case Phaser.Input.Keyboard.KeyCodes.UP:
      case Phaser.Input.Keyboard.KeyCodes.DOWN:
        event.preventDefault();
        break;
    }
  }

  handleKeyUp(event) {
    switch (event.keyCode) {
      case Phaser.Input.Keyboard.KeyCodes.CTRL:
        this.ctrlPressed = false;
        break;
      case Phaser.Input.Keyboard.KeyCodes.SHIFT:
        this.shiftPressed = event.shiftKey;
        if (event.code === 'ShiftRight') this.rightShiftPressed = false;
        break;
      case Phaser.Input.Keyboard.KeyCodes.ALT:
        this.altPressed = false;
        break;
    }
  }

  handlePointerDown(pointer) {
    if (!this.enabled) return;
    if (this.layerSettings?.isOpen) return;
    if (this.groupMenu.isOpen) {
      this.groupMenu.onPointerDown(pointer);
      return;
    }
    if (this.layersWidget.addMenuOpen) {
      this.layersWidget.onPointerDown(pointer);
      return;
    }
    if (this.toolboxWidget.onPointerDown(pointer)) return;
    if (this.toolbarWidget.onPointerDown(pointer)) return;
    if (this.layersWidget.onPointerDown(pointer)) return;
    this.penDown = true;

    // Handle clicks on selected object for manipulation
    if (this.selectedObject) {
      this.selectedObject.onPointerDown?.(pointer);
    }

    // Handle overlay widget interactions
    if (this.overlayWidget) {
      this.overlayWidget.onPointerDown?.(pointer);
    }
  }

  handlePointerUp(pointer) {
    if (this.layerSettings?.isOpen) return;
    if (this.groupMenu.isOpen) return;
    if (this.toolboxWidget.onPointerUp(pointer)) return;
    if (!this.penDown) return;
    this.penDown = false;

    if (this.selectedObject) {
      this.selectedObject.onPointerUp?.(pointer);
    }

    if (this.overlayWidget) {
      this.overlayWidget.onPointerUp?.(pointer);
    }
    this.updateTilePreview(pointer);
  }

  handleMouseWheel(deltaX, deltaY, deltaMode = 0) {
    if (!this.enabled || !this.levelLoaded) return;
    const units = deltaMode === 1 ? 3 : deltaMode === 2 ? 1 : 100;
    const x = (this.shiftPressed ? deltaY : deltaX) * 40 / units;
    const y = (this.shiftPressed ? -deltaX : deltaY) * 40 / units;
    if (x) this.scrollCamera('right', x / this.scrollSpeed);
    if (y) this.scrollCamera('down', y / this.scrollSpeed);
  }

  /**
   * Create a new level from nothing
   */
  levelFromNothing() {
    this.layerSettings?.close();
    this.groupMenu?.close();
    this.overlayWidget?.onPointerUp?.();
    this.loadRevision++;
    this.editVersion++;
    this.deselectObject();
    this.clearHistory();
    this.level = new Level({ scene: this });
    this.level.name = "";
    this.level.license = this.LEVEL_DEFAULT_LICENSE;
    this.level.tileset = "./assets/images/tiles.json";

    this.sector = SectorParser.fromNothing(this.level, this.DEFAULT_SECTOR_NAME);
    this.defaultSector = this.sector;
    this.level.activeSectors.push(this.sector);
    this.levelFile = "";
    this.loadedFile = null;
    this.dirty = false;
    this.world = null;
    this.levelLoaded = true;
    this.tempLevel = true;
    this.timeSinceLastSave = 0;
    this.refreshWorkspace();
    this.objectWidget?.refresh();
    this.layersWidget?.refresh();
    this.toolboxWidget?.refresh();
  }

  openLevelFile() {
    this.overlayWidget?.onPointerUp?.();
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.addEventListener('change', () => {
      const file = input.files[0];
      if (!file) return;
      if (this.dirty && !window.confirm('Discard unsaved editor changes and open another sector?')) return;
      this.loadLevel(file);
    }, { once: true });
    input.click();
  }

  async loadLevel(file) {
    this.overlayWidget?.onPointerUp?.();
    const revision = ++this.loadRevision;
    const editVersion = this.editVersion;
    try {
      const data = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
      const level = new Level({ scene: this });
      level.tileset = typeof data.tileset === 'string' ? data.tileset : null;
      const sectorData = restoreCatalogTileIds(data);
      const sector = SectorParser.fromData(sectorData, level);
      const checkTilesets = tilesets => {
        if (tilesets !== undefined && (!Array.isArray(tilesets) || tilesets.some(tileset =>
          !tileset || typeof tileset.value !== 'string' || !Number.isInteger(tileset.firstgid) ||
          tileset.firstgid < 1))) {
          throw new TypeError('Tilesets must have an image path and a positive firstgid');
        }
      };
      checkTilesets(data.tilesets);
      for (const layer of sector.getTileMaps()) {
        checkTilesets(layer.tilesets);
        if (layer.data.some(row => row.some(value =>
          typeof value !== 'string' && !Number.isSafeInteger(value)))) {
          throw new TypeError('Tile values must be integers or strings');
        }
        if ((layer.x !== undefined && !Number.isFinite(layer.x)) ||
            (layer.y !== undefined && !Number.isFinite(layer.y))) {
          throw new TypeError('Tilemap offsets must be numbers');
        }
      }
      if (data.playerPosition &&
          (!Number.isFinite(data.playerPosition.x) || !Number.isFinite(data.playerPosition.y))) {
        throw new TypeError('Player position must contain numeric x and y values');
      }
      if (revision !== this.loadRevision) return false;
      this.overlayWidget?.onPointerUp?.();
      if (editVersion !== this.editVersion &&
          !window.confirm('The sector changed while the file was loading. Discard those changes?')) return false;
      level.activeSectors.push(sector);
      this.groupMenu?.close();
      this.layerSettings?.close();
      this.deselectObject();
      this.clearHistory();
      this.level = level;
      this.sector = sector;
      this.defaultSector = null;
      this.loadedFile = file;
      this.levelFile = file.name;
      this.levelLoaded = true;
      this.tempLevel = false;
      this.dirty = false;
      this.timeSinceLastSave = 0;
      this.refreshWorkspace();
      this.objectWidget?.refresh();
      this.layersWidget?.refresh();
      if (this.tileWorld) this.tileWorld.removeAll(true);
      this.renderedLayers = new Map();
      this.toolboxWidget?.refresh();
      this.renderTilemaps();
      this.keepCameraInBounds();
      return true;
    } catch (error) {
      if (revision !== this.loadRevision) return false;
      console.error('Failed to open sector JSON:', error);
      window.alert(`Could not open sector JSON: ${error.message}`);
      return false;
    }
  }

  async saveLevel(filename = "") {
    if (!this.sector) return false;
    try {
      this.overlayWidget?.onPointerUp();
      const data = this.sector.getData();
      const sector = this.sector;
      const editVersion = this.editVersion;
      const tilesetPath = this.level?.tileset;
      const downloadName = filename || this.levelFile || `${data.key || 'sector'}.json`;
      let outputData = data;
      if (/(?:tiles\.strf|tiles\.json)$/.test(tilesetPath || '')) {
        const catalogText = this.cache.text.get('editor:tile-info');
        if (!catalogText) throw new Error('SuperTux tiles catalog is not loaded');
        const snapshot = JSON.parse(JSON.stringify(data));
        outputData = await prepareSectorWithCatalog(snapshot, JSON.parse(catalogText), path =>
          new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
            image.onerror = () => reject(new Error(`Unable to load tile image: ${path}`));
            image.src = path;
          }));
      }
      const output = {
        ...(outputData.data === undefined ? outputData : { ...outputData, data: outputData.tilemaps[0].data }),
        ...(tilesetPath ? { tileset: tilesetPath } : {})
      };
      const blob = new Blob([JSON.stringify(output, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = downloadName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.timeSinceLastSave = 0;
      if (this.sector === sector && this.editVersion === editVersion) this.dirty = false;
      return true;
    } catch (error) {
      console.error('Failed to save sector JSON:', error);
      window.alert(`Could not save sector JSON: ${error.message}`);
      return false;
    }
  }

  /**
   * Test the current level
   */
  testLevel(testPos = null) {
    console.warn('Testing levels from the editor is not available yet');
  }

  /**
   * Stop testing and return to editor
   */
  stopTesting() {
    this.levelTested = false;
    this.reactivate();
  }

  /**
   * Queue layers widget for refresh
   */
  queueLayersRefresh() {
    this.layersWidgetNeedsRefresh = true;
  }

  /**
   * Refresh UI if needed
   */
  refreshUI() {
    if (this.layersWidgetNeedsRefresh && this.layersWidget) {
      this.layersWidget.refresh?.();
      this.toolboxWidget.refresh();
      this.renderTilemaps();
      this.layersWidgetNeedsRefresh = false;
    }
  }

  /**
   * Select an object in the editor
   */
  selectObject(object) {
    this.selectedObject = object;
    if (object && object.onSelected) {
      object.onSelected();
    }
    this.selectedObjectControls = [];
    this.objectWidget?.updateSelection();
  }

  /**
   * Deselect current object
   */
  deselectObject() {
    if (this.selectedObject && this.selectedObject.onDeselected) {
      this.selectedObject.onDeselected();
    }
    this.selectedObject = null;
    this.selectedObjectControls = [];
    this.objectWidget?.updateSelection();
  }

  /**
   * Delete selected object
   */
  deleteSelected() {
    this.overlayWidget?.onPointerUp?.();
    if (this.selectedObject && this.sector) {
      const tilemaps = this.sector.getTileMaps();
      const index = tilemaps.indexOf(this.selectedObject);
      if (index !== -1) {
        if (tilemaps.length === 1) {
          console.warn('Cannot remove the last tilemap in a sector');
          return;
        }
        tilemaps.splice(index, 1);
        this.recordLayerChange(this.selectedObject, index, false);
        this.queueLayersRefresh();
      } else {
        const entry = this.objectWidget?.find(this.selectedObject);
        if (entry) this.deleteObjectEntry(entry);
        else console.warn('Cannot delete the selected object');
        return;
      }
      this.deselectObject();
    }
  }

  /**
   * Zoom camera
   */
  zoomCamera(zoomAmount, keyZoom = false) {
    const camera = this.cameras.main;
    let newZoom = camera.zoom + zoomAmount;

    // Clamp zoom
    newZoom = Math.max(this.CAMERA_MIN_ZOOM, Math.min(this.CAMERA_MAX_ZOOM, newZoom));

    if (newZoom === camera.zoom) return;

    const oldZoom = camera.zoom;
    camera.setZoom(newZoom);

    // Focus on mouse position when zooming in (if not key-zoomed and centered)
    if (newZoom > oldZoom && !keyZoom) {
      const mouseScreenX = this.SCREEN_WIDTH - 128;
      const mouseScreenY = this.SCREEN_HEIGHT - 32;
      const focusX = (this.mousePos.x - mouseScreenX / 2) / this.CAMERA_ZOOM_FOCUS_PROGRESSION;
      const focusY = (this.mousePos.y - mouseScreenY / 2) / this.CAMERA_ZOOM_FOCUS_PROGRESSION;
      camera.scrollX += focusX;
      camera.scrollY += focusY;
    }

    this.keepCameraInBounds();
  }

  /**
   * Keep camera within level bounds
   */
  keepCameraInBounds() {
    if (!this.sector) return;

    const camera = this.cameras.main;
    const offset = 80;
    const clamp = (value, min, max) => Math.max(min, Math.min(Math.max(min, max), value));
    const xOffset = camera.width * (1 - 1 / camera.zoom) / 2;
    const yOffset = camera.height * (1 - 1 / camera.zoom) / 2;
    camera.scrollX = clamp(camera.scrollX + xOffset, -offset,
      this.sector.sectorWidth + offset + 128 - camera.width / camera.zoom) - xOffset;
    camera.scrollY = clamp(camera.scrollY + yOffset, -offset,
      this.sector.sectorHeight + offset - camera.height / camera.zoom) - yOffset;
  }

  /**
   * Pan camera with arrow keys or WASD
   */
  scrollCamera(direction, amount = 1) {
    const camera = this.cameras.main;
    if (!this.levelLoaded || !this.sector) return;
    const panAmount = this.scrollSpeed * amount / camera.zoom;

    switch (direction) {
      case 'up':
        camera.scrollY -= panAmount;
        break;
      case 'down':
        camera.scrollY += panAmount;
        break;
      case 'left':
        camera.scrollX -= panAmount;
        break;
      case 'right':
        camera.scrollX += panAmount;
        break;
    }

    this.keepCameraInBounds();
  }

  /**
   * Toggle visibility of draggable objects
   */
  toggleDraggables() {
    this.showDraggables = !this.showDraggables;
    this.showDraggablesHint.start();
    if (this.overlayWidget) {
      this.overlayWidget.setShowDraggables?.(this.showDraggables);
    }
  }

  cycleGrid() {
    const sizes = [32, 16, 8, 4, 0];
    this.gridSize = sizes[(sizes.indexOf(this.gridSize) + 1) % sizes.length];
    this.refreshWorkspace();
  }

  toggleTileObjectMode() {
    this.overlayWidget.onPointerUp();
    this.penDown = false;
    const type = this.toolboxWidget.inputType === 'TILE' ? 'OBJECT' : 'TILE';
    this.toolboxWidget.setInputType(type);
    this.onPaletteModeChange(type);
  }

  onPaletteModeChange(type) {
    if (type === 'OBJECT') this.setSelectTool();
    else if (type === 'TILE') this.setTileTool(this.toolboxWidget.selectMode);
    else throw new RangeError(`Unknown palette mode: ${type}`);
    this.penDown = false;
    if (this.input?.activePointer) this.updateEditorCursor(this.input.activePointer);
  }

  setTileTool(mode) {
    if (!['DRAW', 'ERASE', 'BOX', 'FILL', 'REPLACE'].includes(mode)) {
      throw new RangeError(`Unknown tile tool: ${mode}`);
    }
    this.overlayWidget.onPointerUp();
    if (this.objectWidget?.find(this.selectedObject)) this.deselectObject();
    this.activeTool = 'TILE';
    this.toolboxWidget.inputType = 'TILE';
    this.toolboxWidget.selectMode = mode;
    const icons = { DRAW: 'select-mode0', BOX: 'select-mode1', FILL: 'select-mode2',
      REPLACE: 'select-mode3', ERASE: 'rubber' };
    this.cursorIcon.setTexture(`editor:${icons[mode]}`);
    this.toolboxWidget.draw();
    this.toolbarWidget.draw();
  }

  setSelectTool() {
    this.overlayWidget.onPointerUp();
    this.penDown = false;
    this.activeTool = 'SELECT';
    this.clearTilePreview();
    this.toolboxWidget.draw();
    this.toolbarWidget.draw();
    if (this.input.activePointer) this.updateEditorCursor(this.input.activePointer);
  }

  setObjectTool() {
    this.overlayWidget.onPointerUp();
    this.penDown = false;
    this.activeTool = 'OBJECT';
    this.deselectObject();
    this.clearTilePreview();
    this.toolboxWidget.draw();
    this.toolbarWidget.draw();
    if (this.input.activePointer) this.updateEditorCursor(this.input.activePointer);
  }

  setObjectEraseTool() {
    this.overlayWidget.onPointerUp();
    this.penDown = false;
    this.activeTool = 'OBJECT_ERASE';
    this.deselectObject();
    this.clearTilePreview();
    this.cursorIcon.setTexture('editor:rubber');
    this.toolboxWidget.draw();
    this.toolbarWidget.draw();
    if (this.input.activePointer) this.updateEditorCursor(this.input.activePointer);
  }

  clearHistory() {
    this.undoStack = [];
    this.redoStack = [];
    this.toolbarWidget?.draw();
  }

  recordLayerChange(layer, index, added, collection = 'tilemaps') {
    this.undoStack.push({ sector: this.sector, layer, index, added, collection });
    this.redoStack = [];
    this.dirty = true;
    this.editVersion++;
    this.toolbarWidget?.draw();
  }

  materializeVisualLayer(layer, type) {
    const data = this.sector.getData();
    const key = type === 'gradient' ? 'gradients' : type === 'weather' ? 'weatherLayers' : 'backgrounds';
    const layers = data[key] ?? (data[key] = []);
    if (layers.includes(layer)) return layers;
    if (type === 'gradient' && data.gradient === layer) {
      delete data.gradient;
    } else if (type === 'background' && this.sector.legacyBackground === layer) {
      delete data.backgroundImage;
      delete data.background;
      this.sector.legacyBackground = null;
    } else {
      throw new TypeError('Cannot edit a layer outside the current sector');
    }
    layers.unshift(layer);
    return layers;
  }

  updateVisualLayerSettings(layer, type, changes) {
    const layers = type === 'gradient' ? this.sector.getGradients() :
      type === 'weather' ? this.sector.getData().weatherLayers ?? [] : this.sector.getBackgrounds();
    if (!layers.includes(layer)) throw new TypeError('Cannot edit a layer outside the current sector');
    if (type === 'weather') {
      const before = { ...layer };
      const after = { ...layer, ...changes };
      validateWeather({ ...WEATHER_DEFAULTS[layer.type], ...after });
      if (JSON.stringify(before) === JSON.stringify(after)) return;
      Object.assign(layer, after);
      this.undoStack.push({ type: 'visual-settings', sector: this.sector, layer, layerType: type, before, after });
      this.redoStack = [];
      this.dirty = true;
      this.editVersion++;
      this.layersWidget?.refresh();
      this.refreshVisualLayers();
      this.toolbarWidget?.draw();
      return;
    }
    if (!Number.isSafeInteger(changes['z-pos'])) throw new TypeError('Z-pos must be an integer.');
    if (!['normal', 'lightmap'].includes(changes.target) ||
        !['blend', 'add', 'mod', 'none'].includes(changes.blend)) {
      throw new TypeError('Draw target must be normal or lightmap; blend must be blend, add, mod or none.');
    }
    if (type === 'gradient') {
      if (!['vertical', 'horizontal', 'vertical_sector', 'horizontal_sector'].includes(changes.direction) ||
          ![changes.top_color, changes.bottom_color].every(color => Array.isArray(color) && color.length === 4 &&
            color.every(value => Number.isFinite(value) && value >= 0 && value <= 1))) {
        throw new TypeError('Choose a valid direction and enter four colour values between 0 and 1.');
      }
    } else if (!changes.image || !['none', 'left', 'right', 'top', 'bottom'].includes(changes.alignment) ||
        !Array.isArray(changes.color) || changes.color.length !== 4 ||
        !changes.color.every(value => Number.isFinite(value) && value >= 0 && value <= 1) ||
        !['speed-x', 'speed-y', 'scroll-speed-x', 'scroll-speed-y', 'scroll-offset-x', 'scroll-offset-y']
          .every(key => Number.isFinite(changes[key]))) {
      throw new TypeError('An image path, valid alignment, RGBA values between 0 and 1, and numeric speeds and offsets are required.');
    }
    const before = { ...layer };
    const after = { ...layer, ...changes };
    delete after.depth;
    delete after.zpos;
    if (type === 'background') {
      delete after.x;
      delete after.y;
    }
    if (JSON.stringify(before) === JSON.stringify(after)) return;
    this.materializeVisualLayer(layer, type);
    for (const key of Object.keys(layer)) delete layer[key];
    Object.assign(layer, after);
    this.undoStack.push({ type: 'visual-settings', sector: this.sector, layer, layerType: type, before, after });
    this.redoStack = [];
    this.dirty = true;
    this.editVersion++;
    this.layersWidget?.refresh();
    this.refreshVisualLayers();
    this.toolbarWidget?.draw();
  }

  applyVisualSettings(change, undo) {
    const layers = change.layerType === 'gradient' ? this.sector.getGradients() :
      change.layerType === 'weather' ? this.sector.getData().weatherLayers ?? [] : this.sector.getBackgrounds();
    if (change.sector !== this.sector || !layers.includes(change.layer) ||
        JSON.stringify(change.layer) !== JSON.stringify(undo ? change.after : change.before)) {
      console.error('Cannot apply visual layer settings because the sector has changed');
      return false;
    }
    for (const key of Object.keys(change.layer)) delete change.layer[key];
    Object.assign(change.layer, undo ? change.before : change.after);
    this.layersWidget?.refresh();
    this.refreshVisualLayers();
    return true;
  }

  removeVisualLayer(layer, type) {
    const layers = this.materializeVisualLayer(layer, type);
    const index = layers.indexOf(layer);
    layers.splice(index, 1);
    this.recordLayerChange(layer, index, false, type === 'gradient' ? 'gradients' : type === 'weather' ? 'weatherLayers' : 'backgrounds');
    this.layersWidget?.refresh();
    this.refreshVisualLayers();
  }

  layerSettingsSnapshot(layer) {
    return ['name', 'solid', 'depth', 'z-pos', 'zpos', 'data', 'width', 'height',
      'alpha', 'speed-x', 'speed-y', 'tint', 'draw-target', 'path-ref',
      'starting-node', 'running'].map(key =>
      [key, Object.prototype.hasOwnProperty.call(layer, key), layer[key]]);
  }

  refreshLayerSettings() {
    const first = this.sector.getTileMaps()[0].data;
    this.sector.sectorWidth = first[0].length * 32;
    this.sector.sectorHeight = first.length * 32;
    this.refreshWorkspace();
    this.layersWidget?.refresh();
    this.renderTilemaps();
  }

  updateLayerSettings(layer, changes) {
    if (!this.sector?.getTileMaps().includes(layer)) {
      throw new Error('Cannot edit a layer outside the current sector');
    }
    if (typeof changes.name !== 'string' || typeof changes.solid !== 'boolean' ||
        (changes.depth !== undefined && !Number.isSafeInteger(changes.depth))) {
      throw new TypeError('Invalid tilemap settings');
    }
    const extended = changes.width !== undefined;
    if (extended) {
      if (![changes.width, changes.height].every(value => Number.isSafeInteger(value) && value > 0) ||
          changes.width * changes.height > 1000000 ||
          ![changes.offsetX, changes.offsetY].every(Number.isSafeInteger)) {
        throw new RangeError('Width and height must be positive integers (at most 1,000,000 tiles); resize offsets must be integers.');
      }
      if (!Array.isArray(changes.tint) || changes.tint.length !== 4 ||
          ![changes.alpha, ...changes.tint].every(value => Number.isFinite(value) && value >= 0 && value <= 1) ||
          ![changes['speed-x'], changes['speed-y']].every(Number.isFinite) ||
          !['normal', 'lightmap'].includes(changes['draw-target']) ||
          typeof changes['path-ref'] !== 'string' || typeof changes.running !== 'boolean' ||
          !Number.isSafeInteger(changes['starting-node']) || changes['starting-node'] < 0) {
        throw new TypeError('Alpha and tint must be between 0 and 1; speeds must be numbers, draw target normal or lightmap, and starting node a non-negative integer.');
      }
    }
    const before = this.layerSettingsSnapshot(layer);
    if (changes.name !== (layer.name ?? '')) layer.name = changes.name;
    if (changes.solid !== !!layer.solid) layer.solid = changes.solid;
    if (changes.depth !== undefined && changes.depth !== (layer.depth ?? layer['z-pos'] ?? layer.zpos ?? 0)) {
      layer.depth = changes.depth;
      if (Object.prototype.hasOwnProperty.call(layer, 'z-pos')) layer['z-pos'] = changes.depth;
      if (Object.prototype.hasOwnProperty.call(layer, 'zpos')) layer.zpos = changes.depth;
    }
    if (extended) {
      const oldWidth = layer.data[0].length;
      const oldHeight = layer.data.length;
      if (changes.width !== oldWidth || changes.height !== oldHeight || changes.offsetX || changes.offsetY) {
        const data = Array.from({ length: changes.height }, () => Array(changes.width).fill(0));
        for (let y = 0; y < oldHeight; y++) {
          for (let x = 0; x < oldWidth; x++) {
            const nx = x + changes.offsetX;
            const ny = y + changes.offsetY;
            if (nx >= 0 && nx < changes.width && ny >= 0 && ny < changes.height &&
                (changes.offsetX <= 0 || x < changes.width) &&
                (changes.offsetY <= 0 || y < changes.height)) data[ny][nx] = layer.data[y][x];
          }
        }
        layer.data = data;
        if (Object.prototype.hasOwnProperty.call(layer, 'width')) layer.width = changes.width;
        if (Object.prototype.hasOwnProperty.call(layer, 'height')) layer.height = changes.height;
      }
      const defaults = {
        alpha: 1, 'speed-x': layer.speed ?? 1,
        'speed-y': layer['speed-x'] === undefined ? (layer.speed ?? 1) : 1,
        'draw-target': 'normal', 'path-ref': '', 'starting-node': 0, running: false
      };
      const preserveLegacySpeedY = layer['speed-x'] === undefined && layer['speed-y'] === undefined &&
        changes['speed-x'] !== defaults['speed-x'] && changes['speed-y'] === defaults['speed-y'] &&
        changes['speed-y'] !== 1;
      for (const [key, fallback] of Object.entries(defaults)) {
        if (changes[key] !== (layer[key] ?? fallback)) layer[key] = changes[key];
      }
      if (preserveLegacySpeedY) layer['speed-y'] = changes['speed-y'];
      const tint = layer.tint ?? [1, 1, 1, 1];
      if (changes.tint.some((value, index) => value !== (tint[index] ?? 1))) {
        layer.tint = changes.tint.slice();
      }
    }
    const after = this.layerSettingsSnapshot(layer);
    if (before.every((entry, index) => entry[1] === after[index][1] && entry[2] === after[index][2])) return;
    this.undoStack.push({ type: 'layer-settings', sector: this.sector, layer, before, after });
    this.redoStack = [];
    this.dirty = true;
    this.editVersion++;
    this.refreshLayerSettings();
    this.toolbarWidget?.draw();
  }

  applyLayerSettings(change, undo) {
    const expected = undo ? change.after : change.before;
    const current = this.layerSettingsSnapshot(change.layer);
    if (change.sector !== this.sector || !this.sector.getTileMaps().includes(change.layer) ||
        current.some((entry, index) => entry[1] !== expected[index][1] || entry[2] !== expected[index][2])) {
      console.error('Cannot apply layer settings because the sector has changed');
      return false;
    }
    for (const [key, exists, value] of (undo ? change.before : change.after)) {
      if (exists) change.layer[key] = value;
      else delete change.layer[key];
    }
    this.refreshLayerSettings();
    return true;
  }

  recordTileChanges(sector, layer, changes) {
    this.undoStack.push({ type: 'tiles', sector, layer, changes });
    this.redoStack = [];
    this.dirty = true;
    this.editVersion++;
    this.toolbarWidget?.draw();
  }

  recordObjectMove(sector, entry, before, after) {
    this.undoStack.push({ type: 'object-move', sector, entry, before, after });
    this.redoStack = [];
    this.dirty = true;
    this.editVersion++;
    this.toolbarWidget?.draw();
  }

  placeCatalogObject(selection, x, y) {
    if (!selection || !['objects', 'creatures'].includes(selection.collection) ||
        typeof selection.name !== 'string' || !selection.name) {
      throw new TypeError('Select an object from the catalog first.');
    }
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 ||
        x * 32 >= this.sector.sectorWidth || y * 32 >= this.sector.sectorHeight) {
      throw new RangeError('Object position is outside the sector.');
    }
    const data = this.sector.getData();
    const createdCollection = data[selection.collection] === undefined;
    if (createdCollection) data[selection.collection] = [];
    const collection = data[selection.collection];
    if (!Array.isArray(collection)) throw new TypeError(`Sector ${selection.collection} must be an array.`);
    const position = selection.collection === 'creatures' ? { x, y, realY: y } : { x, y };
    const object = selection.collection === 'creatures'
      ? { name: selection.name, direction: 'left', position }
      : { name: selection.name, position };
    const index = collection.length;
    collection.push(object);
    this.undoStack.push({ type: 'object-add', sector: this.sector, collection: selection.collection,
      list: collection, object, index, createdCollection });
    this.redoStack = [];
    this.dirty = true;
    this.editVersion++;
    this.objectWidget.refresh();
    this.toolbarWidget?.draw();
    return object;
  }

  deleteObjectEntry(entry) {
    if (!this.objectWidget.contains(entry)) {
      console.error('Cannot delete an object that is no longer in the sector');
      return false;
    }
    if (!['objects', 'creatures'].includes(entry.kind)) {
      console.warn('Cannot delete the player spawn');
      return false;
    }
    const list = this.sector.getData()[entry.kind];
    const index = list.indexOf(entry.object);
    list.splice(index, 1);
    if (this.selectedObject === entry.object) this.deselectObject();
    this.undoStack.push({ type: 'object-delete', sector: this.sector, collection: entry.kind,
      list, object: entry.object, index, createdCollection: false });
    this.redoStack = [];
    this.dirty = true;
    this.editVersion++;
    this.objectWidget.refresh();
    this.toolbarWidget?.draw();
    return true;
  }

  applyObjectAdd(change, undo) {
    if (change.sector !== this.sector) {
      console.error('Cannot apply object placement to a different sector');
      return false;
    }
    const data = this.sector.getData();
    const current = data[change.collection];
    if (undo) {
      if (current !== change.list || current[change.index] !== change.object) {
        console.error('Cannot undo object placement because the sector has changed');
        return false;
      }
      current.splice(change.index, 1);
      if (this.selectedObject === change.object) this.deselectObject();
      if (change.createdCollection && current.length === 0) delete data[change.collection];
    } else {
      if ((current !== change.list && !(change.createdCollection && current === undefined)) ||
          change.list.includes(change.object) || change.index > change.list.length) {
        console.error('Cannot redo object placement because the sector has changed');
        return false;
      }
      if (current === undefined) data[change.collection] = change.list;
      change.list.splice(change.index, 0, change.object);
    }
    this.objectWidget.refresh();
    return true;
  }

  applyObjectMove(change, undo) {
    const expected = undo ? change.after : change.before;
    const position = change.entry.position;
    if (change.sector !== this.sector || !this.objectWidget.contains(change.entry) ||
        !Object.is(position.x, expected.x) || !Object.is(position.y, expected.y) ||
        !Object.is(position.realY, expected.realY)) {
      console.error('Cannot apply object movement because the sector has changed');
      return false;
    }
    const target = undo ? change.before : change.after;
    position.x = target.x;
    position.y = target.y;
    if (target.realY !== undefined) position.realY = target.realY;
    this.objectWidget.updatePosition(change.entry);
    return true;
  }

  applyTileChange(change, undo) {
    if (change.sector !== this.sector || !this.sector.getTileMaps().includes(change.layer) ||
        change.changes.some(cell => !change.layer.data[cell.y] ||
          change.layer.data[cell.y][cell.x] !== (undo ? cell.after : cell.before))) {
      console.error('Cannot apply tile edit because the sector has changed');
      return false;
    }
    for (const cell of change.changes) {
      change.layer.data[cell.y][cell.x] = undo ? cell.before : cell.after;
    }
    this.renderTileChanges(change.layer, change.changes);
    return true;
  }

  applyLayerChange(change, present, selectRestored) {
    if (change.sector !== this.sector) {
      console.error('Cannot apply a layer change to a different sector');
      return false;
    }
    const collection = change.collection ?? 'tilemaps';
    const layers = collection === 'tilemaps' ? this.sector.getTileMaps() : this.sector.getData()[collection];
    const currentIndex = layers.indexOf(change.layer);
    if ((present && (currentIndex !== -1 || change.index > layers.length)) ||
        (!present && (currentIndex === -1 || (collection === 'tilemaps' && layers.length <= 1)))) {
      console.error('Cannot apply a layer change because the sector has changed');
      return false;
    }
    if (present) {
      layers.splice(change.index, 0, change.layer);
    } else {
      layers.splice(currentIndex, 1);
      if (this.selectedObject === change.layer) this.deselectObject();
    }
    this.layersWidget.refresh();
    this.toolboxWidget.refresh();
    this.refreshWorkspace();
    this.renderTilemaps();
    if (selectRestored && collection === 'tilemaps') this.layersWidget.selectLayer(change.layer);
    return true;
  }

  undo() {
    this.overlayWidget?.onPointerUp?.();
    const change = this.undoStack[this.undoStack.length - 1];
    if (!change || !(change.type === 'tiles'
      ? this.applyTileChange(change, true)
      : change.type === 'layer-settings' ? this.applyLayerSettings(change, true)
        : change.type === 'visual-settings' ? this.applyVisualSettings(change, true)
        : change.type === 'object-add' ? this.applyObjectAdd(change, true)
        : change.type === 'object-delete' ? this.applyObjectAdd(change, false)
        : change.type === 'object-move' ? this.applyObjectMove(change, true)
        : this.applyLayerChange(change, !change.added, !change.added))) return;
    this.undoStack.pop();
    this.redoStack.push(change);
    this.dirty = true;
    this.editVersion++;
    this.toolbarWidget?.draw();
  }

  redo() {
    this.overlayWidget?.onPointerUp?.();
    const change = this.redoStack[this.redoStack.length - 1];
    if (!change || !(change.type === 'tiles'
      ? this.applyTileChange(change, false)
      : change.type === 'layer-settings' ? this.applyLayerSettings(change, false)
        : change.type === 'visual-settings' ? this.applyVisualSettings(change, false)
        : change.type === 'object-add' ? this.applyObjectAdd(change, false)
        : change.type === 'object-delete' ? this.applyObjectAdd(change, true)
        : change.type === 'object-move' ? this.applyObjectMove(change, false)
        : this.applyLayerChange(change, change.added, false))) return;
    this.redoStack.pop();
    this.undoStack.push(change);
    this.dirty = true;
    this.editVersion++;
    this.toolbarWidget?.draw();
  }

  /**
   * Handle escape key press
   */
  onEscapePress() {
    if (this.overlayWidget?.objectDrag) {
      this.overlayWidget.cancelObjectDrag();
      this.penDown = false;
    }
    this.deselectObject();
  }

  /**
   * Reactivate editor after testing or menu
   */
  reactivate() {
    this.enabled = true;
    this.ctrlPressed = false;
    this.shiftPressed = false;
    this.rightShiftPressed = false;
    this.altPressed = false;
    this.levelTested = false;
    if (this.cursor && this.input.isOver) this.handlePointerMove(this.input.activePointer);
  }

  /**
   * Deactivate editor
   */
  deactivate() {
    this.enabled = false;
    if (this.cursorIcon) this.cursorIcon.setVisible(false);
    if (this.cursor) this.cursor.setDefaultCursor();
  }

  /**
   * Check if properties panel is visible
   */
  getPropertiesPanelVisible() {
    return this.selectedObject !== null;
  }

  /**
   * Remove autosave file
   */
  removeAutosaveFile() {
    if (this.tempLevel || !this.autosaveLevelFile) return;

    try {
      // Would delete file from filesystem
      console.log("Removing autosave:", this.autosaveLevelFile);
    } catch (error) {
      console.error("Failed to remove autosave:", error);
    }
  }

  /**
   * Exit editor
   */
  exitEditor() {
    this.removeAutosaveFile();
    if (this.onExitCallback) {
      this.onExitCallback();
    }
    this.scene.stop();
  }

  // ========== Main update and draw methods ==========

  update(time, delta) {
    if (!this.levelLoaded) return;
    if (this.cursor) this.cursor.update(time, delta);

    // Convert delta from milliseconds to seconds
    const dt = delta / 1000;

    // Auto-save logic
    this.updateAutosave(dt);

    // Process pending requests
    this.processRequests();

    // Update widgets
    this.updateWidgets(dt);

    // Refresh UI if needed
    this.refreshUI();

    // Update camera
    this.updateCamera(dt);
    for (const layer of this.visualLayers ?? []) {
      if (!(layer instanceof BackGround)) layer.update(dt);
    }
    if (this.previewPointer) this.updateTilePreview(this.previewPointer);
  }

  updateAutosave(dt) {
    // Browser downloads cannot silently overwrite the original file.
  }

  processRequests() {
    if (this.quitRequest) {
      this.exitEditor();
      return;
    }

    if (this.reloadRequest) {
      this.reloadLevel();
      this.reloadRequest = false;
    }

    if (this.newLevelRequest) {
      this.levelFromNothing();
      this.newLevelRequest = false;
    }

    if (this.deactivateRequest) {
      this.deactivate();
      this.deactivateRequest = false;
    }

    if (this.reactivateRequest) {
      this.reactivate();
      this.reactivateRequest = false;
    }

    if (this.saveRequest) {
      this.saveLevel(this.saveRequestFilename, this.saveRequestSwitch);
      this.saveRequest = false;
    }

    if (this.testRequest) {
      this.testLevel(this.testPos);
      this.testRequest = false;
    }
  }

  updateWidgets(dt) {
    for (const widget of this.widgets) {
      if (widget && widget.update) {
        widget.update(dt);
      }
    }

    for (const control of this.selectedObjectControls) {
      if (control && control.update) {
        control.update(dt);
      }
    }
  }

  updateCamera(dt) {
    if (this.enabled && this.cameraKeys && !this.groupMenu?.isOpen &&
        !this.layerSettings?.isOpen && !this.layersWidget?.addMenuOpen) {
      const keys = this.cameraKeys;
      const useWasd = !this.ctrlPressed && !this.altPressed;
      const speed = this.ctrlPressed ? 0.5 : this.rightShiftPressed ? 3 : 1;
      const amount = speed * dt * 60;
      const x = Number(keys.RIGHT.isDown || (useWasd && keys.D.isDown)) -
        Number(keys.LEFT.isDown || (useWasd && keys.A.isDown));
      const y = Number(keys.DOWN.isDown || (useWasd && keys.S.isDown)) -
        Number(keys.UP.isDown || (useWasd && keys.W.isDown));
      if (x) this.scrollCamera('right', x * amount);
      if (y) this.scrollCamera('down', y * amount);
    }

    // Handle camera zoom requests
    if (this.newScale !== 0) {
      const camera = this.cameras.main;
      if (this.newScale >= this.CAMERA_MIN_ZOOM && this.newScale <= this.CAMERA_MAX_ZOOM) {
        camera.setZoom(this.newScale);
        this.keepCameraInBounds();
      }
      this.newScale = 0;
      this.keyZoomed = false;
    }
  }

  reloadLevel() {
    if (!this.loadedFile) {
      this.levelFromNothing();
      return;
    }

    this.loadLevel(this.loadedFile);
  }

  draw() {
    if (!this.levelLoaded) {
      return;
    }

    // Widgets draw themselves via Phaser rendering
    for (const widget of this.widgets) {
      if (widget && widget.draw) {
        widget.draw();
      }
    }

    // Draw properties panel if object selected
    if (this.getPropertiesPanelVisible()) {
      this.drawPropertiesPanel();
    }

    // Draw selected object indicator
    if (this.selectedObject && !this.levelTested) {
      this.drawSelectionIndicator();
    }

    // Draw UI borders
    this.drawUIBorders();

    // Draw test indicator if Ctrl+Shift pressed
    if (this.ctrlPressed && this.shiftPressed) {
      this.drawTestIndicator();
    }

    // Draw draggables hint
    if (!this.showDraggables) {
      this.drawDraggablesHint();
    }
  }

  drawPropertiesPanel() {
    // Draw panel background
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });
    graphics.fillStyle(0x333333, 0.5);
    graphics.fillRect(0, 0, this.SCREEN_WIDTH, 32);
    graphics.fillRect(0, 32, 200, this.SCREEN_HEIGHT - 32);

    for (const control of this.selectedObjectControls) {
      if (control && control.draw) {
        control.draw();
      }
    }
  }

  drawSelectionIndicator() {
    if (!this.selectedObject.getBbox) return;

    const bbox = this.selectedObject.getBbox();
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });

    // Draw selection box
    graphics.strokeStyle(0xffffff, 2);
    graphics.strokeRect(bbox.left - 10, bbox.top - 10, bbox.width + 20, bbox.height + 20);

    // Draw corner indicators
    const corners = [
      { x: bbox.left - 10, y: bbox.top - 10, x2: bbox.left - 10, y2: bbox.top },
      { x: bbox.left - 10, y: bbox.top - 10, x2: bbox.left, y2: bbox.top - 10 },
      { x: bbox.left - 10, y: bbox.bottom + 10, x2: bbox.left - 10, y2: bbox.bottom },
      { x: bbox.left - 10, y: bbox.bottom + 10, x2: bbox.left, y2: bbox.bottom + 10 },
    ];

    for (const corner of corners) {
      graphics.strokeLinesBetween([{ x: corner.x, y: corner.y }, { x: corner.x2, y: corner.y2 }], 0xffffff, 1);
    }
  }

  drawUIBorders() {
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });

    // Right border
    graphics.fillStyle(0x333333, 0.3);
    graphics.fillRect(this.SCREEN_WIDTH - 128 - this.LINE_THICKNESS, 0, this.LINE_THICKNESS, this.SCREEN_HEIGHT - 32);

    // Bottom border
    graphics.fillRect(0, this.SCREEN_HEIGHT - 32 - this.LINE_THICKNESS, this.SCREEN_WIDTH - 128, this.LINE_THICKNESS);
  }

  drawTestIndicator() {
    if (!this.testIcon) return;

    const graphics = this.make.text({
      x: this.mousePos.x + 12,
      y: this.mousePos.y - 28,
      text: "T",
      style: supertuxTextStyle({ fontSize: '16px', fill: '#ffcc99' })
    });

    this.testIcon.setPosition(this.mousePos.x - 16, this.mousePos.y - 16);
    this.testIcon.setVisible(true);
  }

  drawDraggablesHint() {
    const alpha = 1.0 - this.showDraggablesHint.getProgress();
    if (alpha <= 0) return;

    this.make.text({
      x: 16,
      y: this.SCREEN_HEIGHT - 64,
      text: "Draggables are hidden. Press Ctrl+H to show.",
      style: supertuxTextStyle({
        fontSize: '14px',
        fill: `rgba(255, 255, 153, ${alpha})`
      })
    });
  }

  shutdown() {
    // Cleanup
    this.removeAutosaveFile();
    if (this.onExitCallback) {
      this.onExitCallback();
    }
  }

  static isActive() {
    if (EditorScene.resavingInProgress) {
      return true;
    }
    const editor = EditorScene.currentEditor;
    return editor && !editor.levelTested && editor.afterSetup;
  }

  static mayDeactivate() {
    if (EditorScene.currentEditor) {
      EditorScene.currentEditor.deactivateRequest = true;
    }
  }

  static mayReactivate() {
    if (EditorScene.currentEditor) {
      EditorScene.currentEditor.reactivateRequest = true;
    }
  }
}

// Static properties
EditorScene.resavingInProgress = false;
EditorScene.currentEditor = null;
