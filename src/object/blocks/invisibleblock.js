import { playSoundEffect } from '../../helpers/audiosettings.js';
﻿import { Block } from "./block.js";
import { CollisionGroup } from "../../collision/collision_group.js";
import { SHIFT_DELTA } from '../../common/constants.js';

export const InvisibleBlockType = {
    NORMAL: 0,
    RETRO: 1
};

export class InvisibleBlock extends Block {
    constructor(config) {
        super(config);
        
        config.scene.physics.world.enable(this);
        config.scene.add.existing(this);
        this.body.setVelocity(0, 0).setBounce(0, 0).setCollideWorldBounds(false);

        this.body.setAllowGravity(false);
        this.player = config.player;
        this.scene = config.scene;
        this.setOrigin(0, 0);
        this.body.setImmovable(true);

        this.visible = false;

        this.setTexture("bonus-block-empty");
    }

    collides(other, hit) {
        if (this.visible)
            return true;
        
        // if we're not visible, only register a collision if this will make us visible
        var player = other.parent.isPlayer ? other.parent : null;

        if ((player) && (player.getVelocityY() <= 0) && (player.getBbox().top > this.getBbox().getBottom() - SHIFT_DELTA)) {
            return true;
        }

        return false;
    }

    collision(other, hit_) {
        return super.collision(other, hit_);
    }

    hit(player) {
        playSoundEffect(this.scene, "brick");

        if (this.visible)
            return;

        this.setTexture("bonus-block-empty");
        this.startBounce(player);
        this.setGroup(CollisionGroup.COLGROUP_STATIC);
        this.visible = true;
    }
}