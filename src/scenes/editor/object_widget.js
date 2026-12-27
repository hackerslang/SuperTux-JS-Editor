import { supertuxTextStyle } from './editor_text.js';
import { creaturePreviews, parseSpriteAction } from './creature_previews.js';

export class EditorObjectWidget {
  constructor(scene) {
    this.scene = scene;
    this.entries = [];
    this.visuals = new Map();
    this.previews = new Map();
    this.pendingFrames = new Set();
    this.failedFrames = new Set();
  }

  setup() {
    this.container = this.scene.add.container(0, 0);
    this.selection = this.scene.add.graphics();
    this.scene.hudCamera.ignore([this.container, this.selection]);
  }

  refresh() {
    if (!this.container || !this.scene.sector) return;
    const data = this.scene.sector.getData();
    this.entries = [];
    const spawn = data.playerPosition;
    if (spawn && Number.isFinite(spawn.x) && Number.isFinite(spawn.y)) {
      this.entries.push({ object: spawn, position: spawn, kind: 'spawn', name: 'Player spawn' });
    }
    for (const kind of ['objects', 'creatures']) {
      if (data[kind] !== undefined && !Array.isArray(data[kind])) {
        console.warn(`Cannot display sector ${kind}: expected an array`);
        continue;
      }
      for (const object of data[kind] || []) {
        const position = object?.position;
        if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.y)) {
          console.warn(`Cannot display sector ${kind} entry without numeric position`, object);
          continue;
        }
        this.entries.push({ object, position, kind, name: String(object.name || kind) });
      }
    }
    const normalize = name => name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const icons = new Map(this.scene.toolboxWidget.objectGroups.flatMap(group => group.tiles)
      .map(icon => [normalize(icon.id), icon]));
    for (const entry of this.entries) {
      const name = normalize(entry.name);
      entry.icon = icons.get(name === 'iceblock' ? 'mriceblock' : name);
      if (entry.kind === 'creatures' && entry.icon) {
        entry.preview = this.getCreaturePreview(entry.icon.id, entry.object.direction);
      }
    }
    this.loadCreatureFrames();
    this.render();
    const tiles = this.entries.map(entry => entry.icon).filter(Boolean);
    if (tiles.length) this.scene.toolboxWidget.loadObjectPreviews({ tiles });
  }

  getCreaturePreview(id, direction) {
    const config = creaturePreviews[id];
    if (!config) return null;
    const [path, defaultAction] = config;
    const cacheKey = `${id}:${direction === 'right' ? 'right' : 'left'}`;
    if (this.previews.has(cacheKey)) return this.previews.get(cacheKey);
    const source = this.scene.cache.text.get(`editor-sprite:${path}`);
    const rightAction = defaultAction.replace('left', 'right');
    const action = direction === 'right' && rightAction !== defaultAction &&
      source?.includes(`(name "${rightAction}")`) ? rightAction : defaultAction;
    try {
      const sprite = parseSpriteAction(source, action);
      const base = `http://editor.invalid/assets/images/creatures/${path}.sprite`;
      const frames = sprite.images.map(image => {
        const url = new URL(image, base);
        const assetPath = `.${url.pathname}`;
        return { key: `editor-creature:${assetPath}`, path: assetPath };
      });
      const preview = { ...sprite, frames, key: `editor-creature-animation:${path}:${action}` };
      this.previews.set(cacheKey, preview);
      return preview;
    } catch (error) {
      console.error(`Unable to load editor creature sprite ${path}:`, error);
      this.previews.set(cacheKey, null);
      return null;
    }
  }

  loadCreatureFrames() {
    const scene = this.scene;
    const pending = [];
    for (const entry of this.entries) {
      for (const frame of entry.preview?.frames || []) {
        if (scene.textures.exists(frame.key) || this.pendingFrames.has(frame.key) ||
            this.failedFrames.has(frame.key)) continue;
        this.pendingFrames.add(frame.key);
        pending.push(frame);
        scene.load.image(frame.key, frame.path);
      }
    }
    if (!pending.length) return;
    scene.load.once('complete', () => {
      for (const frame of pending) {
        this.pendingFrames.delete(frame.key);
        if (!scene.textures.exists(frame.key)) {
          this.failedFrames.add(frame.key);
          console.error('Unable to load editor creature frame:', frame.path);
        }
      }
      this.render();
    });
    if (!scene.load.isLoading()) scene.load.start();
  }

  render() {
    this.container.removeAll(true);
    this.visuals.clear();
    for (const entry of this.entries) {
      if (entry.kind === 'spawn') continue;
      const marker = this.scene.add.rectangle(0, 0, 32, 32, 0x273b50, 0.9)
        .setOrigin(0).setStrokeStyle(1, 0xb7cde0);
      const preview = entry.preview;
      let icon;
      if (preview && preview.frames.every(frame => this.scene.textures.exists(frame.key))) {
        if (!this.scene.anims.exists(preview.key)) {
          this.scene.anims.create({
            key: preview.key,
            frames: preview.frames.map(frame => ({ key: frame.key })),
            frameRate: preview.fps,
            repeat: -1
          });
        }
        icon = this.scene.add.sprite(-preview.offsetX, -preview.offsetY, preview.frames[0].key)
          .setOrigin(0).setFlipX(preview.flipX).setFlipY(preview.flipY);
        icon.play(preview.key);
      } else {
        icon = entry.icon?.key && this.scene.textures.exists(entry.icon.key)
          ? this.scene.add.image(0, 0, entry.icon.key).setOrigin(0).setDisplaySize(32, 32)
          : this.scene.add.text(2, 8, entry.name.slice(0, 4), supertuxTextStyle({
            fontSize: '11px', color: '#ffffff'
          }));
      }
      const label = this.scene.add.text(0, -14, entry.name, supertuxTextStyle({
        fontSize: '11px', color: '#ffffff', backgroundColor: '#273b50'
      }));
      const visual = this.scene.add.container(entry.position.x * 32, entry.position.y * 32, [marker, icon, label]);
      this.container.add(visual);
      this.visuals.set(entry.object, visual);
    }
    this.updateSelection();
  }

  contains(entry) {
    if (!entry || !this.scene.sector) return false;
    const data = this.scene.sector.getData();
    return entry.kind === 'spawn' ? data.playerPosition === entry.object :
      Array.isArray(data[entry.kind]) && data[entry.kind].includes(entry.object) &&
      entry.object.position === entry.position;
  }

  find(object) {
    return this.entries.find(entry => entry.object === object && this.contains(entry));
  }

  at(point) {
    for (let i = this.entries.length - 1; i >= 0; i--) {
      const entry = this.entries[i];
      const x = entry.position.x * 32;
      const y = entry.position.y * 32;
      if (this.contains(entry) && point.x >= x && point.x < x + 32 &&
          point.y >= y && point.y < y + 32) return entry;
    }
    return null;
  }

  updatePosition(entry) {
    if (entry.kind === 'spawn') {
      this.scene.spawnMarker.setPosition(entry.position.x * 32, entry.position.y * 32);
    } else {
      this.visuals.get(entry.object)?.setPosition(entry.position.x * 32, entry.position.y * 32);
    }
    this.updateSelection();
  }

  updateSelection() {
    if (!this.selection) return;
    this.selection.clear();
    const entry = this.find(this.scene.selectedObject);
    if (!entry) return;
    this.selection.lineStyle(2, 0xffffff, 1);
    this.selection.strokeRect(entry.position.x * 32, entry.position.y * 32, 32, 32);
  }
}
