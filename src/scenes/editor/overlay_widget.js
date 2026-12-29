/**
 * Tile editing interactions for the editor workspace.
 */
export class EditorOverlayWidget {
  constructor(editorScene) {
    this.editorScene = editorScene;
    this.showDraggables = true;
    this.stroke = null;
    this.objectDrag = null;
    this.erasingObjects = false;
  }

  update() {}

  setShowDraggables(show) {
    this.showDraggables = show;
  }

  getCell(pointer) {
    const scene = this.editorScene;
    const layer = scene.layersWidget.getSelectedTilemap();
    if (!layer) return null;
    const world = scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const x = Math.floor((world.x - (layer.x ?? 0)) / 32);
    const y = Math.floor((world.y - (layer.y ?? 0)) / 32);
    if (y < 0 || y >= layer.data.length || x < 0 || x >= layer.data[y].length) return null;
    return { x, y };
  }

  onPointerDown(pointer) {
    if (pointer.event && pointer.event.button !== 0) return;
    const scene = this.editorScene;
    if (scene.activeTool === 'OBJECT_ERASE') {
      this.erasingObjects = true;
      this.eraseObject(pointer);
      return;
    }
    if (scene.activeTool === 'OBJECT') {
      const world = scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
      if (world.x < 0 || world.y < 0 ||
          world.x >= scene.sector.sectorWidth || world.y >= scene.sector.sectorHeight) return;
      try {
        scene.placeCatalogObject(scene.toolboxWidget.getObjectPlacement(),
          Math.floor(world.x / 32), Math.floor(world.y / 32));
      } catch (error) {
        if (!(error instanceof TypeError || error instanceof RangeError)) throw error;
        console.error('Cannot place object:', error);
        window.alert(`Cannot place object: ${error.message}`);
      }
      return;
    }
    if (scene.activeTool === 'SELECT') {
      const world = scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const entry = scene.objectWidget.at(world);
      if (!entry) {
        scene.deselectObject();
        return;
      }
      scene.selectObject(entry.object);
      this.objectDrag = {
        sector: scene.sector, entry, start: world,
        before: { x: entry.position.x, y: entry.position.y, realY: entry.position.realY }
      };
      return;
    }
    const cell = this.getCell(pointer);
    const layer = scene.layersWidget.getSelectedTilemap();
    if (!cell || !layer || scene.toolboxWidget.inputType !== 'TILE') return;

    const mode = scene.toolboxWidget.selectMode;
    this.stroke = {
      sector: scene.sector, layer, mode, start: cell, last: cell,
      width: scene.toolboxWidget.selectionWidth,
      height: scene.toolboxWidget.selectionHeight,
      tiles: Array.from(scene.toolboxWidget.getTiles()),
      changes: new Map(), dirty: new Map()
    };
    if (mode === 'DRAW' || mode === 'ERASE') this.stamp(cell.x, cell.y);
    else if (mode === 'FILL') this.fill(cell);
    else if (mode === 'REPLACE') this.replace(cell);
    this.flush();
  }

  onPointerMove(pointer) {
    if (this.erasingObjects) {
      const scene = this.editorScene;
      if (!scene.toolboxWidget.contains(pointer) && !scene.toolbarWidget.contains(pointer) &&
          !scene.layersWidget.contains(pointer)) this.eraseObject(pointer);
      return;
    }
    if (this.objectDrag) {
      const { entry, before, start, sector } = this.objectDrag;
      const scene = this.editorScene;
      if (scene.sector !== sector || !scene.objectWidget.contains(entry)) return;
      const world = scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const dx = Math.round(world.x - start.x) / 32;
      const dy = Math.round(world.y - start.y) / 32;
      entry.position.x = before.x + dx;
      entry.position.y = before.y + dy;
      if (Number.isFinite(before.realY)) entry.position.realY = before.realY + dy;
      scene.objectWidget.updatePosition(entry);
      return;
    }
    if (!this.stroke) return;
    const scene = this.editorScene;
    if (scene.toolboxWidget.contains(pointer) || scene.toolbarWidget.contains(pointer) ||
        scene.layersWidget.contains(pointer)) return;
    const cell = this.getCell(pointer);
    if (!cell) return;
    if (this.stroke.mode === 'DRAW' || this.stroke.mode === 'ERASE') {
      let x = this.stroke.last.x;
      let y = this.stroke.last.y;
      const dx = Math.abs(cell.x - x);
      const dy = Math.abs(cell.y - y);
      const sx = x < cell.x ? 1 : -1;
      const sy = y < cell.y ? 1 : -1;
      let error = dx - dy;
      while (x !== cell.x || y !== cell.y) {
        const twice = 2 * error;
        if (twice > -dy) { error -= dy; x += sx; }
        if (twice < dx) { error += dx; y += sy; }
        this.stamp(x, y);
      }
      this.flush();
    }
    this.stroke.last = cell;
  }

