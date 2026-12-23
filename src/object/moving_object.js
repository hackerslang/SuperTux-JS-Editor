import { CollisionGroup } from "../collision/collision_group.js"; 
import { CollisionObject } from "../collision/collision_object.js";
import { Rect } from '../math/rect.js';
import { GAME_GRAVITY } from '../game.js';

export class MovingSprite extends Phaser.GameObjects.Sprite  {
    constructor(config, collisionGroup) {
        super(config.scene, config.x, config.y, config.key);

        config.scene.physics.world.enable(this);
        config.scene.add.existing(this);

        this.collisionGroup = collisionGroup !== undefined ? collisionGroup : CollisionGroup.COLGROUP_MOVING;
        this.collisionObject = new CollisionObject({ group: this.collisionGroup, parent: this });
        this.isScheduledForRemoval = false;
    }

    getCollisionObject() {
        return this.collisionObject;
    }

    getBbox() {
        return this.collisionObject.bbox;
    }

    collision(otherObject, hit) {

    }

    collides(movingObject, hit) {
        return true;
    }

    isValid() {
        return !this.isScheduledForRemoval;
    }

    getVelocity() {
        return this.body.velocity;
    }

    getVelocityX() {
        return this.body.velocity.x;
    }

    getVelocityY() {
        return this.body.velocity.y;
    }

    setVelocityX(x) {
        this.body.velocity.x = x;
    }

    setVelocityY(y) {
        this.body.velocity.y = y;
    }

    setAccelerationX(x) {
        this.body.acceleration.x = x;
    }

    setAccelerationY(y) {
        this.body.acceleration.y = y;
    }

    update(time, delta) {
        this.collisionObject.bbox = new Rect({
            left: this.body.x,
            top: this.body.y,
            width: this.body.width,
            height: this.body.height
        });
    }

    saveGravityY() {
        const gravity = this.getGravity();

        if (gravity.y !== 0) {
            this.savedGravityY = gravity.y;
        }
    }

    getGravity() {
        return this.body && this.body.gravity ? { x: 0, y: GAME_GRAVITY * this.getGravityModifier() } : { x: 0, y: 0 };
    }

    setGravityModifier(modifier) {
        this.gravityModifier = modifier;
    }

    getGravityModifier() {
        return this.gravityModifier !== undefined ? this.gravityModifier : 1;
    }

    restoreGravityY() {
        if (!this.body || this.savedGravityY === undefined) return;

        this.body.setGravityY(this.savedGravityY || 0);
    }

    getGroup() {
        return this.collisionGroup;
    }

    setGroup(group) {
        this.collisionGroup = group;
    }

    getCurrentAnimationKey() {
        var currentAnimationKey = this.anims.currentAnim ? this.anims.currentAnim.key : "";

        return currentAnimationKey;
    }

    equals(other) {
        return this.id == other.id;
    }
}