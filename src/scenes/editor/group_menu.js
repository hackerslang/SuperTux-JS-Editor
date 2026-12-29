/**
 * Centered group selector matching the SuperTux editor menus.
 */
import { supertuxTextStyle, supertuxTitleStyle } from './editor_text.js';
import { drawPopupFrame } from './popup_frame.js';

export class EditorGroupMenu {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.rowHeight = 32;
  }

  setup() {
    this.graphics = this.scene.add.graphics();
    this.container = this.scene.add.container(0, 0, [this.graphics]);
    this.container.setDepth(this.scene.LAYER_GUI);
    this.scene.cameras.main.ignore(this.container);
    this.container.setVisible(false);
  }

  open(type, groups, selected) {
    this.scene.overlayWidget.onPointerUp?.();
    this.scene.penDown = false;
    this.type = type;
    this.groups = groups;
    this.selected = Math.max(0, Math.min(selected, groups.length));
    this.firstVisible = 0;
    this.isOpen = true;
    this.container.setVisible(true);
    this.ensureVisible();
    this.draw();
  }

  close() {
    this.isOpen = false;
    this.container.setVisible(false);
  }

  update() {
    const camera = this.scene.cameras.main;
    if (this.isOpen && (this.width !== camera.width || this.height !== camera.height)) {
      this.ensureVisible();
      this.draw();
    }
  }

  layout() {
    const camera = this.scene.cameras.main;
    const width = Math.min(360, Math.max(0, camera.width - 24));
    const rows = Math.max(1, Math.min(this.groups.length + 1,
      Math.floor((camera.height - 100) / this.rowHeight)));
    const height = 68 + rows * this.rowHeight;
    return { x: (camera.width - width) / 2, y: (camera.height - height) / 2, width, height, rows };
  }

  ensureVisible() {
    const { rows } = this.layout();
    this.firstVisible = Math.max(0, Math.min(this.firstVisible, Math.max(0, this.groups.length + 1 - rows)));
    if (this.selected < this.firstVisible) this.firstVisible = this.selected;
    if (this.selected >= this.firstVisible + rows) this.firstVisible = this.selected - rows + 1;
  }

  draw() {
    if (!this.isOpen) return;
    if (this.labels) this.labels.forEach(label => label.destroy());
    this.labels = [];
    this.graphics.clear();
    const camera = this.scene.cameras.main;
    this.width = camera.width;
    this.height = camera.height;
    const { x, y, width, height, rows } = this.layout();
    this.graphics.fillStyle(0x000000, 0.45);
    this.graphics.fillRect(0, 0, camera.width, camera.height);
    drawPopupFrame(this.graphics, x, y, width, height);
    this.graphics.fillStyle(0xb7cde0, 0.7);
    this.graphics.fillRect(x + 16, y + 50, width - 32, 1);
    const text = (px, py, value, style) => {
      const label = this.scene.add.text(px, py, value, style);
      this.container.add(label);
      this.labels.push(label);
    };
    const title = this.scene.add.text(x + width / 2, y + 25,
      this.type === 'tiles' ? 'Tiles' : 'Objects', supertuxTitleStyle()).setOrigin(0.5);
    this.container.add(title);
    this.labels.push(title);
    const style = supertuxTextStyle({ fontSize: '18px', color: '#ffffff' });
    for (let row = 0; row < rows; row++) {
      const index = this.firstVisible + row;
      const top = y + 58 + row * this.rowHeight;
      if (index === this.selected) {
        this.graphics.fillStyle(0xffffff, 0.25);
        this.graphics.fillRect(x + 8, top, width - 16, this.rowHeight);
      }
      text(x + 20, top + 6, index === this.groups.length ? 'Cancel' : this.groups[index].name, style);
    }
  }

  itemAt(pointer) {
    const { x, y, width, rows } = this.layout();
    if (pointer.x < x || pointer.x >= x + width) return -1;
    const row = Math.floor((pointer.y - y - 58) / this.rowHeight);
    if (row < 0 || row >= rows) return -1;
    const index = this.firstVisible + row;
    return index <= this.groups.length ? index : -1;
  }

  onPointerMove(pointer) {
    const index = this.itemAt(pointer);
    if (index >= 0 && index !== this.selected) {
      this.selected = index;
      this.draw();
    }
  }

  activate(index) {
    if (index < this.groups.length) {
      if (this.type === 'tiles') this.scene.toolboxWidget.selectTileGroup(index);
      else this.scene.toolboxWidget.selectObjectGroup(index);
    }
    this.close();
  }

  onPointerDown(pointer) {
    if (pointer.event && pointer.event.button !== 0) return;
    const index = this.itemAt(pointer);
    if (index < 0) this.close();
    else this.activate(index);
  }

  onWheel(deltaY) {
    if (!deltaY) return;
    const count = this.groups.length + 1;
    this.selected = (this.selected + Math.sign(deltaY) + count) % count;
    this.ensureVisible();
    this.draw();
  }

  onKeyDown(event) {
    if (event.key === 'Escape' || event.keyCode === 27) this.close();
    else if (event.key === 'Enter' || event.key === ' ' || event.keyCode === 13) this.activate(this.selected);
    else if (event.key === 'ArrowUp' || event.keyCode === 38) this.onWheel(-1);
    else if (event.key === 'ArrowDown' || event.keyCode === 40) this.onWheel(1);
  }
}
