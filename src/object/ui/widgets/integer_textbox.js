export class IntegerTextBox {
    constructor(config) {
        const { scene, x = 0, y = 0, width = 120, height = 32, value = 0, onChange } = config;
        if (!Number.isSafeInteger(value)) {
            throw new TypeError('IntegerTextBox value must be a safe integer');
        }
        if (onChange !== undefined && typeof onChange !== 'function') {
            throw new TypeError('IntegerTextBox onChange must be a function');
        }

        this.value = value;
        this.draft = String(value);
        this.onChange = onChange;
        this.input = scene.rexUI.add.inputText({
            x, y, width, height,
            type: 'text',
            text: this.draft,
            fontFamily: 'SuperTux-Medium',
            fontSize: '18px',
            color: '#ffffff',
            backgroundColor: '#1d3043',
            border: '1px solid #b7cde0',
            borderRadius: '4px',
            paddingLeft: '6px',
            paddingRight: '6px',
            spellCheck: false
        });
        this.input.on('textchange', this.handleTextChange, this);
        this.input.on('blur', this.handleBlur, this);
        this.input.on('keydown', this.stopKeyboardPropagation, this);
        this.input.on('keyup', this.stopKeyboardPropagation, this);
    }

    handleTextChange(input) {
        const text = input.text;
        if (text === '' || text === '-' || text === '+') {
            this.draft = text;
            return;
        }
        const value = Number(text);
        if (!/^[+-]?\d+$/.test(text) || !Number.isSafeInteger(value)) {
            input.text = this.draft;
            return;
        }
        this.draft = text;
        if (value !== this.value) {
            this.value = value;
            this.onChange?.(value);
        }
    }

    handleBlur() {
        this.draft = String(this.value);
        this.input.text = this.draft;
    }

    stopKeyboardPropagation(input, event) {
        event.stopPropagation();
    }

    getValue() {
        return this.value;
    }

    setValue(value) {
        if (!Number.isSafeInteger(value)) {
            throw new TypeError('IntegerTextBox value must be a safe integer');
        }
        this.value = value;
        this.draft = String(value);
        this.input.text = this.draft;
        return this;
    }

    destroy() {
        this.input.destroy();
    }
}
