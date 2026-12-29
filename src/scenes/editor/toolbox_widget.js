import { parseObjectGroups } from './object_groups.js';
import { parseTileGroups } from './tile_groups.js';
import { supertuxTextStyle } from './editor_text.js';

/**
 * Phaser tile palette based on SuperTux's EditorToolboxWidget and tilebox.
 */
export class EditorToolboxWidget {
  constructor(editorScene) {
    this.editorScene = editorScene;
    this.selectedTiles = [0];
    this.selectionWidth = 1;
    this.selectionHeight = 1;
    this.selectedObject = null;
    this.selectedTileGroup = 0;
    this.selectedObjectGroup = 0;
    this.inputType = 'TILE';
    this.selectMode = 'DRAW';
    this.moveMode = 'MOVE';
    this.groups = [];
    this.tileGroups = [];
    this.objectGroups = [];
    this.scrollRow = 0;
    this.dragStart = null;
    this.dragging = false;
    this.scrollDragging = false;
    this.selectionEnd = null;
    this.hovered = -1;
    this.hoveredHeader = null;
    this.hoveredHeader = null;
    this.revision = 0;
    this.pendingObjectPreviews = new Set();
    this.pendingTileTextures = new Set();
    this.panelWidth = 128;
    this.top = 0;
    this.paletteTop = 96;
    this.cellSize = 32;
    this.status = 'No tilesets';
  }

  setup() {
    const scene = this.editorScene;
    try {
      this.objectGroups = parseObjectGroups(scene.cache.text.get('editor:object-info'));
      if (!this.objectGroups.length) throw new Error('No level object groups found');
    } catch (error) {
      console.error('Unable to load editor object groups:', error);
      this.objectStatus = 'Object catalog unavailable';
    }
    try {
      this.tileGroups = parseTileGroups(scene.cache.text.get('editor:tile-info'));
    } catch (error) {
      console.error('Unable to load editor tile groups:', error);
      this.tileStatus = 'Tile catalog unavailable';
    }
    this.graphics = scene.add.graphics();
    this.container = scene.add.container(0, 0, [this.graphics]);
    this.highlight = scene.add.graphics();
    this.container.add(this.highlight);
    this.scrollbar = scene.add.graphics();
    this.container.add(this.scrollbar);
    scene.cameras.main.ignore(this.container);
    this.draw();
  }

  refresh() {
    const scene = this.editorScene;
    const layer = scene.layersWidget.getSelectedTilemap();
    const tilesets = layer && layer.tilesets !== undefined
      ? layer.tilesets : (scene.sector?.getTilesets() || []);
    const allTilesets = [
      ...(scene.sector?.getTilesets() || []),
      ...tilesets,
      ...(scene.sector?.getTileMaps?.() || []).flatMap(tilemap => tilemap.tilesets || [])
    ];
    this.catalogMode = /(?:tiles\.strf|tiles\.json)$/.test(scene.level?.tileset || '');
    const signature = JSON.stringify([tilesets, allTilesets, this.catalogMode]);
    if (this.sector === scene.sector && this.tilesetSignature === signature) return;
    this.sector = scene.sector;
    this.tilesetSignature = signature;
    const revision = ++this.revision;
    this.groups = [];
    this.selectedTileGroup = 0;
    this.scrollRow = 0;
    this.dragStart = null;
    this.dragging = false;
    this.scrollDragging = false;
    this.selectionEnd = null;
    this.hovered = -1;
    this.selectedTiles = [0];
    this.selectionWidth = 1;
    this.selectionHeight = 1;
    if (this.catalogMode) {
      this.groups = this.tileGroups;
      this.status = this.groups.length ? '' : (this.tileStatus || 'No tile groups');
      this.loadTileGroupTextures(this.groups[this.selectedTileGroup]);
      const used = new Set((scene.sector?.getTileMaps?.() || [])
        .flatMap(layer => layer.data.flat()).filter(id => typeof id === 'number' && id > 0));
      const tiles = this.groups.flatMap(group => group.tiles.filter(tile => used.has(tile.id)));
      this.loadTileGroupTextures({ tiles });
      this.draw();
      scene.renderTilemaps?.();
      return;
    }
    if (!tilesets.length) {
      this.status = 'No tilesets';
      this.draw();
    }

    const pending = [];
    for (const tileset of allTilesets) {
      if (!tileset.value || !Number.isInteger(tileset.firstgid) || tileset.firstgid < 1) {
        console.error('Invalid editor tileset metadata:', tileset);
        continue;
      }
      const key = `editor-tileset:${tileset.value}`;
      if (!scene.textures.exists(key)) {
        const queued = [scene.load.list, scene.load.inflight, scene.load.queue].some(files =>
          Array.isArray(files?.entries) && files.entries.some(file => file.key === key));
        if (!queued) scene.load.image(key, tileset.value);
        pending.push(key);
      }
    }

    const finish = () => {
      if (revision !== this.revision) return;
      this.buildGroups(tilesets);
      this.draw();
      scene.renderTilemaps?.();
    };
    if (pending.length) {
      this.status = 'Loading tilesets...';
      this.draw();
      scene.load.once('complete', finish);
      if (!scene.load.isLoading()) scene.load.start();
    } else {
      finish();
    }
  }

