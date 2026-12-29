/**
 * Bottom layer selector, adapted from SuperTux's EditorLayersWidget.
 * Sector tilemaps are data objects rather than Phaser game objects.
 */
import { supertuxTextStyle, supertuxTitleStyle } from './editor_text.js';
import { drawPopupFrame } from './popup_frame.js';
import { WEATHER_DEFAULTS } from '../../object/weather_layers.js';

const LAYER_TYPES = [
  { name: 'Tilemap', icon: 'tilemap', available: true },
  { name: 'Background', icon: 'background', available: true },
  { name: 'Gradient', icon: 'gradient', available: true },
  { name: 'Level time', icon: 'clock' },
  { name: 'Snow', icon: 'snow', available: true },
  { name: 'Rain', icon: 'rain', available: true },
  { name: 'Thunderstorm', icon: 'thunderstorm', available: true },
  { name: 'Clouds', icon: 'clouds', available: true },
  { name: 'Ghost particles', icon: 'ghostparticles' },
  { name: 'Custom particles', icon: 'particle' },
  { name: 'Custom particles file', icon: 'particle_file' },
  { name: 'Text scroller', icon: 'textscroller' },
  { name: 'Sound', icon: 'sound' }
];

export class EditorLayersWidget {
  constructor(editorScene) {
    this.editorScene = editorScene;
    this.layers = [];
    this.selectedLayer = null;
    this.sector = null;
    this.firstVisible = 0;
    this.hovered = -1;
    this.panelHeight = 32;
    this.layerStart = 160;
    this.slotWidth = 35;
    this.addMenuOpen = false;
    this.addMenuFirst = 0;
    this.addMenuHovered = -1;
  }

  setup() {
    const scene = this.editorScene;
    this.graphics = scene.add.graphics();
    this.container = scene.add.container(0, 0, [this.graphics]);
    scene.cameras.main.ignore(this.container);
    this.draw();
  }

  update() {
    const camera = this.editorScene.cameras.main;
    if (this.width !== camera.width || this.height !== camera.height) {
      this.draw();
    }
  }

  getVisibleSlots() {
    return Math.max(0, Math.floor((this.width - 128 - this.layerStart) / this.slotWidth));
  }

  draw() {
    if (!this.container) return;

    const scene = this.editorScene;
    this.width = scene.cameras.main.width;
    this.height = scene.cameras.main.height;
    const y = this.height - this.panelHeight;
    const slots = this.getVisibleSlots();
    this.firstVisible = Math.min(this.firstVisible, Math.max(0, this.layers.length + 1 - slots));

    if (this.labels) {
      for (const label of this.labels) label.destroy();
    }
    this.labels = [];
    this.graphics.clear();
    this.graphics.fillStyle(0xe6e6ff, 0.6);
    this.graphics.fillRect(0, y, Math.max(0, this.width - 128), this.panelHeight);

    const addText = (x, text, color = '#b7cde0') => {
      const label = scene.add.text(x, y + 8, text,
        supertuxTextStyle({ fontSize: '13px', color }));
      this.container.add(label);
      this.labels.push(label);
    };

    const sectorName = this.sector ? String(this.sector.name || 'main') : '-';
    const addIcon = (x, key) => {
      const icon = scene.add.image(x, y, `editor:${key}`).setOrigin(0);
      this.container.add(icon);
      this.labels.push(icon);
    };
    const panelWidth = Math.max(0, this.width - 128);
    if (panelWidth >= 32) addIcon(0, 'spawnpoint');
    if (panelWidth >= this.layerStart) addText(35, `Sector: ${sectorName.slice(0, 12)}`, '#ffffff');

    for (let slot = 0; slot < slots; slot++) {
      const index = this.firstVisible + slot;
      if (index > this.layers.length) break;
      const x = this.layerStart + slot * this.slotWidth;
      const layer = this.layers[index];
      if (index === this.hovered) {
        this.graphics.fillStyle(0xffffff, 0.4);
        this.graphics.fillRect(x, y, 32, 32);
      }
      const isTilemap = layer && this.sector.getTileMaps().includes(layer);
      const isGradient = layer && this.getGradients().includes(layer);
      const isWeather = layer && this.getWeather().includes(layer);
      addIcon(x, layer ? (isTilemap ? (layer.solid ? 'tilemap' : 'tilemap_nonsolid') : isGradient ? 'gradient' : isWeather ? layer.type : 'background') : 'add');
      if (layer && layer === this.selectedLayer) addIcon(x, 'selection');
      if (layer) addText(x + 8, String(this.layerDepth(layer)), '#ffffff');
    }

    if (!this.addMenuOpen && this.hovered >= 0 && this.hovered <= this.layers.length) {
      const layer = this.layers[this.hovered];
      const tilemapIndex = layer ? this.sector.getTileMaps().indexOf(layer) : -1;
      const tip = layer
        ? `${layer.name || (tilemapIndex >= 0 ? 'Tilemap ' + (tilemapIndex + 1) : this.getGradients().includes(layer) ? 'Gradient' : this.getWeather().includes(layer) ? layer.type : 'Background')}${layer.solid ? ' (solid)' : ''} (right-click for settings)`
        : 'Add layer';
      const label = scene.add.text(8, y - 25, tip, supertuxTextStyle({
        fontSize: '13px', color: '#ffffff',
        backgroundColor: '#101c2b', padding: { x: 5, y: 3 }
      }));
      this.container.add(label);
      this.labels.push(label);
    }

    if (this.addMenuOpen) this.drawAddMenu();
  }

