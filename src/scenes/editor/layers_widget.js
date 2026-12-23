/**
 * Bottom layer selector, adapted from SuperTux's EditorLayersWidget.
 * Sector tilemaps are data objects rather than Phaser game objects.
 */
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
      const label = scene.add.text(x, y + 8, text, {
        fontFamily: 'Arial', fontSize: '13px', color
      });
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
      addIcon(x, layer ? (layer.solid ? 'tilemap' : 'tilemap_nonsolid') : 'add');
      if (layer && layer === this.selectedLayer) addIcon(x, 'selection');
      if (layer) addText(x + 8, String(layer.depth ?? layer['z-pos'] ?? layer.zpos ?? 0), '#ffffff');
    }

    if (this.hovered >= 0 && this.hovered <= this.layers.length) {
      const layer = this.layers[this.hovered];
      const tip = layer
        ? `${layer.name || 'Tilemap ' + (this.sector.getTileMaps().indexOf(layer) + 1)}${layer.solid ? ' (solid)' : ''}`
        : 'Add tilemap layer';
      const label = scene.add.text(8, y - 25, tip, {
        fontFamily: 'Arial', fontSize: '13px', color: '#ffffff',
        backgroundColor: '#101c2b', padding: { x: 5, y: 3 }
      });
      this.container.add(label);
      this.labels.push(label);
    }
  }

  refresh() {
    const sector = this.editorScene.sector;
    if (sector !== this.sector) {
      this.sector = sector;
      this.selectedLayer = null;
      this.firstVisible = 0;
      this.hovered = -1;
    }
    this.layers = sector ? sector.getTileMaps().slice() : [];
    this.sortLayers();
    if (!this.layers.includes(this.selectedLayer)) {
      this.selectedLayer = this.layers.find(layer => layer.solid) || this.layers[0] || null;
    }
    this.draw();
  }

  sortLayers() {
    this.layers.sort((a, b) => (a.depth ?? a['z-pos'] ?? a.zpos ?? 0) -
      (b.depth ?? b['z-pos'] ?? b.zpos ?? 0));
  }

  addLayer() {
    if (!this.sector) return null;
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
    if (!this.layers.includes(layer)) {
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
    if (!this.contains(pointer)) return false;
    if ((pointer.event && pointer.event.button !== 0) || pointer.x < this.layerStart) return true;
    const slot = Math.floor((pointer.x - this.layerStart) / this.slotWidth);
    if (slot >= this.getVisibleSlots()) return true;
    const index = this.firstVisible + slot;
    if (index === this.layers.length) this.addLayer();
    else if (index < this.layers.length) this.selectLayer(this.layers[index]);
    return true;
  }

  onWheel(pointer, deltaY) {
    if (!this.contains(pointer)) return false;
    const max = Math.max(0, this.layers.length + 1 - this.getVisibleSlots());
    this.firstVisible = Math.max(0, Math.min(max, this.firstVisible + Math.sign(deltaY)));
    this.hovered = -1;
    this.draw();
    return true;
  }
}