  buildGroups(tilesets) {
    const result = this.createGroups(tilesets);
    this.groups = result.groups;
    this.status = result.failed ? (this.groups.length ? 'Some tilesets failed' : 'Load failed') :
      (this.groups.length ? '' : 'No tilesets');
  }

  createGroups(tilesets) {
    if (this.catalogMode) return { groups: this.tileGroups, failed: false };
    const scene = this.editorScene;
    let failed = false;
    const groups = [];
    for (const tileset of tilesets) {
      const key = `editor-tileset:${tileset.value}`;
      if (!tileset.value || !Number.isInteger(tileset.firstgid) || tileset.firstgid < 1 ||
          !scene.textures.exists(key)) {
        console.error('Unable to load editor tileset:', tileset.name || tileset.value);
        failed = true;
        continue;
      }
      const texture = scene.textures.get(key);
      const source = texture.source[0];
      const margin = tileset.margin ?? 1;
      const spacing = tileset.spacing ?? 2;
      if (!Number.isInteger(margin) || margin < 0 || !Number.isInteger(spacing) || spacing < 0) {
        console.error('Invalid editor tileset spacing or margin:', tileset.name || tileset.value);
        failed = true;
        continue;
      }
      const columns = Math.floor((source.width - 2 * margin + spacing) / (32 + spacing));
      const rows = Math.floor((source.height - 2 * margin + spacing) / (32 + spacing));
      if (columns <= 0 || rows <= 0) {
        console.error('Editor tileset has no 32px tiles:', tileset.name || tileset.value);
        failed = true;
        continue;
      }
      const next = tilesets.reduce((limit, other) =>
        Number.isInteger(other.firstgid) && other.firstgid > tileset.firstgid
          ? Math.min(limit, other.firstgid) : limit, Infinity);
      const count = Math.min(columns * rows, next - tileset.firstgid);
      const tiles = [{ id: 0 }];
      for (let i = 0; i < count; i++) {
        const frame = `editor:${margin}:${spacing}:${i}`;
        if (!texture.has(frame)) {
          texture.add(frame, 0, margin + (i % columns) * (32 + spacing),
            margin + Math.floor(i / columns) * (32 + spacing), 32, 32);
        }
        tiles.push({ id: tileset.firstgid + i, key, frame });
      }
      groups.push({ name: tileset.name || tileset.value, tiles });
    }
    return { groups, failed };
  }

  update() {
    const camera = this.editorScene.cameras.main;
    if (this.width !== camera.width || this.height !== camera.height) this.draw();
  }

  getVisibleRows() {
    return Math.max(0, Math.floor((this.height - this.paletteTop) / this.getCellSize()));
  }

  getCellSize() { return this.inputType === 'OBJECT' ? 30 : this.cellSize; }

