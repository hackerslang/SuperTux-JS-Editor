import { animationsData } from '../../assets/data/animations.js';

var loadedAnimationGroups = [];

export class AnimationLoader {
    constructor(config) {
        this.scene = config.scene;
        this.animationsData = animationsData;
        this.DEFAULT_FRAMERATE = 10;
        this.REPEAT_INFINITELY = -1;
    }

    loadAnimationsFromData(key) {
        if (!loadedAnimationGroups.includes(key)) {
            this.doLoadAnimationsFromData(key);
        }   
    }

    doLoadAnimationsFromData(key) {
        var entity = this.animationsData.animations[key];
        entity.animations.forEach(animation => this.loadAnimationFromData(animation, entity));
        loadedAnimationGroups.push(key);
    }

    loadAnimationFromData(entity, group) {
        var key = entity.key;
        var frameRate = this.getFrameRateFromDataItem(entity);
        var repeat = this.getRepeatFromDataItem(entity);
        var frames = this.getFramesFromDataItem(entity);

        this.createAnimation(key, frames, frameRate, repeat);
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

    createAnimation(key, frames, frameRate, repeat) {
        this.scene.anims.create({ key, frames, frameRate, repeat });
    }
}