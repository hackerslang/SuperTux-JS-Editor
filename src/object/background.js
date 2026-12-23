export var Alignment = {
    NO_ALIGNMENT: 0,
    LEFT_ALIGNMENT: 1,
    RIGHT_ALIGNMENT: 2,
    TOP_ALIGNMENT: 3,
    BOTTOM_ALIGNMENT: 4
};

export class BackGround {
    constructor(config) {
        this.scene = config.scene;
        this.camera = config.camera ?? this.scene.cameras.main;
        this.sector = config.sector ?? this.scene.sector;
        this.position = config.position ?? null;
        this.parallaxSpeed = {
            x: config.parallaxSpeed?.x ?? config.speed ?? 0,
            y: config.parallaxSpeed?.y ?? config.speed ?? 0
        };
        this.scrollSpeed = config.scrollSpeed ?? 0;
        this.scrollOffset = 0;
        this.alignment = config.alignment ?? Alignment.NO_ALIGNMENT;
        this.fill = config.fill ?? false;
        this.color = config.color ?? 0xffffff;
        this.depth = config.depth ?? -1000;
        this.blend = config.blend ?? 0;
        this.sprites = [];
        this.destroyed = false;
        this.fade = null;
        this.image = null;
        this.imageTop = null;
        this.imageBottom = null;

        if (config.image) {
            this.setImages(config.imageTop, config.image, config.imageBottom);
        }

        this.scene.events.on('postupdate', this.update, this);
        this.scene.events.once('shutdown', this.destroy, this);
    }

    update(time, delta) {
        if (this.destroyed) {
            return;
        }

        this.scrollOffset += this.scrollSpeed * delta / 1000;

        if (this.fade) {
            this.fade.elapsed = Math.min(this.fade.elapsed + delta, this.fade.duration);
            const progress = this.fade.elapsed / this.fade.duration;
            const component = shift => Math.round(
                ((this.fade.from >> shift) & 255) * (1 - progress) +
                ((this.fade.to >> shift) & 255) * progress
            );
            this.color = (component(16) << 16) | (component(8) << 8) | component(0);
            if (progress === 1) {
                this.fade = null;
            }
        }

        this.drawImage();
    }

    fadeColor(color, time) {
        if (time <= 0) {
            this.color = color;
            this.fade = null;
            this.drawImage();
            return;
        }

        this.fade = { from: this.color, to: color, duration: time, elapsed: 0 };
    }

    loadBackground(name) {
        if (!name) {
            return null;
        }

        var key = this.makeKey(name);

        if (!key) {
            return null;
        }

        if (!this.scene.textures.exists(key)) {
            throw new Error(`Background texture '${key}' is not loaded`);
        }

        return key;
    }

    setImage(name) {
        this.setImages(null, name, null);
    }

    setImages(nameTop, nameMiddle, nameBottom) {
        const top = this.loadBackground(nameTop);
        const middle = this.loadBackground(nameMiddle);
        const bottom = this.loadBackground(nameBottom);
        this.imageFileTop = this.imageTop = top;
        this.imageFile = this.image = middle;
        this.imageFileBottom = this.imageBottom = bottom;
        this.drawImage();
    }

    makeKey(name) {
        return this.scene.makeBackgroundImageKey(name);
    }

    setSpeed(speed) {
        this.parallaxSpeed.x = speed;
        this.parallaxSpeed.y = speed;
        this.drawImage();
    }