  onPointerUp() {
    if (this.erasingObjects) {
      this.erasingObjects = false;
      return true;
    }
    if (this.objectDrag) {
      const { entry, before, sector } = this.objectDrag;
      this.objectDrag = null;
      const scene = this.editorScene;
      if (scene.sector !== sector || !scene.objectWidget.contains(entry)) {
        console.error('Cannot finish moving an object because the sector has changed');
        return true;
      }
      const after = { x: entry.position.x, y: entry.position.y, realY: entry.position.realY };
      if (before.x !== after.x || before.y !== after.y || before.realY !== after.realY) {
        scene.recordObjectMove(sector, entry, before, after);
      }
      return true;
    }
    if (!this.stroke) return false;
    const stroke = this.stroke;
    if (stroke.mode === 'BOX') {
      const left = Math.min(stroke.start.x, stroke.last.x);
      const right = Math.max(stroke.start.x, stroke.last.x);
      const top = Math.min(stroke.start.y, stroke.last.y);
      const bottom = Math.max(stroke.start.y, stroke.last.y);
      for (let y = top; y <= bottom; y++) {
        for (let x = left; x <= right; x++) this.write(x, y, this.pattern(x - left, y - top));
      }
      this.flush();
    }
    this.stroke = null;
    const changes = Array.from(stroke.changes.values()).filter(change => change.before !== change.after);
    if (changes.length) this.editorScene.recordTileChanges(stroke.sector, stroke.layer, changes);
    return true;
  }

  cancelObjectDrag() {
    if (!this.objectDrag) return;
    const { entry, before, sector } = this.objectDrag;
    this.objectDrag = null;
    const scene = this.editorScene;
    if (scene.sector !== sector || !scene.objectWidget.contains(entry)) {
      console.error('Cannot cancel object movement because the sector has changed');
      return;
    }
    entry.position.x = before.x;
    entry.position.y = before.y;
    if (before.realY !== undefined) entry.position.realY = before.realY;
    scene.objectWidget.updatePosition(entry);
  }

  eraseObject(pointer) {
    const scene = this.editorScene;
    const entry = scene.objectWidget.at(scene.cameras.main.getWorldPoint(pointer.x, pointer.y));
    if (entry) scene.deleteObjectEntry(entry);
  }

  pattern(x, y) {
    const stroke = this.stroke;
    const col = ((x % stroke.width) + stroke.width) % stroke.width;
    const row = ((y % stroke.height) + stroke.height) % stroke.height;
    return stroke.tiles[row * stroke.width + col];
  }

  write(x, y, value) {
    const stroke = this.stroke;
    const row = stroke.layer.data[y];
    if (!row || x < 0 || x >= row.length || value === undefined || row[x] === value) return;
    const key = `${x},${y}`;
    const change = stroke.changes.get(key);
    if (change) change.after = value;
    else stroke.changes.set(key, { x, y, before: row[x], after: value });
    row[x] = value;
    stroke.dirty.set(key, { x, y });
  }

  flush() {
    if (!this.stroke.dirty.size) return;
    this.editorScene.renderTileChanges(this.stroke.layer, this.stroke.dirty.values());
    this.stroke.dirty.clear();
  }

  stamp(x, y) {
    const stroke = this.stroke;
    if (stroke.mode === 'ERASE') {
      this.write(x, y, 0);
      return;
    }
    for (let row = 0; row < stroke.height; row++) {
      for (let col = 0; col < stroke.width; col++) this.write(x + col, y + row, this.pattern(col, row));
    }
  }

  fill(cell) {
    const data = this.stroke.layer.data;
    const target = data[cell.y][cell.x];
    const pending = [cell];
    const visited = new Set();
    while (pending.length) {
      const { x, y } = pending.pop();
      const key = `${x},${y}`;
      if (visited.has(key) || !data[y] || x < 0 || x >= data[y].length || data[y][x] !== target) continue;
      visited.add(key);
      this.write(x, y, this.pattern(x - cell.x, y - cell.y));
      pending.push({ x: x - 1, y }, { x: x + 1, y }, { x, y: y - 1 }, { x, y: y + 1 });
    }
  }

  replace(cell) {
    const data = this.stroke.layer.data;
    const target = data[cell.y][cell.x];
    for (let y = 0; y < data.length; y++) {
      for (let x = 0; x < data[y].length; x++) {
        if (data[y][x] === target) this.write(x, y, this.pattern(x - cell.x, y - cell.y));
      }
    }
  }
}