  addMenuLayout() {
    const rowHeight = 28;
    const headerHeight = 42;
    const bottom = this.height - this.panelHeight;
    const rows = Math.max(1, Math.min(LAYER_TYPES.length,
      Math.floor((bottom - 40 - headerHeight) / rowHeight)));
    const width = Math.min(260, Math.max(0, this.width - 128));
    const height = headerHeight + rows * rowHeight;
    const anchor = this.layerStart + (this.layers.length - this.firstVisible) * this.slotWidth;
    const x = Math.max(0, Math.min(anchor, this.width - 128 - width));
    return { x, y: Math.max(0, bottom - height), width, height, rows, rowHeight, headerHeight };
  }

  drawAddMenu() {
    const { x, y, width, height, rows, rowHeight, headerHeight } = this.addMenuLayout();
    this.addMenuFirst = Math.min(this.addMenuFirst, LAYER_TYPES.length - rows);
    drawPopupFrame(this.graphics, x, y, width, height);
    const addText = (px, py, value, color, title = false) => {
      const text = this.editorScene.add.text(px, py, value,
        title ? supertuxTitleStyle({ fontSize: '16px', padding: { x: 2, y: 2 } }) :
          supertuxTextStyle({ fontSize: '13px', color }));
      this.container.add(text);
      this.labels.push(text);
    };
    addText(x + 8, y, rows < LAYER_TYPES.length ? 'Add layer (scroll)' : 'Add layer', '#ffffff', true);
    addText(x + 8, y + 23, 'Grey = unavailable', '#9daab7');
    for (let row = 0; row < rows; row++) {
      const index = this.addMenuFirst + row;
      const option = LAYER_TYPES[index];
      const top = y + headerHeight + row * rowHeight;
      if (index === this.addMenuHovered) {
        this.graphics.fillStyle(0xffffff, 0.2);
        this.graphics.fillRect(x + 2, top, Math.max(0, width - 4), Math.min(rowHeight, y + height - top - 2));
      }
      const icon = this.editorScene.add.image(x + 4, top + 2, `editor:${option.icon}`)
        .setOrigin(0).setDisplaySize(24, 24).setAlpha(option.available ? 1 : 0.45);
      this.container.add(icon);
      this.labels.push(icon);
      addText(x + 34, top + 6, option.name, option.available ? '#ffffff' : '#9daab7');
    }
  }

  addMenuItemAt(pointer) {
    const { x, y, width, rows, rowHeight, headerHeight } = this.addMenuLayout();
    if (pointer.x < x || pointer.x >= x + width || pointer.y < y + headerHeight) return -1;
    const row = Math.floor((pointer.y - y - headerHeight) / rowHeight);
    return row >= 0 && row < rows ? this.addMenuFirst + row : -1;
  }

  closeAddMenu() {
    if (!this.addMenuOpen) return;
    this.addMenuOpen = false;
    this.addMenuHovered = -1;
    this.draw();
  }

  refresh() {
    const sector = this.editorScene.sector;
    if (sector !== this.sector) {
      this.addMenuOpen = false;
      this.addMenuHovered = -1;
      this.sector = sector;
      this.selectedLayer = null;
      this.firstVisible = 0;
      this.hovered = -1;
    }
    const backgrounds = sector?.getBackgrounds?.() ?? sector?.getData?.()?.backgrounds;
    this.layers = sector ? [...sector.getTileMaps(), ...(Array.isArray(backgrounds)
      ? backgrounds.filter(background => background && typeof background === 'object') : []),
      ...this.getGradients(), ...this.getWeather()] : [];
    this.sortLayers();
    if (!this.layers.includes(this.selectedLayer)) {
      this.selectedLayer = sector?.getTileMaps().find(layer => layer.solid) || sector?.getTileMaps()[0] || null;
    }
    this.draw();
  }

  sortLayers() {
    this.layers.sort((a, b) => this.layerDepth(a) - this.layerDepth(b));
  }

  layerDepth(layer) {
    return this.sector.getTileMaps().includes(layer)
      ? (layer.depth ?? layer['z-pos'] ?? layer.zpos ?? 0)
      : (layer['z-pos'] ?? layer.zpos ?? layer.depth ?? -300);
  }

  getGradients() {
    const gradients = this.sector?.getGradients?.() ?? this.sector?.getData?.()?.gradients ?? [];
    return Array.isArray(gradients) ? gradients.filter(layer => layer && typeof layer === 'object') : [];
  }

  getWeather() {
    const layers = this.sector?.getData?.()?.weatherLayers ?? [];
    return Array.isArray(layers) ? layers.filter(layer => layer && Object.hasOwn(WEATHER_DEFAULTS, layer.type)) : [];
  }