    drawImage(pos) {
        if (pos) {
            this.position = { x: pos.x, y: pos.y };
        }
        let used = 0;
        if (this.image) {
            const camera = this.camera;
            const fixedX = this.parallaxSpeed.x === 0;
            const fixedY = this.parallaxSpeed.y === 0;
            const viewWidth = camera.width / camera.zoomX;
            const viewHeight = camera.height / camera.zoomY;
            const view = {
                x: fixedX ? (camera.width - viewWidth) / 2 : camera.worldView.x,
                y: fixedY ? (camera.height - viewHeight) / 2 : camera.worldView.y,
                width: viewWidth,
                height: viewHeight
            };
            view.right = view.x + view.width;
            view.bottom = view.y + view.height;
            const frame = this.scene.textures.getFrame(this.image);
            const width = frame.realWidth;
            const height = frame.realHeight;
            const areaWidth = view.width + ((this.sector?.sectorWidth ?? view.width) - view.width) * this.parallaxSpeed.x;
            const areaHeight = view.height + ((this.sector?.sectorHeight ?? view.height) - view.height) * this.parallaxSpeed.y;
            const position = this.position ?? { x: areaWidth / 2, y: areaHeight / 2 };
            const x = position.x + (fixedX ? 0 : camera.scrollX * (1 - this.parallaxSpeed.x)) + this.scrollOffset;
            const y = position.y + (fixedY ? 0 : camera.scrollY * (1 - this.parallaxSpeed.y));

            const draw = (key, left, top, displayWidth, displayHeight) => {
                let sprite = this.sprites[used];
                if (!sprite || sprite.isDestroyed || !sprite.scene) {
                    sprite = this.scene.add.sprite(left, top, key).setOrigin(0, 0);
                    if (this.scrollSpeed !== 0) {
                        sprite.setVertexRoundMode('off');
                    }
                    this.sprites[used] = sprite;
                }
                sprite.setScrollFactor(fixedX ? 0 : 1, fixedY ? 0 : 1);
                sprite.setTexture(key).setPosition(left, top).setDisplaySize(displayWidth, displayHeight)
                    .setDepth(this.depth).setTint(this.color).setBlendMode(this.blend).setVisible(true);
                used++;
            }

            if (this.fill) {
                draw(this.image, view.x, view.y, view.width, view.height);
            } else if (width > 0 && height > 0) {
                const left = x - width / 2;
                const top = y - height / 2;
                const firstX = Math.floor((view.x - left) / width);
                const lastX = Math.ceil((view.right - left) / width);
                const firstY = Math.floor((view.y - top) / height);
                const lastY = Math.ceil((view.bottom - top) / height);

                if (this.alignment === Alignment.LEFT_ALIGNMENT || this.alignment === Alignment.RIGHT_ALIGNMENT) {
                    const alignedX = this.alignment === Alignment.LEFT_ALIGNMENT ? x - areaWidth / 2 : x + areaWidth / 2 - width;
                    for (let row = firstY; row < lastY; row++) {
                        draw(this.image, alignedX, top + row * height, width, height);
                    }
                } else if (this.alignment === Alignment.TOP_ALIGNMENT || this.alignment === Alignment.BOTTOM_ALIGNMENT) {
                    const alignedY = this.alignment === Alignment.TOP_ALIGNMENT ? y - areaHeight / 2 : y + areaHeight / 2 - height;
                    for (let column = firstX; column < lastX; column++) {
                        draw(this.image, left + column * width, alignedY, width, height);
                    }
                } else {
                    for (let row = firstY; row < lastY; row++) {
                        const key = row < 0 ? (this.imageTop ?? this.image) : row > 0 ? (this.imageBottom ?? this.image) : this.image;
                        for (let column = firstX; column < lastX; column++) {
                            draw(key, left + column * width, top + row * height, width, height);
                        }
                    }
                }
            }
        }

        for (let i = used; i < this.sprites.length; i++) {
            const sprite = this.sprites[i];
            if (sprite && !sprite.isDestroyed && sprite.scene) {
                sprite.setVisible(false);
            }
        }
    }

    destroy() {
        this.destroyed = true;
        this.scene.events.off('postupdate', this.update, this);
        this.scene.events.off('shutdown', this.destroy, this);
        for (const sprite of this.sprites) {
            sprite.destroy();
        }
        this.sprites = [];
    }
}