  draw() {
    if (!this.container) return;
    const scene = this.editorScene;
    const camera = scene.cameras.main;
    this.width = camera.width;
    this.height = camera.height;
    const x = Math.max(0, this.width - this.panelWidth);
    const tileGroup = this.groups[this.selectedTileGroup];
    const objectGroup = this.objectGroups[this.selectedObjectGroup];
    const group = this.inputType === 'OBJECT' ? objectGroup : tileGroup;
    const maxRow = group ? Math.max(0, Math.ceil(group.tiles.length / 4) - this.getVisibleRows()) : 0;
    this.scrollRow = Math.min(this.scrollRow, maxRow);
    if (this.items) {
      for (const item of this.items) item.destroy();
    }
    this.items = [];
    this.graphics.clear();
    this.highlight.clear();
    this.scrollbar.clear();
    this.graphics.fillStyle(0xe6e6ff, 0.6);
    this.graphics.fillRect(x, this.top, this.panelWidth, Math.max(0, this.height - this.top));
    const text = (px, py, value, color = '#b7cde0', backgroundColor) => {
      const item = scene.add.text(px, py, value,
        supertuxTextStyle({ fontSize: '12px', color, backgroundColor }));
      this.container.add(item);
      this.items.push(item);
      return item;
    };
    const selectedHeaderRow = this.inputType === 'OBJECT' ? 1 : 0;
    this.graphics.fillStyle(0xffffff, 0.3);
    this.graphics.fillRect(x, this.top + selectedHeaderRow * 32, this.panelWidth, 32);
    if (this.hoveredHeader === 'tiles') {
      this.graphics.fillStyle(0xffffff, 0.4);
      this.graphics.fillRect(x, this.top, this.panelWidth, 32);
    } else if (this.hoveredHeader === 'objects') {
      this.graphics.fillStyle(0xffffff, 0.4);
      this.graphics.fillRect(x, this.top + 32, this.panelWidth, 32);
    }
    text(x + 4, this.top + 10, '<', '#283747');
    text(x + 40, this.top + 10, 'Tiles', '#283747');
    text(x + 115, this.top + 10, '>', '#283747');
    text(x + 40, this.top + 42, 'Objects', '#283747');
    const modes = ['DRAW', 'BOX', 'FILL', 'REPLACE'];
    const modeIndex = Math.max(0, modes.indexOf(this.selectMode));
    if (scene.activeTool === 'SELECT' || scene.activeTool === 'OBJECT_ERASE') {
      this.graphics.fillStyle(0xffffff, 0.3);
      this.graphics.fillRect(x + (scene.activeTool === 'SELECT' ? 96 : 0), this.top + 64, 32, 32);
    }
    const tools = this.inputType === 'OBJECT'
      ? [[0, 'rubber'], [1, 'path_node'], [3, 'arrow']]
      : [[0, 'rubber'], [1, `select-mode${modeIndex}`], [3, 'arrow']];
    for (const [slot, icon] of tools) {
      const item = scene.add.image(x + slot * 32, this.top + 64, `editor:${icon}`).setOrigin(0);
      item.setAlpha(this.inputType === 'OBJECT' && slot === 1 ? 0.35 : 1);
      this.container.add(item);
      this.items.push(item);
    }
    if (this.inputType !== 'OBJECT' && this.status && group) {
      text(x + 4, this.height - 18, 'Load error', '#b00000');
    }

    if (!group) return;
    const cellSize = this.getCellSize();
    for (let row = 0; row < this.getVisibleRows(); row++) {
      for (let col = 0; col < 4; col++) {
        const index = (row + this.scrollRow) * 4 + col;
        const tile = group.tiles[index];
        if (!tile) continue;
        const px = x + col * cellSize;
        const py = this.paletteTop + row * cellSize;
        const selected = this.inputType === 'OBJECT' ? scene.activeTool === 'OBJECT' && this.selectedObject === tile.id :
          this.dragStart && this.selectionEnd &&
          col >= Math.min(this.dragStart.col, this.selectionEnd.col) &&
          col <= Math.max(this.dragStart.col, this.selectionEnd.col) &&
          row + this.scrollRow >= Math.min(this.dragStart.row, this.selectionEnd.row) &&
          row + this.scrollRow <= Math.max(this.dragStart.row, this.selectionEnd.row);
        if (selected || index === this.hovered) {
          this.highlight.fillStyle(selected ? 0x3366ff : 0xffffff, selected ? 0.6 : 0.4);
          this.highlight.fillRect(px, py, cellSize, cellSize);
        }
        if (tile.key && scene.textures.exists(tile.key)) {
          this.prepareTileFrames([tile]);
          const item = scene.add.image(px, py, tile.key, tile.frame).setOrigin(0);
          item.setDisplaySize(cellSize, cellSize);
          this.container.add(item);
          this.items.push(item);
        } else if (this.inputType === 'OBJECT') {
          text(px + 2, py + 10, tile.id.slice(0, 4), '#283747');
        }
      }
    }
    this.container.bringToTop(this.highlight);
    if (this.inputType === 'OBJECT') {
      const hovered = group.tiles[this.hovered];
      if (hovered) text(x - 4, this.height - 34, hovered.id.slice(0, 20), '#283747', '#e6e6ff').setOrigin(1, 0);
      const status = scene.activeTool === 'OBJECT' ? 'Place: limited' :
        scene.activeTool === 'OBJECT_ERASE' ? 'Erase objects' : 'Select an object';
      text(x - 4, this.height - 18, status, '#283747', '#e6e6ff').setOrigin(1, 0);
    }
    if (maxRow > 0) {
      const trackHeight = this.height - this.paletteTop;
      const handleHeight = Math.max(20, trackHeight * this.getVisibleRows() /
        Math.ceil(group.tiles.length / 4));
      const handleY = this.paletteTop + (trackHeight - handleHeight) * this.scrollRow / maxRow;
      this.scrollbar.fillStyle(0x263e53, 0.5);
      this.scrollbar.fillRect(x + this.panelWidth - 8, this.paletteTop, 8, trackHeight);
      this.scrollbar.fillStyle(0xffffff, 0.8);
      this.scrollbar.fillRect(x + this.panelWidth - 8, handleY, 8, handleHeight);
    }
    this.container.bringToTop(this.scrollbar);
  }

