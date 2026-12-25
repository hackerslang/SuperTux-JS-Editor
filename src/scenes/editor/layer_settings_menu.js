import { IntegerTextBox } from '../../object/ui/widgets/integer_textbox.js';
import { supertuxTextStyle } from './editor_text.js';

export class LayerSettingsMenu {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
  }

  open(object, type) {
    this.close();
    const scene = this.scene;
    scene.overlayWidget?.onPointerUp?.();
    scene.penDown = false;
    this.isOpen = true;
    this.object = object;
    this.type = type;
    this.sector = scene.sector;
    this.width = scene.cameras.main.width;
    this.height = scene.cameras.main.height;
    const x = this.width / 2;
    const y = this.height / 2;
    this.items = [];
    const add = item => {
      item.setDepth(scene.LAYER_GUI + 10);
      scene.cameras.main.ignore(item);
      this.items.push(item);
      return item;
    };
    const label = (dx, dy, text, size = '15px') =>
      add(scene.add.text(x + dx, y + dy, text,
        supertuxTextStyle({ fontSize: size, color: '#ffffff' })));
    const onKeyDown = (input, event) => {
      event.stopPropagation();
      if (event.key === 'Escape') this.close();
    };
    const textInput = (dx, dy, value) => {
      const input = add(scene.rexUI.add.inputText({
        x: x + dx, y: y + dy, width: 145, height: 27,
        type: 'text', text: String(value), fontFamily: 'SuperTux-Medium',
        fontSize: '15px', color: '#ffffff', backgroundColor: '#101c2b',
        border: '1px solid #b7cde0', paddingLeft: '5px'
      }));
      input.setStyle('cursor', scene.cursor.defaultCursorStyle);
      input.on('keydown', onKeyDown).on('keyup', (input, event) => event.stopPropagation());
      return input;
    };
    const checkbox = (dx, dy, value) => add(scene.rexUI.add.checkbox({
      x: x + dx, y: y + dy, width: 24, height: 24,
      color: 0x7070a5, uncheckedColor: 0x515174, value: !!value
    }));

    add(scene.add.rectangle(x, y, this.width, this.height, 0x000000, 0.6));
    add(scene.add.rectangle(x, y, type === 'tilemap' ? 700 : 360,
      type === 'tilemap' ? 440 : 240, 0x1d3043, 0.98).setStrokeStyle(2, 0xb7cde0));
    if (type === 'tilemap') {
      label(-330, -204, 'Tilemap settings', '20px');
      this.inputs = {};
      const field = (column, row, key, title, value) => {
        const left = column ? 10 : -330;
        const top = -160 + row * 32;
        label(left, top - 8, title);
        this.inputs[key] = textInput(left + 244, top, value);
      };
      field(0, 0, 'name', 'Name', object.name ?? '');
      this.nameInput = this.inputs.name;
      label(-330, -136, 'Solid');
      this.solidInput = checkbox(-86, -128, object.solid);
      label(-330, -104, 'Z-pos');
      const depth = object.depth ?? object['z-pos'] ?? object.zpos ?? 0;
      if (Number.isSafeInteger(depth)) {
        this.depthInput = new IntegerTextBox({ scene, x: x - 86, y: y - 96, width: 145, height: 27, value: depth });
        add(this.depthInput.input);
        this.depthInput.input.setStyle('cursor', scene.cursor.defaultCursorStyle);
        this.depthInput.input.on('keydown', onKeyDown);
      } else {
        label(-160, -104, String(depth));
      }
      field(0, 3, 'width', 'Width', object.data[0].length);
      field(0, 4, 'height', 'Height', object.data.length);
      field(0, 5, 'offsetX', 'Resize offset X', 0);
      field(0, 6, 'offsetY', 'Resize offset Y', 0);
      field(0, 7, 'alpha', 'Alpha', object.alpha ?? 1);
      field(0, 8, 'speed-x', 'Speed X *', object['speed-x'] ?? object.speed ?? 1);
      field(0, 9, 'speed-y', 'Speed Y *', object['speed-y'] ?? (object['speed-x'] === undefined ? object.speed : undefined) ?? 1);
      const tint = object.tint ?? [1, 1, 1, 1];
      this.tintRGB = [tint[0], tint[1], tint[2]];
      const channels = this.tintRGB.map(value =>
        Number.isFinite(value) && value >= 0 && value <= 1 ? Math.round(value * 255) : 255);
      label(10, -168, 'Tint');
      this.tintPicker = add(scene.rexUI.add.colorPicker({
        x: x + 254, y: y - 120, width: 145, height: 80,
        hPalette: { position: 'bottom', size: 12 },
        value: (channels[0] << 16) | (channels[1] << 8) | channels[2]
      }).layout());
      scene.cameras.main.ignore(this.tintPicker.getAllChildren());
      this.tintPicker.on('valuechange', value => {
        this.tintRGB = [(value >> 16 & 255) / 255, (value >> 8 & 255) / 255, (value & 255) / 255];
      });
      field(1, 3, 'tintAlpha', 'Tint alpha', tint[3] ?? 1);
      field(1, 5, 'path-ref', 'Path reference *', object['path-ref'] ?? '');
      field(1, 6, 'starting-node', 'Starting node *', object['starting-node'] ?? 0);
      label(10, 56, 'Running *');
      this.runningInput = checkbox(254, 64, object.running);
      label(10, 88, 'Draw target *');
      const target = object['draw-target'] ?? 'normal';
      const options = [{ text: 'Normal', value: 'normal' }, { text: 'Lightmap', value: 'lightmap' }];
      this.drawTargetInput = add(scene.rexUI.add.simpleDropDownList({
        label: {
          x: x + 254, y: y + 96, width: 145, height: 27,
          background: { color: 0x101c2b, strokeColor: 0xb7cde0, strokeWidth: 1 },
          text: { fontFamily: 'SuperTux-Medium', fontSize: '15px', color: '#ffffff', fixedWidth: 125 },
          space: { left: 5, right: 5 }
        },
        button: {
          height: 27,
          background: { color: 0x1d3043, 'hover.color': 0x515174 },
          text: { fontFamily: 'SuperTux-Medium', fontSize: '15px', color: '#ffffff' },
          space: { left: 5, right: 5 }
        },
        // A nonzero ease-in lets Rex attach its open listener before it fires.
        list: { alignParent: 'label', easeIn: 80, easeOut: 0 }
      }).resetDisplayContent(options.find(option => option.value === target)?.text ?? `Unknown: ${target}`)
        .setOptions(options).setValue(target).layout());
      scene.cameras.main.ignore(this.drawTargetInput.getAllChildren());
      this.drawTargetInput.on('button.click', (dropdown, panel, selected) => {
        dropdown.setValue(selected.value);
        dropdown.setText(selected.text);
      });
      this.drawTargetInput.on('list.open', (dropdown, panel) => {
        panel.setDepth(scene.LAYER_GUI + 20);
        scene.cameras.main.ignore(panel.getAllChildren([panel]));
      });
      label(310, 88, 'v', '14px');
      label(-330, 165, '* Saved only; not simulated in this editor', '13px');
    } else {
      label(-158, -100, 'Background', '20px');
      label(-158, -48, `Image: ${String(object.image ?? '(none)').slice(0, 30)}`, '14px');
      label(-158, -16, `Z-pos: ${object.depth ?? object['z-pos'] ?? object.zpos ?? 0}`, '14px');
      label(-158, 20, 'Background editing is not available yet.', '14px');
    }

    const button = (dx, text, callback) => {
      const by = type === 'tilemap' ? 198 : 87;
      const rect = add(scene.add.rectangle(x + dx, y + by, 130, 32, 0x515174)
        .setInteractive({ cursor: scene.cursor.linkCursorStyle }));
      rect.on('pointerup', callback);
      const caption = label(dx, by - 9, text);
      caption.setOrigin(0.5, 0);
    };
    if (type === 'tilemap') {
      button(-75, 'Apply', () => this.apply());
      button(75, 'Cancel', () => this.close());
    } else {
      button(0, 'Close', () => this.close());
    }
  }

  apply() {
    if (!this.isOpen || this.type !== 'tilemap') return;
    if (this.scene.sector !== this.sector || !this.sector.getTileMaps().includes(this.object)) {
      this.close();
      return;
    }
    const number = key => this.inputs[key].text.trim() === '' ? NaN : Number(this.inputs[key].text);
    const changes = {
      name: this.nameInput.text, solid: this.solidInput.value,
      width: number('width'), height: number('height'),
      offsetX: number('offsetX'), offsetY: number('offsetY'),
      alpha: number('alpha'), 'speed-x': number('speed-x'), 'speed-y': number('speed-y'),
      tint: [...this.tintRGB, number('tintAlpha')],
      'draw-target': this.drawTargetInput.value,
      'path-ref': this.inputs['path-ref'].text,
      'starting-node': number('starting-node'), running: this.runningInput.value
    };
    if (this.depthInput) changes.depth = this.depthInput.getValue();
    try {
      this.scene.updateLayerSettings(this.object, changes);
    } catch (error) {
      if (!(error instanceof TypeError || error instanceof RangeError)) throw error;
      window.alert(error.message);
      return;
    }
    this.close();
  }

  update() {
    if (this.isOpen && (this.scene.cameras.main.width !== this.width ||
        this.scene.cameras.main.height !== this.height)) this.close();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    for (const item of this.items) item.destroy();
    this.items = [];
    this.inputs = null;
    this.nameInput = null;
    this.depthInput = null;
    this.solidInput = null;
    this.runningInput = null;
    this.drawTargetInput = null;
    this.tintPicker = null;
    this.tintRGB = null;
    this.object = null;
  }
}
