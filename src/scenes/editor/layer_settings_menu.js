import { IntegerTextBox } from '../../object/ui/widgets/integer_textbox.js';
import { fallBackBackgrounds } from '../../object/background.js';
import { supertuxTextStyle, supertuxTitleStyle, SUPERTUX_TEXT_SHADOW_CSS } from './editor_text.js';
import { drawPopupFrame } from './popup_frame.js';
import { WEATHER_DEFAULTS, WEATHER_FIELDS } from '../../object/weather_layers.js';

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
      input.setStyle('textShadow', SUPERTUX_TEXT_SHADOW_CSS);
      input.on('keydown', onKeyDown).on('keyup', (input, event) => event.stopPropagation());
      return input;
    };
    const checkbox = (dx, dy, value) => add(scene.rexUI.add.checkbox({
      x: x + dx, y: y + dy, width: 24, height: 24,
      color: 0x7070a5, uncheckedColor: 0x515174, value: !!value
    }));

    add(scene.add.rectangle(x, y, this.width, this.height, 0x000000, 0.6));
    const frame = add(scene.add.graphics());
    drawPopupFrame(frame, x - 350, y - 220, 700, 440);
    const title = type === 'tilemap' ? 'Tilemap settings' :
      type === 'weather' ? `${object.type[0].toUpperCase() + object.type.slice(1)} settings` :
      type === 'gradient' ? 'Gradient settings' : 'Background settings';
    add(scene.add.text(x, y - 194, title, supertuxTitleStyle()).setOrigin(0.5));
    if (type === 'tilemap') {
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
        this.depthInput.input.setStyle('textShadow', SUPERTUX_TEXT_SHADOW_CSS);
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
          text: supertuxTextStyle({ fontSize: '15px', color: '#ffffff', fixedWidth: 125 }),
          space: { left: 5, right: 5 }
        },
        button: {
          height: 27,
          background: { color: 0x1d3043, 'hover.color': 0x515174 },
          text: supertuxTextStyle({ fontSize: '15px', color: '#ffffff' }),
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
    } else if (type === 'weather') {
      const config = { ...WEATHER_DEFAULTS[object.type], ...object };
      this.inputs = {};
      const fields = [['z-pos', 'Z-pos'], ...WEATHER_FIELDS[object.type]];
      fields.forEach(([key, title], row) => {
        const top = -160 + row * 32;
        label(-330, top - 8, title);
        this.inputs[key] = textInput(-86, top, config[key]);
      });
      label(10, -168, object.type === 'thunderstorm' ? 'Running' : 'Enabled');
      this.runningInput = checkbox(254, -160, object.type === 'thunderstorm' ? config.running : config.enabled);
      label(-330, 100, 'Rain intensity: 0-5; clouds: 0-500; fog: 0-100%', '13px');
    } else {
      this.inputs = {};
      const field = (column, row, key, title, value) => {
        const left = column ? 10 : -330;
        const top = -160 + row * 32;
        label(left, top - 8, title);
        this.inputs[key] = textInput(left + 244, top, value);
      };
      field(0, 0, 'z-pos', 'Z-pos', object['z-pos'] ?? object.zpos ?? object.depth ?? -300);
      if (type === 'gradient') {
        const color = (value, legacy, fallback) => Array.isArray(value) ? value.join(', ') :
          legacy !== undefined ? [Number(legacy) >> 16 & 255, Number(legacy) >> 8 & 255,
            Number(legacy) & 255].map(channel => channel / 255).concat(1).join(', ') : fallback;
        field(0, 1, 'top_color', 'Primary RGBA', color(object.top_color, object.topcolor, '0.5, 0.7, 1, 1'));
        field(0, 2, 'bottom_color', 'Secondary RGBA', color(object.bottom_color, object.bottomcolor, '1, 1, 1, 1'));
        field(0, 3, 'direction', 'Direction', object.direction ?? 'vertical');
        field(1, 1, 'target', 'Draw target *', object.target ?? 'normal');
        field(1, 2, 'blend', 'Blend mode *', object.blend ?? 'blend');
        label(-330, -12, 'Directions: vertical, horizontal, vertical_sector, horizontal_sector', '13px');
        label(-330, 12, 'Colours: four numbers from 0 to 1, separated by commas', '13px');
        label(-330, 36, '* Draw target and blend mode are saved only', '13px');
      } else {
        field(0, 1, 'image', 'Image path', object.image ?? '');
        field(0, 2, 'image-top', 'Top image path', object['image-top'] ?? object.imagetop ?? '');
        field(0, 3, 'image-bottom', 'Bottom image path', object['image-bottom'] ?? object.imagebottom ?? '');
        field(0, 4, 'alignment', 'Alignment', object.alignment ?? 'none');
        field(0, 5, 'speed-x', 'Parallax X', object['speed-x'] ?? object.speedx ?? object.speed ?? 0.5);
        field(0, 6, 'speed-y', 'Parallax Y', object['speed-y'] ?? object.speedy ?? object['speed-x'] ?? object.speedx ?? object.speed ?? 0.5);
        field(1, 1, 'scroll-speed-x', 'Scroll speed X', object['scroll-speed-x'] ?? object.scrollspeedx ?? 0);
        field(1, 2, 'scroll-speed-y', 'Scroll speed Y', object['scroll-speed-y'] ?? object.scrollspeedy ?? 0);
        field(1, 3, 'scroll-offset-x', 'Scroll offset X', (object['scroll-offset-x'] ?? 0) + (object.x ?? 0));
        field(1, 4, 'scroll-offset-y', 'Scroll offset Y', (object['scroll-offset-y'] ?? 0) + (object.y ?? 0));
        const tint = Array.isArray(object.color) ? object.color :
          [Number(object.color ?? 0xffffff) >> 16 & 255, Number(object.color ?? 0xffffff) >> 8 & 255,
            Number(object.color ?? 0xffffff) & 255].map(channel => channel / 255).concat(1);
        field(1, 5, 'color', 'Colour RGBA', tint.join(', '));
        field(1, 6, 'target', 'Draw target *', object.target ?? 'normal');
        field(1, 7, 'blend', 'Blend mode *', object.blend ?? 'blend');
        label(10, 0, 'Fill');
        this.fillInput = checkbox(254, 8, object.fill);
        label(-330, 80, 'Alignment: none, left, right, top, bottom', '13px');
        label(-330, 104, 'Colours: four numbers from 0 to 1, separated by commas', '13px');
        label(-330, 128, 'Use paths to images available to the editor.', '13px');
        label(-330, 152, '* Draw target and blend mode are saved only', '13px');

        const custom = { text: 'Custom path', value: '' };
        const options = fallBackBackgrounds.map(([name, path]) => ({
          text: name, value: `./assets/images/background/${path}`
        }));
        const currentIndex = options.findIndex(option => option.value === this.inputs.image.text);
        const current = options[currentIndex] ?? custom;
        const pageSize = 7;
        const pageCount = Math.ceil(options.length / pageSize);
        let page = currentIndex < 0 ? 0 : Math.floor(currentIndex / pageSize);
        let reopen = false;
        const pageOptions = () => [
          custom,
          ...(page > 0 ? [{ text: `< Previous page (${page}/${pageCount})`, value: '__previous' }] : []),
          ...options.slice(page * pageSize, (page + 1) * pageSize),
          ...(page + 1 < pageCount ? [{ text: `Next page (${page + 2}/${pageCount}) >`, value: '__next' }] : [])
        ];
        label(10, -168, 'Background');
        this.backgroundInput = add(scene.rexUI.add.simpleDropDownList({
          label: {
            x: x + 254, y: y - 160, width: 145, height: 27,
            background: { color: 0x101c2b, strokeColor: 0xb7cde0, strokeWidth: 1 },
            text: supertuxTextStyle({ fontSize: '15px', color: '#ffffff', fixedWidth: 125 }),
            space: { left: 5, right: 5 }
          },
          button: {
            height: 27,
            background: { color: 0x1d3043, 'hover.color': 0x515174 },
            text: supertuxTextStyle({ fontSize: '13px', color: '#ffffff' }),
            space: { left: 5, right: 5 }
          },
          list: {
            alignParent: 'label', alignSide: 'right', width: 300, easeIn: 80, easeOut: 0,
            createBackgroundCallback: scene => scene.add.rectangle(0, 0, 1, 1, 0x101c2b)
              .setStrokeStyle(1, 0xb7cde0)
          }
        }).resetDisplayContent(current.text).setOptions(pageOptions()).setValue(current.value).layout());
        scene.cameras.main.ignore(this.backgroundInput.getAllChildren());
        this.backgroundInput.on('button.click', (dropdown, panel, selected) => {
          if (selected.value === '__previous' || selected.value === '__next') {
            page += selected.value === '__next' ? 1 : -1;
            dropdown.setOptions(pageOptions());
            reopen = true;
            return;
          }
          if (selected.value) this.inputs.image.text = selected.value;
          dropdown.setValue(selected.value);
          dropdown.setText(selected.text);
        });
        this.backgroundInput.on('list.open', (dropdown, panel) => {
          panel.setDepth(scene.LAYER_GUI + 20);
          scene.cameras.main.ignore(panel.getAllChildren([panel]));
          for (const input of Object.values(this.inputs)) input.setVisible(false);
        });
        this.backgroundInput.on('list.close', dropdown => {
          if (!this.isOpen) return;
          for (const input of Object.values(this.inputs)) input.setVisible(true);
          if (reopen) {
            reopen = false;
            scene.time.delayedCall(0, () => {
              if (this.isOpen && this.backgroundInput === dropdown) dropdown.openListPanel();
            });
          }
        });
        this.inputs.image.on('textchange', input => {
          const index = options.findIndex(item => item.value === input.text);
          const option = options[index] ?? custom;
          page = index < 0 ? 0 : Math.floor(index / pageSize);
          this.backgroundInput.setOptions(pageOptions());
          this.backgroundInput.setValue(option.value).setText(option.text);
        });
        label(310, -168, 'v', '14px');
      }
    }

    const actions = [];
    if (type !== 'tilemap') {
      actions.push({ text: 'Delete', callback: () => {
        this.scene.removeVisualLayer(this.object, this.type);
        this.close();
      } });
    }
    actions.push({ text: 'Apply', callback: () => this.apply() });
    actions.push({ text: 'Cancel', callback: () => this.close() });

    const width = 130;
    const height = 32;
    const bevel = height / 2;
    const spacing = type === 'tilemap' ? 20 : 30;
    const points = [0, bevel, bevel, 0, width - bevel, 0,
      width, bevel, width - bevel, height, bevel, height];
    const buttons = actions.map((action, index) => {
      const bx = x + (index - (actions.length - 1) / 2) * (width + spacing);
      add(scene.add.polygon(bx + 3, y + 202, points, 0x000000, 0.35));
      return scene.rexUI.add.label({
        width, height,
        background: scene.add.polygon(0, 0, points, 0x515174)
          .setStrokeStyle(2, 0x1c1c2e, 1),
        text: scene.add.text(0, 0, action.text,
          supertuxTextStyle({ fontSize: '15px', color: '#ffffff' })),
        align: 'center'
      }).setInteractive({ cursor: scene.cursor.linkCursorStyle });
    });
    const buttonGroup = add(scene.rexUI.add.buttons({
      x, y: y + 198, orientation: 'x', buttons, space: { item: spacing }
    }).layout());
    buttonGroup.setDepth(scene.LAYER_GUI + 11);
    scene.cameras.main.ignore(buttonGroup.getAllChildren());
    buttonGroup
      .on('button.over', button => button.getElement('background').setFillStyle(0x7070a5))
      .on('button.out', button => button.getElement('background').setFillStyle(0x515174))
      .on('button.click', (button, index) => actions[index].callback());
  }

  apply() {
    if (!this.isOpen) return;
    if (this.type !== 'tilemap') {
      const values = Object.fromEntries(Object.entries(this.inputs).map(([key, input]) => [key, input.text.trim()]));
      const number = key => values[key] === '' ? NaN : Number(values[key]);
      if (this.type === 'weather') {
        const changes = Object.fromEntries(Object.keys(values).map(key => [key, number(key)]));
        changes[this.object.type === 'thunderstorm' ? 'running' : 'enabled'] = this.runningInput.value;
        try {
          this.scene.updateVisualLayerSettings(this.object, this.type, changes);
        } catch (error) {
          if (!(error instanceof TypeError || error instanceof RangeError)) throw error;
          window.alert(error.message);
          return;
        }
        this.close();
        return;
      }
      const changes = { 'z-pos': number('z-pos') };
      changes.target = values.target;
      changes.blend = values.blend;
      if (this.type === 'gradient') {
        changes.direction = values.direction;
        for (const key of ['top_color', 'bottom_color']) {
          changes[key] = values[key].split(',').map(value => value.trim() === '' ? NaN : Number(value));
        }
      } else {
        for (const key of ['image', 'image-top', 'image-bottom', 'alignment']) changes[key] = values[key];
        for (const key of ['speed-x', 'speed-y', 'scroll-speed-x', 'scroll-speed-y',
          'scroll-offset-x', 'scroll-offset-y']) changes[key] = number(key);
        changes.color = values.color.split(',').map(value => value.trim() === '' ? NaN : Number(value));
        changes.fill = this.fillInput.value;
      }
      try {
        this.scene.updateVisualLayerSettings(this.object, this.type, changes);
      } catch (error) {
        if (!(error instanceof TypeError || error instanceof RangeError)) throw error;
        window.alert(error.message);
        return;
      }
      this.close();
      return;
    }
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
    this.backgroundInput = null;
    this.tintPicker = null;
    this.tintRGB = null;
    this.fillInput = null;
    this.object = null;
  }
}
