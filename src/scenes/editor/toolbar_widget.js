/**
 * Phaser toolbar based on the actions in SuperTux's EditorToolbarWidget.
 */
import { supertuxTextStyle } from './editor_text.js';

export class EditorToolbarWidget {
  constructor(editorScene) {
    this.editorScene = editorScene;
    this.buttons = [];
    this.firstVisible = 0;
    this.hovered = -1;
    this.y = 0;
    this.height = 32;
    this.buttonWidth = 32;
    this.createButtons();
  }

  createButtons() {
    const scene = this.editorScene;
    this.addButton('undo', 'Undo', () => scene.undo(), () => scene.undoStack.length > 0,
      'Undo edit');
    this.addButton('redo', 'Redo', () => scene.redo(), () => scene.redoStack.length > 0,
      'Redo edit');
    this.addButton('grid', 'Grid', () => scene.cycleGrid(), () => true,
      'Change grid size / hide grid');
    this.addButton('test', 'Test', null, () => false, 'Test level');
    this.addButton('save', 'Save', () => scene.saveLevel(), () => !!scene.levelLoaded, 'Save sector JSON');
    this.addButton('open', 'Open', () => scene.openLevelFile(), () => true, 'Open sector JSON');
    this.addButton('mode', 'Mode', () => scene.toggleTileObjectMode(),
      () => !!scene.levelLoaded && !!scene.toolboxWidget, 'Toggle tile / object mode');
    this.addButton('select', 'Select', () => scene.setSelectTool(), () => !!scene.levelLoaded,
      'Select or move objects');
    this.addButton('erase', 'Erase', () => {
      if (scene.toolboxWidget.inputType === 'OBJECT') scene.setObjectEraseTool();
      else scene.setTileTool('ERASE');
    }, () => !!scene.levelLoaded && !!scene.toolboxWidget, 'Erase tiles or objects');
    for (const [name, label, tip] of [
      ['draw', 'Draw', 'Draw tiles'],
      ['box', 'Box', 'Box draw'],
      ['fill', 'Fill', 'Fill tiles'],
      ['replace', 'Replace', 'Replace tiles']
    ]) {
      this.addButton(name, label, () => scene.setTileTool(name.toUpperCase()),
        () => !!scene.levelLoaded && scene.toolboxWidget?.inputType !== 'OBJECT', tip);
    }
  }

  addButton(name, label, onClick, isEnabled = () => true, tip = label) {
    const icons = {
      undo: 'undo', redo: 'redo', grid: 'grid_button', test: 'play_button', save: 'save', open: 'tilemap',
      mode: 'toggle_tile_object_mode', select: 'arrow', erase: 'rubber',
      draw: 'select-mode0', box: 'select-mode1', fill: 'select-mode2', replace: 'select-mode3'
    };
    this.buttons.push({ name, label, onClick, isEnabled, tip, icon: icons[name] });
  }

  setup() {
    const scene = this.editorScene;
    this.graphics = scene.add.graphics();
    this.container = scene.add.container(0, 0, [this.graphics]);
    scene.cameras.main.ignore(this.container);
    this.draw();
  }

  getVisibleSlots() {
    return Math.max(0, Math.floor((this.editorScene.cameras.main.width - 128) / this.buttonWidth));
  }

  update() {
    const state = this.buttons.map(button => button.isEnabled()).join(',');
    const width = this.editorScene.cameras.main.width;
    if (state !== this.buttonState || width !== this.width) this.draw();
  }

  draw() {
    if (!this.container) return;
    const scene = this.editorScene;
    this.width = scene.cameras.main.width;
    this.buttonState = this.buttons.map(button => button.isEnabled()).join(',');
    const slots = this.getVisibleSlots();
    this.firstVisible = Math.min(this.firstVisible, Math.max(0, this.buttons.length - slots));
    if (this.labels) {
      for (const label of this.labels) label.destroy();
    }
    this.labels = [];
    this.graphics.clear();
    this.graphics.fillStyle(0x333333, 0.5);
    this.graphics.fillRect(0, this.y, Math.min(slots, this.buttons.length) * this.buttonWidth, this.height);

    for (let slot = 0; slot < slots; slot++) {
      const index = this.firstVisible + slot;
      const button = this.buttons[index];
      if (!button) break;
      const enabled = button.isEnabled();
      const x = slot * this.buttonWidth;
      if (index === this.hovered || (button.name === 'select' && scene.activeTool === 'SELECT')) {
        this.graphics.fillStyle(0xffffff, index === this.hovered ? 0.3 : 0.2);
        this.graphics.fillRect(x, this.y, 32, 32);
      }
      const icon = scene.add.image(x, this.y, `editor:${button.icon}`).setOrigin(0);
      icon.setAlpha(enabled ? 1 : 0.35);
      this.container.add(icon);
      this.labels.push(icon);
    }

    const button = this.buttons[this.hovered];
    if (button) {
      let tip = button.tip;
      if (button.name === 'grid') {
        tip += scene.gridSize ? ` (${scene.gridSize}px)` : ' (off)';
      } else if (button.name === 'mode' && button.isEnabled()) {
        tip += scene.toolboxWidget.inputType === 'OBJECT' ? ' (objects)' : ' (tiles)';
      } else if (!button.isEnabled()) {
        tip += button.onClick ? ' (nothing to do)' : ' (not available yet)';
      }
      const label = scene.add.text(4, this.y + this.height + 2, tip, supertuxTextStyle({
        fontSize: '13px', color: '#ffffff',
        backgroundColor: '#101c2b', padding: { x: 5, y: 3 }
      }));
      this.container.add(label);
      this.labels.push(label);
    }
  }

  contains(pointer) {
    return pointer.x >= 0 && pointer.x < Math.min(this.getVisibleSlots(), this.buttons.length) * this.buttonWidth &&
      pointer.y >= this.y && pointer.y < this.y + this.height;
  }

  onPointerMove(pointer) {
    let hovered = -1;
    if (this.contains(pointer)) {
      const index = this.firstVisible + Math.floor(pointer.x / this.buttonWidth);
      if (index < this.buttons.length && index < this.firstVisible + this.getVisibleSlots()) {
        hovered = index;
      }
    }
    if (hovered !== this.hovered) {
      this.hovered = hovered;
      this.draw();
    }
  }

  onPointerDown(pointer) {
    if (!this.contains(pointer)) return false;
    if (pointer.event && pointer.event.button !== 0) return true;
    const slot = Math.floor(pointer.x / this.buttonWidth);
    if (slot < this.getVisibleSlots()) {
      const button = this.buttons[this.firstVisible + slot];
      if (button) this.onButtonClick(button.name);
    }
    return true;
  }

  onWheel(pointer, deltaY) {
    if (!this.contains(pointer)) return false;
    const max = Math.max(0, this.buttons.length - this.getVisibleSlots());
    this.firstVisible = Math.max(0, Math.min(max, this.firstVisible + Math.sign(deltaY)));
    this.hovered = -1;
    this.draw();
    return true;
  }

  onButtonClick(buttonName) {
    const button = this.buttons.find(item => item.name === buttonName);
    if (button && button.isEnabled() && button.onClick) {
      button.onClick();
      this.draw();
    }
  }
}
