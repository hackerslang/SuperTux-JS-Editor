import { MovingSprite } from "./moving_object.js";
import { GAME_GRAVITY } from '../game.js';
import { HitResponse } from "../collision/collision_hit.js";

export var BonusType = {
    BONUS_FIRE: 1,
    BONUS_ICE: 2
};

export class Bullet extends MovingSprite {
    constructor(config) {
        super({ ...config, x: config.x + 10.5, y: config.y + 10.5 }, config.collisionGroup);

        this.scene = config.scene;
        this.id = config.id;
        this.player = config.player;
        this.owner = this.player !== undefined ? "player" : "enemy";

        this.lifeCount = 3;
        this.setOrigin(0.5, 0.5);
        this.body.setAllowRotation(false);
        this.body.setSize(21, 21, false);
        this.body.setOffset(0, 0);
        this.body.updateFromGameObject();
        const gravity = config.sector.getCustomGravity()?.y ?? 1000;
        this.body.setGravityY(gravity - GAME_GRAVITY);

        if (config.velocity !== undefined) {
            this.setVelocity(config.velocity.x, config.velocity.y);
        }
        this.setFlipX(this.body.velocity.x <= 0);

        this.bonus = config.bonus || BonusType.BONUS_FIRE;
        this.animationKey = this.bonus === BonusType.BONUS_ICE ? "icebullet" : "firebullet";

        this.particleTime = 0;
        this.anims.play(this.animationKey);
        this.setDepth(this.player.depth - 1);

        this.isBullet = true;
    }

    collisionSolid(hit) {
        if (hit.slopeNormal.x != 0 && hit.slopeNormal.y <= 0) {
            let bounceInitY = -300,
                bounceInitX = 450;
            // steep slope
            if (Math.abs(hit.slopeNormal.x) > 0.5) {
                this.lifeCount -= 0.07;
                bounceInitY = -500;
                bounceInitX = 350;
            }
            else
                this.lifeCount -= 0.2;

            // inverse it (but with a little decrease) if it's a fast falling fireball
            if (Math.abs(this.body.velocity.y) > 600)
                this.setVelocityY(-Math.abs(this.body.velocity.y) * 0.8);
            else
                this.setVelocityY(Phaser.Math.Clamp(bounceInitY - Math.abs(this.body.velocity.x / 3.8), -500, -300));

            if (Math.abs(this.body.velocity.x) > bounceInitX)
                this.setVelocityX((this.body.velocity.x > 0 ? 1 : -1) * bounceInitX);

            return;
        }

        if (hit.top || hit.bottom) {
            this.setVelocityY(-this.body.velocity.y);
            this.lifeCount--;
            return;
        }

        if (hit.left || hit.right) {
            if (this.bonus == BonusType.BONUS_ICE) {
                this.setVelocityX(-this.body.velocity.x);
                this.lifeCount--;
            } else {
                this.removeMe();
            }
        }
    }

    removeMe() {
        this.scene.removeBullet(this);
        this.destroy();
    }

    ricochet(hit) {
        this.collisionSolid(hit);
    }

    collision(other, hit) {
        return HitResponse.FORCE_MOVE;
    }

    collisionTile(tileAttributes) {
    }

    setVelocity(x, y) {
        this.setVelocityX(x);
        this.setVelocityY(y);
    }

    setVelocityX(x) {
        this.body.velocity.x = x;
    }

    setVelocityY(y) {
        this.body.velocity.y = y;
    }

    preupdate(time, delta) {
        this.anims.update();
    }

    update(time, delta) {
        super.update(time, delta);

        const view = this.scene.cameras.main.worldView;
        if (this.lifeCount <= 0 || this.body.x < view.x || this.body.x > view.right || this.body.y > view.bottom) {
            this.removeMe();
            return;
        }

        const spin = this.bonus === BonusType.BONUS_ICE ? 1 : 3;
        if (this.body.velocity.x > 0) {
            this.rotation += delta / 1000 * Math.PI * 4 * spin;
        } else {
            this.rotation -= delta / 1000 * Math.PI * 4 * spin;
        }

        this.particleTime += delta;
        if (this.particleTime >= 80) {
            if (this.bonus === BonusType.BONUS_FIRE) {
                const trail = this.scene.add.sprite(this.body.x - 3, this.body.y - 3, "fire-tail-4");
                trail.setOrigin(0, 0);
                trail.setDepth(this.depth - 1);
                trail.play("firebullet-tail");
                trail.once("animationcomplete", () => trail.destroy());
            } else {
                this.scene.addParticle(
                    this.body.x, this.body.y, null,
                    new Phaser.Math.Vector2(0, 0), new Phaser.Math.Vector2(0, 0),
                    "icebullet-tail");
            }
            this.particleTime = 0;
        }
    }
}