  getTiles() { return this.selectedTiles; }
  getObject() { return this.selectedObject; }
  getObjectPlacement() {
    const group = this.objectGroups[this.selectedObjectGroup];
    return group?.tiles.some(tile => tile.id === this.selectedObject)
      ? { name: this.selectedObject, collection: group.collection } : null;
  }
  getInputType() { return this.inputType; }
  getTileSelectMode() { return this.selectMode; }
  getTileMoveMode() { return this.moveMode; }
  hasActiveObjectTip() { return false; }

  setInputType(type) {
    if (!['TILE', 'OBJECT'].includes(type)) throw new RangeError('Invalid palette mode');
    if (this.inputType === type) return;
    this.inputType = type;
    this.scrollRow = 0;
    this.dragging = false;
    this.scrollDragging = false;
    this.hovered = -1;
    if (type === 'OBJECT' && this.objectGroups[this.selectedObjectGroup]) {
      this.loadObjectPreviews(this.objectGroups[this.selectedObjectGroup]);
    }
    this.draw();
  }

  selectTileGroup(id) {
    if (!Number.isInteger(id) || id < 0 || id >= this.groups.length) {
      throw new RangeError('Invalid tile group');
    }

    const changedMode = this.inputType !== 'TILE';
    this.selectedTileGroup = id;
    this.inputType = 'TILE';
    this.scrollRow = 0;
    this.dragStart = null;
    this.dragging = false;
    this.scrollDragging = false;
    this.selectionEnd = null;
    this.selectedTiles = [0];
    this.selectionWidth = 1;
    this.selectionHeight = 1;
    this.hovered = -1;
    if (this.catalogMode) this.loadTileGroupTextures(this.groups[id]);
    this.draw();
    if (changedMode) this.editorScene.onPaletteModeChange?.('TILE');
  }

  selectObjectGroup(id) {
    if (!Number.isInteger(id) || id < 0 || id >= this.objectGroups.length) {
      throw new RangeError('Invalid object group');
    }
    const changedMode = this.inputType !== 'OBJECT';
    this.selectedObjectGroup = id;
    this.inputType = 'OBJECT';
    this.selectedObject = null;
    this.scrollRow = 0;
    this.dragStart = null;
    this.dragging = false;
    this.scrollDragging = false;
    this.selectionEnd = null;
    this.hovered = -1;
    this.loadObjectPreviews(this.objectGroups[id]);
    this.draw();
    if (changedMode || this.editorScene.activeTool === 'OBJECT') this.editorScene.onPaletteModeChange?.('OBJECT');
  }

  loadObjectPreviews(group) {
    const scene = this.editorScene;
    const pending = [];
    for (const tile of group.tiles) {
      if (!tile.key || !tile.previewPath || scene.textures.exists(tile.key) ||
          this.pendingObjectPreviews.has(tile.key)) continue;
      const queued = [scene.load.list, scene.load.inflight, scene.load.queue].some(files =>
        Array.isArray(files?.entries) && files.entries.some(file => file.key === tile.key));
      if (!queued) scene.load.image(tile.key, tile.previewPath);
      this.pendingObjectPreviews.add(tile.key);
      pending.push(tile);
    }
    if (!pending.length) return;

    scene.load.once('complete', () => {
      for (const tile of pending) {
        this.pendingObjectPreviews.delete(tile.key);
        if (!scene.textures.exists(tile.key)) {
          console.error('Unable to load editor object preview:', tile.previewPath);
        }
      }
      this.draw();
      scene.objectWidget?.render();
    });
    if (!scene.load.isLoading()) scene.load.start();
  }