  addLayer(type = 'Tilemap') {
    if (!this.sector) return null;
    const weatherType = type.toLowerCase();
    if (Object.hasOwn(WEATHER_DEFAULTS, weatherType)) {
      const data = this.sector.getData();
      const layers = data.weatherLayers ?? (data.weatherLayers = []);
      const layer = { type: weatherType, ...WEATHER_DEFAULTS[weatherType] };
      layers.push(layer);
      this.editorScene.recordLayerChange(layer, layers.length - 1, true, 'weatherLayers');
      this.refresh();
      this.editorScene.refreshVisualLayers?.();
      return layer;
    }
    if (type !== 'Tilemap') {
      const data = this.sector.getData();
      const key = type === 'Gradient' ? 'gradients' : 'backgrounds';
      const layers = data[key] ?? (data[key] = []);
      const layer = type === 'Gradient'
        ? { top_color: [0.5, 0.7, 1, 1], bottom_color: [1, 1, 1, 1], direction: 'vertical', 'z-pos': -300 }
        : { image: './assets/images/backgrounds/antarctic/snow_panorama.png', speed: 0.5, 'z-pos': -300 };
      layers.push(layer);
      this.editorScene.recordLayerChange(layer, layers.length - 1, true, key);
      this.refresh();
      this.editorScene.refreshVisualLayers?.();
      return layer;
    }
    const template = this.sector.getTileMaps()[0].data;
    const layer = {
      data: template.map(row => row.map(() => 0)),
      solid: false
    };
    this.sector.getTileMaps().push(layer);
    this.editorScene.recordLayerChange(layer, this.sector.getTileMaps().length - 1, true);
    this.refresh();
    return layer;
  }

  getSelectedTilemap() {
    return this.selectedLayer;
  }

  selectLayer(layer) {
    if (!this.sector?.getTileMaps().includes(layer)) {
      throw new RangeError('Cannot select a tilemap outside the current sector');
    }
    this.selectedLayer = layer;
    this.editorScene.selectObject(layer);
    this.editorScene.toolboxWidget.refresh();
    this.draw();
  }

  contains(pointer) {
    return pointer.x >= 0 && pointer.x < this.width - 128 &&
      pointer.y >= this.height - this.panelHeight && pointer.y < this.height;
  }

  onPointerMove(pointer) {
    if (this.addMenuOpen) {
      const hovered = this.addMenuItemAt(pointer);
      if (hovered !== this.addMenuHovered) {
        this.addMenuHovered = hovered;
        this.draw();
      }
      return;
    }
    let hovered = -1;
    if (this.contains(pointer) && pointer.x >= this.layerStart) {
      const slot = Math.floor((pointer.x - this.layerStart) / this.slotWidth);
      const index = this.firstVisible + slot;
      if (slot < this.getVisibleSlots() && index <= this.layers.length) hovered = index;
    }
    if (hovered !== this.hovered) {
      this.hovered = hovered;
      this.draw();
    }
  }

  onPointerDown(pointer) {
    if (this.addMenuOpen) {
      const item = this.addMenuItemAt(pointer);
      if (item >= 0) {
        if ((pointer.event?.button ?? 0) === 0 && LAYER_TYPES[item].available) {
          this.closeAddMenu();
          this.addLayer(LAYER_TYPES[item].name);
        }
      } else {
        this.closeAddMenu();
      }
      return true;
    }
    if (!this.contains(pointer)) return false;
    if (pointer.x < this.layerStart) return true;
    const slot = Math.floor((pointer.x - this.layerStart) / this.slotWidth);
    if (slot >= this.getVisibleSlots()) return true;
    const index = this.firstVisible + slot;
    const button = pointer.event?.button ?? 0;
    const layer = this.layers[index];
    if (button === 2 && layer) {
      const isTilemap = this.sector.getTileMaps().includes(layer);
      if (isTilemap) this.selectLayer(layer);
      this.editorScene.layerSettings.open(layer, isTilemap ? 'tilemap' :
        this.getGradients().includes(layer) ? 'gradient' : this.getWeather().includes(layer) ? 'weather' : 'background');
    } else if (button === 0) {
      if (index === this.layers.length) {
        this.addMenuOpen = true;
        this.addMenuFirst = 0;
        this.addMenuHovered = -1;
        this.editorScene.overlayWidget?.onPointerUp?.();
        this.editorScene.penDown = false;
        this.draw();
      }
      else if (layer && this.sector.getTileMaps().includes(layer)) this.selectLayer(layer);
    }
    return true;
  }

  onWheel(pointer, deltaY) {
    if (this.addMenuOpen) {
      const { rows } = this.addMenuLayout();
      this.addMenuFirst = Math.max(0, Math.min(LAYER_TYPES.length - rows,
        this.addMenuFirst + Math.sign(deltaY)));
      this.addMenuHovered = -1;
      this.draw();
      return true;
    }
    if (!this.contains(pointer)) return false;
    const max = Math.max(0, this.layers.length + 1 - this.getVisibleSlots());
    this.firstVisible = Math.max(0, Math.min(max, this.firstVisible + Math.sign(deltaY)));
    this.hovered = -1;
    this.draw();
    return true;
  }
}
