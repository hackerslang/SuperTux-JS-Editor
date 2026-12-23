import { atlasData } from '../../assets/data/atlas.js';

export class AtlasLoader {
    constructor(config) {
        this.scene = config.scene;
        this.atlasData = atlasData;

        this.DEFAULT_FRAMERATE = 10;
        this.REPEAT_INFINITELY = -1;
    }

    loadAtlasFromData(key) {
        var entity = this.atlasData[key];

        this.loadAtlas(key, entity.image, entity.json);
    }

    loadAtlas(key, textureURL, atlasURL) {
        if (this.scene.textures.exists(key)) return;

        const tempImgKey = `${key}_raw_img`;
        const tempJsonKey = `${key}_raw_json`;

        this.scene.load.image(tempImgKey, textureURL);
        this.scene.load.json(tempJsonKey, atlasURL);

        this.scene.load.once('complete', () => {
            this._buildNormalizedAtlas(key, tempImgKey, tempJsonKey);
            this._loadAnimations(key);
        });
    }

    _buildNormalizedAtlas(finalKey, tempImgKey, tempJsonKey) {
        const rawTexture = this.scene.textures.get(tempImgKey);
        const sourceImage = rawTexture.getSourceImage();
        const atlasData = this.scene.cache.json.get(tempJsonKey);

        const isArrayFormat = Array.isArray(atlasData.frames);
        const entries = isArrayFormat
            ? atlasData.frames.map((f) => [f.filename, f])
            : Object.entries(atlasData.frames);

        const hasRotatedFrames = entries.some(([, frameData]) => frameData.rotated === true);

        if (!hasRotatedFrames) {
            this.scene.textures.addAtlas(finalKey, sourceImage, atlasData);
            this._cleanupTempAssets(tempImgKey, tempJsonKey);
            return;
        }

        const { canvas, updatedData } = this._unrotateFramesToCanvas(
            sourceImage,
            entries,
            atlasData.meta
        );

        this.scene.textures.addAtlas(finalKey, canvas, updatedData);
        this._cleanupTempAssets(tempImgKey, tempJsonKey);
    }

    _unrotateFramesToCanvas(sourceImage, entries, meta = {}) {
        let currentX = 0;
        let currentY = 0;
        let rowHeight = 0;
        const maxWidth = 2048;
        const padding = 2;

        const placements = entries.map(([name, data]) => {
            const unrotatedW = data.frame.w;
            const unrotatedH = data.frame.h;

            if (currentX + unrotatedW + padding > maxWidth) {
                currentX = 0;
                currentY += rowHeight + padding;
                rowHeight = 0;
            }

            const placement = {
                name,
                data,
                destX: currentX,
                destY: currentY,
                unrotatedW,
                unrotatedH,
            };

            currentX += unrotatedW + padding;
            rowHeight = Math.max(rowHeight, unrotatedH);

            return placement;
        });

        const totalHeight = currentY + rowHeight + padding;

        const canvas = document.createElement('canvas');
        canvas.width = maxWidth;
        canvas.height = Math.max(1, totalHeight);
        const ctx = canvas.getContext('2d');

        const newFramesHash = {};

        for (const item of placements) {
            const { name, data, destX, destY, unrotatedW, unrotatedH } = item;
            const src = data.frame;

            ctx.save();
            if (data.rotated) {
                ctx.translate(destX, destY + unrotatedH);
                ctx.rotate(-Math.PI / 2);
                ctx.drawImage(
                    sourceImage,
                    src.x,
                    src.y,
                    src.h,
                    src.w,
                    0,
                    0,
                    src.h,
                    src.w
                );
            } else {
                ctx.drawImage(
                    sourceImage,
                    src.x,
                    src.y,
                    src.w,
                    src.h,
                    destX,
                    destY,
                    src.w,
                    src.h
                );
            }
            ctx.restore();

            newFramesHash[name] = {
                ...data,
                rotated: false,
                frame: {
                    x: destX,
                    y: destY,
                    w: unrotatedW,
                    h: unrotatedH,
                },
            };
        }

        return {
            canvas,
            updatedData: {
                frames: newFramesHash,
                meta: {
                    ...meta,
                    size: { w: canvas.width, h: canvas.height },
                },
            },
        };
    }

    _loadAnimations(key) {
        for (var animation of this.atlasData[key].animations || []) {
            var frameRate = this.getFrameRateFromDataItem(animation);
            var repeat = this.getRepeatFromDataItem(animation);
            var frames = this.getFramesFromDataItem(animation).map(frame => {
                const prefix = key + '-';
                const name = frame.frame ?? frame.key;
                const frameName = name.startsWith(prefix) ? name.slice(prefix.length) : name;
                return { ...frame, key, frame: frameName.endsWith('.png') ? frameName : frameName + '.png' };
            });

            this.scene.anims.create({
                key: animation.key, // Unique name for this animation
                frames: frames,
                frameRate: frameRate,
                repeat: repeat
            });
        }
    }

    getFrameRateFromDataItem(entity) {
        return entity.frameRate ?? this.DEFAULT_FRAMERATE;
    }

    getRepeatFromDataItem(entity) {
        return entity.repeat ?? this.REPEAT_INFINITELY;
    }

    getFramesFromDataItem(entity) {
        if (entity.frames) {
            return entity.frames;
        }

        if (entity.spriteSheet) {
            return this.scene.textures.get(entity.spriteSheet).getFrameNames()
                .map(frame => ({ key: entity.spriteSheet, frame }));
        }

        if (entity.value) {
            return [{ key: entity.key }];
        }

        const frames = [];
        for (let i = entity.start; i <= entity.end; i++) {
            frames.push({ key: (entity.caption || '') + i });
        }
        return frames;
    }

    _cleanupTempAssets(tempImgKey, tempJsonKey) {
        this.scene.textures.remove(tempImgKey);
        this.scene.cache.json.remove(tempJsonKey);
    }
}