  loadTileGroupTextures(group) {
    if (!group) return;
    const scene = this.editorScene;
    const pending = [];
    for (const tile of group.tiles) {
      if (!tile.key || scene.textures.exists(tile.key) || this.pendingTileTextures.has(tile.key)) continue;
      const queued = [scene.load.list, scene.load.inflight, scene.load.queue].some(files =>
        Array.isArray(files?.entries) && files.entries.some(file => file.key === tile.key));
      if (!queued) scene.load.image(tile.key, tile.key.slice('editor-strf:'.length));
      this.pendingTileTextures.add(tile.key);
      pending.push(tile);
    }
    if (!pending.length) {
      this.prepareTileFrames(group.tiles);
      return;
    }

    scene.load.once('complete', () => {
      for (const tile of pending) {
        this.pendingTileTextures.delete(tile.key);
        if (!scene.textures.exists(tile.key)) {
          console.error('Unable to load editor tile image:', tile.key);
        }
      }
      this.prepareTileFrames(group.tiles);
      this.draw();
      scene.renderTilemaps?.();
    });
    if (!scene.load.isLoading()) scene.load.start();
  }

  prepareTileFrames(tiles) {
    const scene = this.editorScene;
    for (const tile of tiles) {
      if (!tile.key || !tile.frame || !scene.textures.exists(tile.key)) continue;
      const texture = scene.textures.get(tile.key);
      if (texture.has(tile.frame)) continue;
      const source = texture.source[0];
      const width = tile.frameWidth ?? 32;
      const height = tile.frameHeight ?? 32;
      if (tile.frameX + width > source.width || tile.frameY + height > source.height) {
        console.error('Editor tile frame exceeds its image bounds:', tile.key, tile.id);
        continue;
      }
      texture.add(tile.frame, 0, tile.frameX, tile.frameY, width, height);
    }
  }

  contains(pointer) {
    return pointer.x >= Math.max(0, this.width - this.panelWidth) && pointer.x < this.width &&
      pointer.y >= this.top && pointer.y < this.height;
  }

  getCell(pointer) {
    const x = Math.max(0, this.width - this.panelWidth);
    const cellSize = this.getCellSize();
    const row = Math.floor((pointer.y - this.paletteTop) / cellSize);
    const col = Math.floor((pointer.x - x) / cellSize);
    if (!this.contains(pointer) || row < 0 || row >= this.getVisibleRows() || col < 0 || col >= 4) return null;
    return { row: row + this.scrollRow, col };
  }

  updateSelection(end) {
    const group = this.getActiveGroup();
    const left = Math.min(this.dragStart.col, end.col);
    const right = Math.max(this.dragStart.col, end.col);
    const top = Math.min(this.dragStart.row, end.row);
    const bottom = Math.max(this.dragStart.row, end.row);
    this.selectionEnd = end;
    this.selectionWidth = right - left + 1;
    this.selectionHeight = bottom - top + 1;
    this.selectedTiles = [];
    for (let row = top; row <= bottom; row++) {
      for (let col = left; col <= right; col++) {
        this.selectedTiles.push(group.tiles[row * 4 + col]?.id ?? 0);
      }
    }
  }

  onPointerMove(pointer) {
    if (this.scrollDragging) {
      this.scrollToPointer(pointer);
      return;
    }
    let hoveredHeader = null;
    if (this.contains(pointer)) {
      if (pointer.y >= this.top && pointer.y < this.top + 32) hoveredHeader = 'tiles';
      else if (pointer.y >= this.top + 32 && pointer.y < this.top + 64) hoveredHeader = 'objects';
    }
    if (hoveredHeader !== this.hoveredHeader) {
      this.hoveredHeader = hoveredHeader;
      this.hovered = -1;
      this.draw();
      return;
    }
    const cell = this.getCell(pointer);
    const group = this.getActiveGroup();
    const index = cell && group && group.tiles[cell.row * 4 + cell.col]
      ? cell.row * 4 + cell.col : -1;
    if (this.dragging && cell) this.updateSelection(cell);
    if (index !== this.hovered || (this.dragging && cell)) {
      this.hovered = index;
      this.draw();
    }
  }

  onPointerDown(pointer) {
    if (!this.contains(pointer)) return false;
    if (pointer.event && pointer.event.button !== 0) return true;
    const x = pointer.x - Math.max(0, this.width - this.panelWidth);
    if (pointer.y < this.top + 32) {
      if (this.groups.length > 1 && x < 16) this.selectTileGroup((this.selectedTileGroup + this.groups.length - 1) % this.groups.length);
      else if (this.groups.length > 1 && x >= this.panelWidth - 16) this.selectTileGroup((this.selectedTileGroup + 1) % this.groups.length);
      else this.editorScene.groupMenu.open('tiles', this.groups, this.selectedTileGroup);
    } else if (pointer.y < this.top + 64) {
      this.editorScene.groupMenu.open('objects', this.objectGroups, this.selectedObjectGroup);
    } else if (pointer.y >= this.top + 64 && pointer.y < this.paletteTop && (x < 64 || x >= 96)) {
      if (this.inputType === 'OBJECT' && x < 64) {
        if (x < 32) this.editorScene.setObjectEraseTool();
        else window.alert('Path editing is not available until a compatible path format is provided.');
        return true;
      }
      if (x < 32) this.editorScene.setTileTool('ERASE');
      else if (x >= 96) this.editorScene.setSelectTool();
      else {
        const modes = ['DRAW', 'BOX', 'FILL', 'REPLACE'];
        const index = modes.indexOf(this.selectMode);
        this.editorScene.setTileTool(modes[(index + 1) % modes.length]);
      }
    } else if (pointer.y >= this.paletteTop && x >= this.panelWidth - 8 && this.getMaxScrollRow() > 0) {
      this.scrollDragging = true;
      this.scrollToPointer(pointer);
    } else {
      const cell = this.getCell(pointer);
      const group = this.getActiveGroup();
      if (cell && group && group.tiles[cell.row * 4 + cell.col]) {
        if (this.inputType === 'OBJECT') {
          this.selectedObject = group.tiles[cell.row * 4 + cell.col].id;
          this.editorScene.setObjectTool();
        } else {
          if (this.editorScene.activeTool === 'SELECT') this.editorScene.setTileTool('DRAW');
          this.dragStart = cell;
          this.dragging = true;
          this.updateSelection(cell);
        }
        this.draw();
      }
    }
    return true;
  }

  onPointerUp() {
    const dragging = this.dragging || this.scrollDragging;
    this.dragging = false;
    this.scrollDragging = false;
    return dragging;
  }

  getMaxScrollRow() {
    const group = this.getActiveGroup();
    return group ? Math.max(0, Math.ceil(group.tiles.length / 4) - this.getVisibleRows()) : 0;
  }

  scrollToPointer(pointer) {
    const max = this.getMaxScrollRow();
    const track = this.height - this.paletteTop;
    const handle = Math.max(20, track * this.getVisibleRows() /
      Math.ceil(this.getActiveGroup().tiles.length / 4));
    const position = (pointer.y - this.paletteTop - handle / 2) / Math.max(1, track - handle);
    this.scrollRow = Math.round(Math.max(0, Math.min(1, position)) * max);
    this.hovered = -1;
    this.draw();
  }

  onWheel(pointer, deltaY) {
    if (!this.contains(pointer)) return false;
    if (pointer.y < this.top + 32 && this.groups.length > 1) {
      const direction = Math.sign(deltaY);
      if (direction) this.selectTileGroup((this.selectedTileGroup + direction + this.groups.length) % this.groups.length);
    } else if (pointer.y >= this.top + 32 && pointer.y < this.top + 64 && this.objectGroups.length) {
      const direction = Math.sign(deltaY);
      if (direction) {
        const index = this.inputType === 'OBJECT'
          ? (this.selectedObjectGroup + direction + this.objectGroups.length) % this.objectGroups.length
          : this.selectedObjectGroup;
        this.selectObjectGroup(index);
      }
    } else if (pointer.y >= this.paletteTop) {
      const group = this.getActiveGroup();
      const max = group ? Math.max(0, Math.ceil(group.tiles.length / 4) - this.getVisibleRows()) : 0;
      this.scrollRow = Math.max(0, Math.min(max, this.scrollRow + Math.sign(deltaY)));
      this.hovered = -1;
      this.draw();
    }
    return true;
  }

  getActiveGroup() {
    return this.inputType === 'OBJECT' ? this.objectGroups[this.selectedObjectGroup] :
      this.groups[this.selectedTileGroup];
  }
}
