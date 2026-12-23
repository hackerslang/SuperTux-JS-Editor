import { playSoundEffect } from '../helpers/audiosettings.js';
import { CollisionGroup } from '../collision/collision_group.js';
import { HitResponse } from '../collision/collision_hit.js';
import { GAME_GRAVITY } from '../game.js';
import { GameSession } from '../object/game_session.js';
import { Level } from '../object/level/level.js';
import { Tile, TileType } from '../object/level/tile.js';
import { Sector } from '../object/level/sector.js';
import { MovingSprite } from '../object/moving_object.js';
import { Rect } from '../math/rect.js';
import { EPSILON_COLLISION, SHIFT_DELTA } from '../common/constants.js';
import { MathTux } from '../math/math_tux.js';
import { Timer } from '../object/timer.js';

const DEFAULT_PLAYER_GRAVITY = 1000;

export var PlayerBonus = {
    BONUS_NONE: 0,
    BONUS_FIRE: 1,
    BONUS_ICE: 2,
    BONUS_AIR: 3,
    BONUS_EARTH: 4
};      

export var FallMode = {
    ON_GROUND: 0,
    JUMPING: 1,
    TRAMPOLINE_JUMP: 2,
    FALLING: 3
};

export class LeanTux extends Phaser.GameObjects.Sprite {
    constructor(config) {
        super(config.scene, config.x, config.y, config.key, 'walk-0.png');
        this.scene = config.scene;
        this.scene.add.existing(this);

        this.setScrollFactor(0);
        this.setDepth(10002);
        this.drawWalking();
    }

    drawWalking() {
        this.anims.play("tux-walk", true);
    }

    update(time, delta) {
        this.drawWalking();
    }
}

export class Tux extends MovingSprite {
    constructor(config) {
        super(config, CollisionGroup.COLGROUP_MOVING);

        this.anims.play('tux-stand');

        this.level = config.level;
        this.originalLevel = config.level;
        this.scene = config.scene;
        
        this.HIT_FROM_BELOW_GRACE_TIME = 200;

        this.id = -10;

        this.isTile = false;
        this.isEnemy = false;
        this.isPlayer = true;

        this.REAL_COLLISION_BOX_WIDTH = 40;
        this.REAL_COLLISION_BOX_HEIGHT = 60;

        this.SPARKLE_BODY_WIDTH = 40;
        this.SPARKLE_BODY_HEIGHT = 80;

        this.setOrigin(0.5, 0);
        //this.BodyStanding();
        this.setDepth(999);
        this.health = config.health != null ? config.health : 3;

        this.x = config.x;
        this.y = config.y;
        this.scene = config.scene;
        
        this.previouslyHitFromBelow = false;

        this.wasHurt = 0;
        this.hurtStep = 0;
        this.damagedToggle = false;
        this.killed = false;

        this.directionSign = 0;

        this.isDying = false;
        this.isDeactivated = false;

        this.canJump = true;
        this.duck = false;
        this.isBigFlag = true;
        this.isOnGroundFlag = false;
        this.onIce = false;
        this.wasOnGroundForCollision = false;
        this.fallMode = FallMode.ON_GROUND;

        this.SKID_XM = 200;

        this.MAX_WALK_XM = 230;
        this.MAX_RUN_XM = 320;
        this.BONUS_RUN_XM = 80;

        this.RUNNING_TUX_WIDTH = 34;
        this.TUX_WIDTH = 31.8;

        this.BACKFLIP_TIME = 2.1;

        this.WALK_SPEED = 100;

        this.MAX_CLIMB_XM = 50;
        this.MAX_CLIMB_YM = 50;

        this.WALK_ACCELERATION_X = 300;
        this.RUN_ACCELERATION_X = 400; 

        this.NORMAL_FRICTION_MULTIPLIER = 1.5;
        this.ICE_FRICTION_MULTIPLIER = 0.1;
        this.ICE_ACCELERATION_MULTIPLIER = 0.25;

        this.OVERSPEED_DECELERATION = 100;

        this.DIRECTION_LEFT = -1;
        this.DIRECTION_RIGHT = 1;

        this.HEIGHT = 80;
        this.DUCK_HEIGHT = 40;
        this.currentHeight = this.HEIGHT;

        this.BUTTJUMP_SPEED = 800;
        this.JUMP_GRACE_TIME = 250;
        this.SKID_TIME = 100;
        this.DUCKED_TUX_HEIGHT = 31.8;

        this.CLIMBING_PRESSED_TIME = 500;
        this.UNDUCK_HURT_TIME = 0.25;

        this.COYOTE_TIME = 0.1;

        this.MAX_SLIDE_ROTATING_TIME = 0.15;
        this.MIN_SLIDE_ROTATING_TIME = 0.075;

        this.BIG_TUX_HEIGHT = 62.8;
        this.JUMP_EARLY_APEX_FACTOR = 3;

        this.MAX_SLIDE_SPEED = 700.;

        this.SWIM_BOOST_SPEED = 600.;
        this.flipped = false;

        this.direction = this.DIRECTION_RIGHT;
        this.pointingTo = this.DIRECTION_RIGHT;
        this.flipDirection = false;
        this.forceDrawWalking = 0;

        this.currentDelta = 0;

        this.invincible = false;
        this.invincibleStep = 0;
        this.invincibleIndex = 0;

        this.hitFromBelowGraceTimer = new Timer();
        this.buttjumpTimer = new Timer();
        this.killTimer = new Timer();
        this.jumpButtonTimer = new Timer();
        this.fallingStartTimer = new Timer();
        this.climbingPressedTimer = new Timer();
        this.invincibleTimer = new Timer();
        this.postDamageSafetyTimer = new Timer();
        this.tempSafetyTimer = new Timer();
        this.skiddingTimer = new Timer();
        this.idleTimer = new Timer();
        this.cannotPeformActionTimer = new Timer();
        this.kickTimer = new Timer();
        this.coyoteTimer = new Timer();
        this.unduckHurtTimer = new Timer();
        this.tagTimer = new Timer();
        this.secondGrowupSoundTimer = new Timer();
        this.idleTimer = new Timer();
        this.slidingRotationTimer = new Timer();
        this.cannotPeformActionTimer = new Timer();

        this.isIntentionallySafe = false;

        this.ghostMode = false;

        this.falling = false;
        this.jumping = false;

        this.IDLE_STAGES = [
            "stand",
            "scratch",
            "idle"
        ];

        this.floorNormal = new Phaser.Math.Vector2(0, 0);

        this.INVINCIBLE_TIME = 14000;
        this.INVINCIBLE_TIME_WARNING = 2000;
        this.sparkleEveryOther = false;

        this.TIME_UNTIL_IDLE = 5000;

        this.inputEnabled = true;
        this.setInteractive();

        this.grabbedObject = null;
        this.stone = false;
        this.doesButtJump = false;
        this.particleSprites = [];
        this.particleMaxId = 0;

        //this.adjustBodyStandingRight();
        this.hasPlayedDuck = false;
        this.hasPlayedKick = false;
        this.hasPlayerJump = false;

        this.isClimbing = false;
        this.isHangingStill = false;

        this.grabbedObject = null;

        this.KICK_TIME = 300;

        this.killAt = 0;

        this.idleStages = [
            "tux-stand",
            "tux-scratch",
            "tux-idle"
        ];
        this.idleStage = 0;
        this.TIME_UNTIL_IDLE = 5000;


        this.objectName = "Tux";

        this.lastAnimationCompleted = null;

        this.on('animationcomplete', (animation, frame) => {
            this.lastAnimationCompleted = animation.key;
        });

        //When Tux climbs, he can hang with his arms at the climbing fence. This padding allows him to hang at the bottom of the climbing fence, while hanging
        //with his head below the fence. This is approximately the length of his hands.
        this.climbingTopPadding = 10;

        this.hurtFalling = false;

        this.isEnemy = false;

        this.isScheduledForRemoval = false;

        this.hasDiedBefore = false;

        this.isSwimBoosting = false;

        this.previouslySavedGravity = false;
        this.previouslyHitFromBelow = false;

        this.canSwim = true;

        this.bonus = PlayerBonus.BONUS_NONE;

        this.MAX_FIRE_BULLETS = 2;
        this.MAX_ICE_BULLETS = 2;

        this.setCollisionBoxesForAnimations();
        this.body.updateFromGameObject();
        this.collisionObject.bbox = new Rect({
            left: this.body.x,
            top: this.body.y,
            width: this.body.width,
            height: this.body.height
        });
        this.setCustomGravityIfNeeded();
    }

    isValid() {
        return true;
    }

    isSliding() {
        return false;
    }

    isSwimming() {
        return false;
    }

    isWaterJumping() {
        return false;
    }

    addBonus(type, animate) {
        // always ignore NO_BONUS
        if (type == PlayerBonus.BONUS_NONE) {
            return true;
        }
        
        // ignore GROWUP_BONUS if we're already big
        if (type == PlayerBonus.BONUS_GROWUP) {
            if (this.getBonus() != PlayerBonus.BONUS_NONE)
                return true;
        }

        return this.setBonus(type, animate);
    }

    setBonus(type, animate, pocket) {
        if (this.dying) {
            return false;
        }

        this.bonus = type;
        return true;
    }

    getBonus() {
        return this.bonus;
    }

    setCustomGravityIfNeeded() {
        var customGravity = Sector.getCurrentSector().getCustomGravity();

        if (customGravity != null) {
            this.body.setGravityX(customGravity.x ?? 0);
        }

        this.savedGravityY = (customGravity?.y ?? DEFAULT_PLAYER_GRAVITY) - GAME_GRAVITY;
        this.body.setGravityY(this.savedGravityY);
    }

    restoreGravityY() {
        if (!this.body || this.savedGravityY === undefined) return;

        const modifier = this.jumpEarlyApex ? this.JUMP_EARLY_APEX_FACTOR : 1;
        this.body.setGravityY((GAME_GRAVITY + this.savedGravityY) * modifier - GAME_GRAVITY);
    }

    getOriginalLevel() {
        return this.originalLevel;
    }
    
    getKeyController() {
        return this.scene.getKeyController();
    }

    getJumpKey() {
        return this.scene.keys['jump'];
    }

    getFireKey() {
        return this.scene.keys['fire'];
    }

    getLeftKey() {
        return this.scene.keys['left'];
    }

    getRightKey() {
        return this.scene.keys['right'];
    }

    getDuckKey() {
        return this.scene.keys['duck'];
    }

    getPauseKey() {
        return this.scene.keys['menu'];
    }

    getAccelerationX() {
        return this.body.acceleration.x;
    }

    getAccelerationY() {
        return this.body.acceleration.y;
    }

    setAccelerationX(acceleration) {
        this.body.setAccelerationX(acceleration);
    }

    setAccelerationY(acceleration) {
        this.body.setAccelerationY(acceleration);
    }

    setAcceleration(accelerationX, accelerationY) {
        this.body.setAcceleration(accelerationX, accelerationY);
    }

    getVelocityX() {
        return this.body.velocity.x;
    }

    getVelocityY() {
        return this.body.velocity.y;
    }

    setVelocity(velocityX, velocityY) {
        this.body.setVelocity(velocityX, velocityY);
    }

    setVelocityX(velocity) { 
        this.body.setVelocityX(velocity);
    }

    setVelocityY(velocity) {
        this.body.setVelocityY(velocity);
    }

    playAnimation(key) {
        this.anims.play(key, true);
    }

    playAnimationOnce(key) {
        this.anims.play(key, false);
    }

    gameover() {
        this.playAnimation('tux-gameover');
    }

    doBackflip() {
        if (!this.duck)
            return;
        if (this.crawl)
            return;
        if (!this.onGround())
            return;

        this.backflipDirection = (this.direction === this.DIRECTION_LEFT) ? 1 : -1;
        this.backflipping = true;
        this.doJump((this.getBonus() === this.BONUS_AIR) ? -720.0 : -580.0);
        SoundManager.current().play("flip", this.getPos());
        this.backflipTimer.start(this.BACKFLIP_TIME);
    }

    isActiveAndAlive() {
        return !this.isDying && !this.isDeactivated;
    }

    // Functions for Computer controlling the character!

    talk() {

    }

    isAlive() {
        return !this.isDying && !this.isDead;
    }

    turnAround() {
        this.direction = (this.direction === this.DIRECTION_RIGHT) ? this.DIRECTION_LEFT : this.DIRECTION_RIGHT;
        this.flipX = (this.direction === this.DIRECTION_RIGHT ? false : true);
    }

    walkSlowly(direction = null, speed = null) {
        if (this.killed || this.isDying || this.isDeactivated) {
            return;
        }

        direction = this.normalizeDirection(direction);

        // default speed to half walk speed
        if (speed === null || typeof speed !== 'number') {
            speed = Math.max(1, Math.floor(this.WALK_SPEED * 0.5));
        }

        // only allow walking slowly when on ground or when intended (you can adjust as needed)
        if (!this.onGround() && !this.isClimbing) {
            // still allow a small control while in air if desired
            // return;
        }

        // set facing and small bookkeeping used elsewhere
        this.direction = direction;
        this.directionSign = (direction === this.DIRECTION_RIGHT) ? 1 : -1;
        this.flipX = (this.direction === this.DIRECTION_RIGHT ? false : true);
        this.flipDirection = false;

        // apply slow movement
        this.setAccelerationX(0);
        this.setVelocityX(this.directionSign * speed);

        // make sure player shows walking animation
        this.playAnimation('tux-walk');
    }

    // End of Functions for Computer controlling the character!

    normalizeDirection(direction) {
        if (direction === null) {
            direction = this.direction;
        } else if (direction === 'left') {
            direction = this.DIRECTION_LEFT;
        } else if (direction === 'right') {
            direction = this.DIRECTION_RIGHT;
        } else if (direction !== this.DIRECTION_LEFT && direction !== this.DIRECTION_RIGHT) {
            // if a numeric sign was passed (e.g. -1/1), keep it
            direction = direction >= 0 ? this.DIRECTION_RIGHT : this.DIRECTION_LEFT;
        }

        return direction;
    }
    
    collisionSolid(hit) {
        this.handleCollisionLogic(hit);
    }

    followDownwardSlope() {
        if (this.onGround() && !this.swimming && !this.dying) {
            if (this.floorNormal.y != 0) {
                if (this.floorNormal.x * this.getVelocityX() >= 0) {
                    this.setVelocityY(Math.abs(this.getVelocityX() * this.floorNormal.x / this.floorNormal.y) + 100);
                }
            }
        }
    }

    handleCollisionLogic(hit) {
        if (hit.bottom && this.getVelocityY() >= 0) {
            // Ignore transient "standing" hits immediately after a head bump.
            // This prevents getting stuck under bouncing blocks when top/bottom
            // contacts are reported in quick succession.
            if (this.hitFromBelowGraceTimer.getTimeLeft() > 0 && this.previouslyHitFromBelow) {
                this.isOnGroundFlag = false;
                this.restoreGravityY();

                return;
            }

            // if (this.getVelocityY() > 0) {
                this.setVelocityY(0);
                this.setAccelerationY(0);
                this.body.setGravityY(0);
            //}

            if (!this.swimming) {
                this.isOnGroundFlag = true;
                this.previouslyHitFromBelow = false;
                this.hitFromBelowGraceTimer.stop();
            }

            this.floorNormal = hit.slopeNormal;
            this.followDownwardSlope();
            this.isSlideJumpingFalling = false;
            this.slideJumping = false;
        } else if (hit.top) {
            if (this.hitFromBelowGraceTimer.check()) {
                this.setVelocityY(30);
                this.setAccelerationY(0);
                this.previouslyHitFromBelow = true;
                this.hitFromBelowGraceTimer.start(this.HIT_FROM_BELOW_GRACE_TIME);
                this.isOnGroundFlag = false;
                this.restoreGravityY();
            }
        } else {
            this.restoreGravityY();
        }

        if ((hit.left || hit.right) && hit.slopeNormal.x == 0) {
            this.setVelocityX(0);
        }

        if (hit.crush) {

        } 
    }

    isBig() {
        return this.isBigFlag;
    }

    collision(other, hit) {
        var bullet = other.parent.isBullet ? other.parent : undefined;

        if (bullet && bullet.owner != "player") {
            return HitResponse.FORCE_MOVE;
        }

        var player = other.parent.isPlayer ? other.parent : undefined;

        if (player !== undefined) {
            return HitResponse.ABORT_MOVE;
        }

        if (other.parent.isBlock !== undefined && other.parent.isBlock && hit.top) {
            this.handleCollisionLogic(hit);
        }

        if (hit.left || hit.right) {
            this.tryGrab();
        }

        if (other.getGroup() == CollisionGroup.COLGROUP_TOUCHABLE) {
            var trigger = other.parent.isTrigger ? other.parent : null;

            if (trigger !== undefined && !this.isDeactivated) {
                if (this.getKeyController().pressed("UP")) {
                    trigger.event(this, TriggerBase.EVENT_ACTIVATE);
                }
            }

            return HitResponse.FORCE_MOVE;
        }

        if (hit.left || hit.right) {
            this.tryGrab();
        }

        // if (other.getGroup() == CollissionGroup.COLGROUP_TOUCHABLE) {
        //     var trigger = other;
        //     if (!this.deactivated) {
        //         if (this.getKeyController().pressed("UP"))
        //             trigger.event(this, TriggerBase.EVENT_ACTIVATE);
        //     }

        //     return FORCE_MOVE;
        // }

        var enemy = other.parent.isEnemy ? other.parent : undefined;

        if (enemy !== undefined) {
            if (this.isIntentionallySafe || this.postDamageSafetyTimer.started() || this.tempSafetyTimer.started() || this.invincibleTimer.started())
                return HitResponse.FORCE_MOVE;
            if (this.stone)
                return HitResponse.ABORT_MOVE;
            if (enemy.isFrozen() && enemy.getVelocityY() != 0) {
                this.handleCollisionLogic(hit);
            }
        }

        return HitResponse.CONTINUE;
    }

    tryGrab() {
        if (this.getKeyController().pressed('grab') && !this.grabbedObject && !(this.duck ^ this.crawl) && !this.releasedObject) {
            var pos = new Phaser.Math.Vector2(0, 0);

            if (!this.swimming && !this.waterJump) {
                if (this.direction == this.DIRECTION_LEFT) {
                    pos = new Phaser.Math.Vector2(this.getCollisionObject().getBbox().left - 5, this.getCollisionObject().getBbox().getBottom() - 16);
                } else {
                    pos = new Phaser.Math.Vector2(this.getCollisionObject().getBbox().getRight() + 5, this.getCollisionObject().getBbox().getBottom() - 16);
                }
            } else {
                pos = new Phaser.Math.Vector2(this.getCollisionObject().getBbox().left + 16 + (Math.cos(this.swimmingAngle) * 48),
                    this.getCollisionObject().getBbox().top + 16 + (Math.sin(this.swimmingAngle) * 48));
            }
        }
    }

    update(time, delta) {
        if (this.isScheduledForRemoval) {
            return;
        }

        if (this.killAt > 0) {
            this.killAt -= delta;
        }

        if (this.killed) {
            if (this.killAt <= 0) {
                this.setBonus(PlayerBonus.BONUS_NONE, true);
                this.scene.startDestroying();
                GameSession.playerDied(this.level);
                this.hasDiedBefore = true;
            }

            return;
        }

        if (this.hitFromBelowGraceTimer.started()) {
            this.hitFromBelowGraceTimer.update(time, delta);
        }

        // Rounding bug phaser, character lowers slowly without this fix!
        if (!this.isClimbing && this.onGround() && this.floorNormal.x == 0) { this.body.y = Math.floor(this.body.y); }

        this.jumpButtonTimer.update(time, delta);
        this.coyoteTimer.update(time, delta);

        if (!this.onGround()) {
            this.previouslySavedGravity = false;
        }

        this.checkBounds();
        if (this.killed) {
            return;
        }

        if (this.forceDrawWalking > 0) {
            this.forceDrawWalking -= delta;
        }

        //this.fallIfMightAlmostFallOverEdge();

        if (this.fallingStartTimer.started()) {
            this.fallingStartTimer.update(time, delta);
        }

        if (this.skiddingTimer.started()) {
            this.skiddingTimer.update(time, delta);
        }

        if (this.hitFromBelowGraceTimer.started()) {
            this.hitFromBelowGraceTimer.update(time, delta);
        }

        if (this.buttjumpTimer.started()) {
            this.buttjumpTimer.update(time, delta);
        }

        if (this.kickTimer.started()) {
            this.kickTimer.update(time, delta);
        } else {
            this.hasPlayedKick = false;
        }

        if (this.idleTimer.started()) {
            this.idleTimer.update(time, delta);
        }

        if (this.unduckHurtTimer.started()) {
            this.unduckHurtTimer.update(time, delta);
        }

        if (this.tagTimer.started()) {
            this.tagTimer.update(time, delta);
        }

        if (this.activeBubbles !== undefined && this.activeBubbles.length > 0) {
            for (let bubble of this.activeBubbles) {
                bubble.y -= delta * 40.0;
                bubble.x += Math.sin(bubble.y * 0.1) * delta * 5.0;
            }

            this.activeBubbles = this.activeBubbles.filter(bubble => {
                let bubbleBox = {
                    left: bubble.x,
                    top: bubble.y,
                    right: bubble.x + 16,
                    bottom: bubble.y + 16
                };
                let isOutOfWater = this.scene.isFreeOfTiles(bubbleBox, true, TileType.WATER);
                let hitsSolid = !this.scene.isFreeOfTiles(bubbleBox, false, TileType.SOLID);
                return !(isOutOfWater || hitsSolid);
            });
        }

        if (this.velocityOverride && new Phaser.Math.Vector2(this.getVelocityX(), this.getVelocityY()).length() < this.SWIM_BOOST_SPEED) {
            this.velocityOverride = false;
        }

        // swimming
        if (!this.ghostMode) {
            if (this.noWater) {
                if (this.swimming) {
                    this.waterJump = true;

                    if (this.getVelocityY() > -350 && this.getKeyController().hold("jump")) {
                        this.setVelocityY(-350);
                    }
                }

                this.swimming = false;
            }
            
            if ((this.onGround() || this.climbing || this.doesButtJump) && this.waterJump) {
                if (this.isBig() && !this.stone && !this.adjustHeight(this.BIG_TUX_HEIGHT)) {
                    //Force Tux's box up a little in order to not phase into floor
                    // this.adjustHeight(this.BIG_TUX_HEIGHT, 10.0);
                    this.doDuck();
                }
                else if (!this.isBig() || (this.stone && !this.growing)) {
                    this.adjustHeight(this.SMALL_TUX_HEIGHT);
                }
                this.direction = (this.getVelocityX() >= 0.0) ? this.DIRECTION_RIGHT : this.DIRECTION_LEFT;
                this.waterJump = false;
                this.swimBoosting = false;
                //this.santaHatSprite.setAngle(0.0);
            }

            this.noWater = true;

            if ((this.swimming || this.waterJump) && this.isBig()) {
                this.getBbox().setSize(this.TUX_WIDTH, this.TUX_WIDTH);
                //this.adjustHeight(this.TUX_WIDTH);
            }

            var swimHereBox = this.getBbox();
            swimHereBox.setBottom(this.getBbox().getBottom() - 16.0);
            var canSwimHere = !this.scene.isFreeOfTiles(swimHereBox, true, TileType.WATER);

            if (this.swimming) {
                if (canSwimHere) {
                    this.noWater = false;
                } else {
                    this.swimming = false;
                    this.waterJump = true;
                    if (this.getVelocityY() > -350 && this.getKeyController().hold("jump")) {
                      this.setVelocityY(-350);
                    }
                }

                if (this.bubbleTimer.check()) {
                    var beakLocalOffset = new Phaser.Math.Vector(30, 0.0);
                    var bigOffsetX = this.isBig() ? 4.0 : 0.0;

                    // Calculate the offsets based on the sprite angle
                    var offsetX = Math.cos(this.swimmingAngle) * 10.0;
                    var offsetY = Math.sin(this.swimmingAngle) * 10.0;

                    // Rotate the beak offset based on the sprite's angle
                    var rotatedBeakOffsetX = beakLocalOffset.x * Math.cos(this.swimmingAngle) - beakLocalOffset.y * Math.sin(this.swimmingAngle);
                    var rotatedBeakOffsetY = beakLocalOffset.x * Math.sin(this.swimmingAngle) + beakLocalOffset.y * Math.cos(this.swimmingAngle);

                    var playerCenter = this.getBbox().getMiddle();
                    var beakPosition;

                    // Determine direction based on the radians
                    if (Math.abs(this.swimmingAngle) > Math.PI / 2) // Facing left
                    {
                      beakPosition = playerCenter + new Phaser.Math.Vector2(rotatedBeakOffsetX - bigOffsetX * 2, rotatedBeakOffsetY);
                    }
                    else // Facing right (including straight up or down)
                    {
                      beakPosition = playerCenter + new Phaser.Math.Vector2(rotatedBeakOffsetX - 4.0 + bigOffsetX, rotatedBeakOffsetY);
                    }

                    var numBubbles = Math.floor(Math.random() * (3 - 1 + 1)) + 1;

                    for (var i = 0; i < numBubbles; ++i) {
                        var randomActionIndex = Math.floor(Math.random() * (2 - 0 + 1)) + 0;
                        var selectedAction = this.BUBBLE_ACTIONS[randomActionIndex];

                        var bubbleSprite = this.bubblesSprite.clone();
                        bubbleSprite.anims.play(selectedAction);

                        var bubblePos = new Phaser.Math.Vector2(0, 0);
                        if (Math.abs(this.m_swimming_angle) > Math.PI / 2) { // Facing left
                            bubblePos = beakPosition + new Phaser.Math.Vector2(offsetX - bigOffsetX * 2, offsetY);
                        } else { // Facing right (including straight up or down)
                            bubblePos = beakPosition + new Phaser.Math.Vector(offsetX - 4.0 + bigOffsetX, offsetY);
                        }

                        if (numBubbles > 1) {
                            var burstOffsetX = Math.random() * (5.0 - (-5.0)) + (-5.0);
                            var burstOffsetY = Math.random() * (5.0 - (-5.0)) + (-5.0);
                            bubblePos.x += burstOffsetX;
                            bubblePos.y += burstOffsetY;
                        }

                        if (bubblePos.y > -1) {
                            this.activeBubbles.push({ bubbleSprite, bubblePos });
                        }
                    }

                    // Restart the timer for the next wave of bubbles
                    this.bubbleTimer.start(0.8 + Math.random() * 0.6, false);
                }
            } else {
                if (canSwimHere && !this.climbing) {
                    if (this.stone)
                        this.stopRolling();

                    this.sliding = false;
                    this.slidejumping = false;
                    this.wasCrawlingBeforeSlide = false;
                    this.noWater = false;
                    this.waterJump = false;
                    this.swimming = true;
                    this.swimmingAngle = Math.atan2(this.getVelocityY(), this.getVelocityX());

                    if (this.isBig())
                        this.adjustHeight(this.TUX_WIDTH);

                    this.wantsButtjump = this.doesButtjump = this.backflipping = false;
                    this.direction = (this.getVelocityX() > 0) ? this.DIRECTION_LEFT : this.DIRECTION_RIGHT;
                    playSoundEffect(this.scene, "splash");
                }
            }
        }
        // end swimming

        this.handleInput(delta);

        var wallclingleft = this.getBbox();
        wallclingleft.left = wallclingleft.get_left - 8;
        this.onLeftWall = this.scene.isFreeOfStatics(wallclingleft);

        var wallclingright = this.getBbox();
        wallclingright.setRight(wallclingright.getRight() + 8);
        this.onRightWall = this.scene.isFreeOfStatics(wallclingright);

        this.canWalljump = ((this.onRightWall || this.onLeftWall) && !this.onGround() && !this.swimming && this.inWalljumpTile && !this.stone);
        if (this.canWalljump && (this.controller.hold(Control.LEFT) || this.controller.hold(Control.RIGHT)) && this.physic.getVelocityY() >= 0 && !this.controller.pressed(Control.JUMP))
        {
            this.setVelocityY(MAX_WALLCLING_YM);
            this.setAccelerationY(0);
            if (this.waterJump) {
                //this.adjustHeight(this.isBig() ? this.BIG_TUX_HEIGHT : this.SMALL_TUX_HEIGHT);
                this.waterJump = false;
                this.swimBoosting = false;
            }
            if (this.sliding) {
                //this.adjustHeight(this.isBig() ? this.BIG_TUX_HEIGHT : this.SMALL_TUX_HEIGHT);
                this.sliding = false;
                this.slidejumping = false;
            }
            //this.santahatsprite.setAngle(0.f);
        }

        this.inWalljumpTile = false;

        if (this.stone && !this.growing) {
            let f = 1.0;

            if (!isNaN(this.floorNormal.x))
            f = Math.cos(this.floorNormal.x);

            this.setAngle(this.getAngle() + this.getMovement(delta).x * 3.141592653898 / 2 / f);
        }

        this.followDownwardSlope();

        this.setCollisionBoxesForAnimations();

        this.collisionObject.bbox = new Rect({
            left: this.body.x,
            top: this.body.y,
            width: this.body.width,
            height: this.body.height
        });

        if (this.backflipping && !this.dying) {
            //prevent player from changing direction when backflipping
            this.direction = (this.backflipDirection == 1) ? this.DIRECTION_LEFT : this.DIRECTION_RIGHT;
            if (this.backflipTimer.started()) this.setVelocityX(100.0 * this.backflipDirection);
        }

        if (this.onGround()) {
            this.coyoteTimer.start(this.COYOTE_TIME * 1000 * ((this.sliding || this.stone) ? 2.0 : 1.0), false);
        }

        if (this.onGround() || Level.isInClimbingFence(this, this.scene)) {
            this.fallMode = FallMode.ON_GROUND;
            this.lastGroundY = this.y;
            this.fallingFlagStart = false;
        } else {
            if (!this.fallingFlagStart && !this.jumping) {
                this.fallingStartTimer.start(300, false);
                this.fallingFlagStart = true;
            }

            if (this.y > this.lastGroundY) {
                this.fallMode = FallMode.FALLING;
            } else if (this.fallMode === FallMode.ON_GROUND) {
                this.fallMode = FallMode.JUMPING;
            }
        }

        if (this.onGround()) {
            this.jumping = false;
            if (this.backflipping && (this.backflipTimer.getTimegone() > 0.15)) {
                this.backflipping = false;
                this.backflipDirection = 0;
                this.setVelocityX(0);
                if (!this.stone && !this.sliding) {
                    this.setAngle(0.0);
                    //m_santahatsprite->set_angle(0.0f);
                }

                // if controls are currently deactivated, we take care of standing up ourselves
                if (this.deactivated)
                    this.doStandup(false);
            }
        }

        if (this.secondGrowupSoundTimer.check()) {
            playSoundEffect(this.scene, "grow");
            this.secondGrowupSoundTimer.stop();
        }

        if (this.boost != 0) {
            let sign = Math.sign(this.boost) < 0;
            this.boost = (sign ? -1 : +1) * (Math.abs(this.boost) - delta * this.BOOST_DECREASE_RATE);
            if ((Math.sign(this.boost) < 0) != sign)
                this.boost = 0;
        }

        if (this.grabbedObject != null && !this.dying) {
            this.positionGrabbedObject();
        }

        if (this.dying)
            this.ungrabObject();

        if (!this.iceThisFrame && this.onGround())
            this.onIce = false;

        if (this.invincible) {
            this.forceUpdateSprites(this.particleSprites, time, delta);

            if (this.invincibleTimer.started) {
                this.invincibleTimer.update(time, delta);
                this.invincibleStep += delta;

                var random = Math.floor(Math.random() * 3);

                if (this.invincibleStep >= 50) {
                    if (random == 0) {
                        this.sparkleEveryOther = !this.sparkleEveryOther;

                        var sparkleKey = "";

                        if (this.invincibleTimer.getTimeLeft() > this.INVINCIBLE_TIME_WARNING) {
                            if (this.sparkleEveryOther) {
                                sparkleKey = "sparkle-medium";
                            } else {
                                sparkleKey = "sparkle-small";
                            }
                        } else {    
                            sparkleKey = "sparkle-dark";
                        }

                        var sparkle = new Sparkle({
                            id: this.particleMaxId,
                            scene: this.scene,
                            key: sparkleKey,
                            sector: Sector.getCurrentSector(),
                            player: this,
                            depth: 1000
                        });

                        this.particleSprites.push(sparkle);
                        this.particleMaxId++;
                    }
                }
            } else {
                this.invincible = false;
                this.particleMaxId = 0;
                this.particleSprites = [];
            }
        }

        if (this.growing) {
            var self = this;
            this.on('animationcomplete', (animation, frame) => {
                self.growing = false;
            });
        }

        if (this.floorNormal.y < 0 && this.crawl && !this.stone)
        {
            this.crawl = false;
            this.sliding = true;
            this.wasCrawlingBeforeSlide = true;
        }

        if (this.sliding) {
            var slidingAngle = 0.0;

            if (this.onGround()) {
                var floorAngle = 0.0;

                if (this.floorNormal.y != 0.0)
                {
                    floorAngle = Phaser.Math.RadToDeg(Math.atan2(this.floorNormal.y, this.floorNormal.x)) + 90.0;
                }

                if (this.targetSlidingAngle != floorAngle) {
                    var currentVelocity = Phaser.Math.Distance.Between(0, 0, this.getVelocityX(), this.getVelocityY());
                    var maxVelocity = 500.0;
                    var rotationTime = this.MIN_SLIDE_ROTATING_TIME + (1.0 - (Math.min(maxVelocity, currentVelocity) / maxVelocity)) * (this.MAX_SLIDE_ROTATING_TIME - this.MIN_SLIDE_ROTATING_TIME);
                    this.lastSlidingAngle = this.currentSlidingAngle;
                    this.targetSlidingAngle = floorAngle;
                    this.slidingRotationTimer.start(rotationTime);
                }

                if (this.slidingRotationTimer.started()) {
                    var progress = this.slidingRotationTimer.getTimeGone() / this.slidingRotationTimer.getPeriod();
                    var angleDifference = this.targetSlidingAngle - this.lastSlidingAngle;

                    slidingAngle = this.currentSlidingAngle = this.lastSlidingAngle + (angleDifference * progress);
                } else {
                    slidingAngle = this.lastSlidingAngle = floorAngle;
                }
            } else {
                if (!this.jumping && !this.isSlidejumpFalling) {
                    slidingAngle = Phaser.Math.RadToDeg(Math.atan2(this.getVelocityY(), this.getVelocityX()));
                    if (this.getVelocityX() < 0.0)
                    {
                        slidingAngle -= 180.0;
                    }
                    this.targetSlidingAngle = this.currentSlidingAngle = slidingAngle;
                } else {
                    // Do not rotate while slidejump animation is displayed
                    slidingAngle = 0.0;
                }
            }
            this.setAngle(slidingAngle);

            //if you stop holding down when sliding, then it stops.
            //or, stop sliding if you come to a stop and are not on a slope.
            if (!this.getKeyController().hold("down")) {
                this.sliding = false;
                this.slidejumping = false;

                this.doStandUp(false);
            } else if (this.floorNormal.y == 0.0 && Math.abs(this.getVelocityX()) <= 1.0) {
                if (this.isBig() || this.growing)
                    this.crawl = true;
                this.sliding = false;
                this.slidejumping = false;
            }
        }

        if (this.sliding || this.stone) {
            let sidebrickbox = this.getBbox().grown(-1);
            sidebrickbox.left = this.getBbox().get_left() + (this.direction == this.DIRECTION_LEFT ? -12 : 1);
            sidebrickbox.set_right(this.getBbox().get_right() + (this.direction == this.DIRECTION_RIGHT ? 12 : -1));

            for (let brick of Sector.get().get_objects_by_type(Brick)) {
                if (sidebrickbox.overlaps(brick.getBbox()) && (this.stone || (this.sliding && brick.type != "heavy-brick")) &&
                    Math.abs(this.getVelocityX()) >= 150) {
                    brick.tryBreak(this, this.isBig());
                }
            }
        }

        if (this.doesButtjump || (this.stone && this.getVelocityY() > 30 && !this.coyoteTimer.started())) {
            let downbox = this.getBbox().grown(-1);
            downbox.top = this.getBbox().getBottom();
            downbox.bottom = downbox.getBottom() + 16;
            for (let brick of this.scene.bricks) {
                // stoneform breaks through any kind of bricks
                if (downbox.overlaps(brick.getBbox()) && (this.stone || brick.type != "heavy-brick"))
                    brick.tryBreak(this, this.isBig());
            }
            for (let enemy of this.scene.enemies) {
                if (downbox.overlaps(enemy.getBbox()) && enemy.isSnipable() && !enemy.isGrabbed())
                    enemy.killFall();
            }
        }

        if (this.stone && this.physic.getVelocityY() < 30) {
            let topbox = this.getBbox().grown(-1);
            topbox.top = this.getBbox().get_top() - 16;
            for (let brick of this.scene.bricks) {
                if (topbox.overlaps(brick.getBbox()))
                    brick.tryBreak(this, this.isBig());
            }
        }

        var launchbox = new Rect(this.getBbox());
        launchbox.setBottom(this.getBbox().getBottom() - 8);
        launchbox.left = this.getBbox().left + (this.direction == this.DIRECTION_LEFT ? -32 : 33);
        launchbox.setRight(this.getBbox().getRight() + (this.direction == this.DIRECTION_RIGHT ? 32 : -33));
        if (this.sliding && this.onGround() && this.floorNormal.y != 0 && this.floorNormal.x * this.physic.getVelocityX() < 0 &&
            this.scene.isFreeOfStatics(launchbox) && !this.slidejumping) {
            this.slidejumping = true;
            this.physic.setVelocityY(new Phaser.Math.Vector2(this.getVelocityX(), this.getVelocityY()).length() * Math.abs(this.floorNormal.x));
        } else if (this.sliding && this.onGround()) {
            this.slidejumping = false;
        }

        this.iceThisFrame = false;
        this.wasOnGroundForCollision = this.onGround();
        this.isOnGroundFlag = false;

        if (this.wasHurt > 0 && !this.invincible) {
            if (this.cannotPeformActionTimer.started()) {
                this.cannotPeformActionTimer.update(time, delta);
            }

            this.wasHurt -= delta;
            this.hurtStep += delta;

            if (this.hurtStep > 50) {
                this.damagedToggle = !this.damagedToggle;
                this.hurtStep = 0;
            }
            
            this.alpha = this.damagedToggle ? 0.3 : 1;
        }

        if (this.cannotPeformActionTimer.check() && (this.isClimbing || this.onGround())) {
            this.hurtFalling = false;
        }

        this.resetHurtIfNeeded();

        if (this.jumping && (this.onGround())) {
            this.jumping = false;
            this.canJump = true;
            this.jumpButtonTimer.start(this.JUMP_GRACE_TIME);
        }
    }

    slide() {
        if (this.swimming || this.waterJump || this.stone) {
            this.sliding = false;
            this.wasCrawlingBeforeSlide = false;
            return;
        }

        this.sliding = true;

        if (this.onGround()) {
            if (this.getVelocityX() > 0.) {
                this.direction = this.DIRECTION_RIGHT;
            } else if (this.getVelocityX() < 0.) {
                this.direction = this.DIRECTION_LEFT;
            }
        }

        //pre_slide helps us detect the ground where Tux is about to slide on because sometimes on_ground() doesn't work or isn't relevant
        var preSlideBox = this.getBbox();
        var fastFallSpeed = this.getVelocityY() <= 400. ? 0.: this.getVelocityY() * 0.03;
        preSlideBox.setBottom(this.getBbox().getBottom() + fastFallSpeed + 16.);
        var preSlide = !this.scene.isFreeOfStatics(preSlideBox);

        if (Math.abs(this.getVelocityX()) > this.MAX_SLIDE_SPEED) {
            this.setAccelerationX(-this.getVelocityX());
        } else {
            if (!preSlide) {
                this.setAccelerationX(0.);
            } else {
                //handle adding acceleration from falling down
                if (this.sliding && !this.onGround() && this.floorNormal.x * this.getVelocityX() <= 0. && this.getVelocityY() > 0.) {
                    //less max momentum when getting it on flat surfaces
                    if (Math.abs(this.getVelocityX()) + (Math.abs(this.getVelocityY()) * 0.2) <= this.MAX_FALL_SLIDE_SPEED) {
                        this.setVelocityX(this.getVelocityX() + (Math.abs(this.getVelocityY()) * (this.direction == this.DIRECTION_LEFT ? -0.125 : 0.125)));
                    } else {
                        this.setVelocityX(this.MAX_FALL_SLIDE_SPEED * (this.direction == this.DIRECTION_LEFT ? -1. : 1.));
                    }
                }

                //handle adding acceleration from sliding down, removing it from reaching floor or an incline
                if (this.floorNormal.y == 0. && this.canJump)
                {
                    if (!this.slidejumping && !this.jumping) {
                        this.applyFriction();
                    }
                } else {
                    if (this.floorNormal.x > 0.) {
                        this.setAccelerationX((this.direction == this.DIRECTION_LEFT ? this.UP_SLIDE_ACCEL : this.DOWN_SLIDE_ACCEL) * Math.abs(this.floorNormal.x));
                    }

                    if (this.floorNormal.x < 0.) {
                        this.setAccelerationX((this.direction == this.DIRECTION_RIGHT ? -this.UP_SLIDE_ACCEL : -this.DOWN_SLIDE_ACCEL) * Math.abs(this.floorNormal.x));
                    }
                }

                // passed on from handle_collision_logic(), we'll give the player an
                // initial speed boost if they slide
                if (this.doesButtjump) {
                    // ...but not if we're already moving a bit
                    if (Math.abs(this.getVelocityX()) < 267.)
                    this.setVelocityX((this.floorNormal.x > 0 ? 1 : -1) * (this.MAX_SLIDE_SPEED / 3.));
                    this.doesButtjump = false;
                    this.buttjumpStomp = false;
                }
            }
        }
    }

    adjustHeight(newHeight, bottomOffset = 0) {
        const bbox = this.getBbox();
        const bbox2 = new Rect({
            left: bbox.left,
            top: bbox.getBottom() - newHeight - bottomOffset,
            width: bbox.getWidth(),
            height: newHeight
        });

        if (newHeight > bbox.getHeight() && !this.scene.isFreeOfStatics(bbox2, this, true)) {
            return false;
        }

        this.body.y += this.body.height - newHeight - bottomOffset;
        this.body.setSize(this.body.sourceWidth, newHeight, false);
        this.collisionObject.bbox = bbox2;
        return true;
    }

    setCollisionBoxesForAnimations() {
        const animation = this.getCurrentAnimationKey();
        const frame = this.frame.name;
        let hitbox = [16, 14, 32, 64];

        if (this.duck && !this.crawl) {
            hitbox = [16, 45, 32, 32];
        } else if (this.crawl || animation === 'tux-crawl' || animation === 'tux-slide') {
            hitbox = [32, 46, 64, 32];
        } else if (animation === 'tux-run') {
            hitbox = [this.direction === this.DIRECTION_LEFT ? 20 : 18, 14, 32, 64];
        } else if (animation === 'tux-climb' || animation === 'tux-climb-hang') {
            hitbox = [16, 16, 32, 64];
        } else if (animation === 'tux-backflip' || animation === 'tux-slidejump') {
            hitbox = [19, 28, 32, 32];
        } else if (animation === 'tux-buttjump' || animation === 'tux-stomp') {
            hitbox = [16, 14, 32, 46];
        } else if (animation === 'tux-float' || animation === 'tux-swim' || animation === 'tux-swimboost' || animation === 'tux-swimjump') {
            hitbox = [32, 15, 64, 32];
        } else if (animation === 'tux-walljump') {
            hitbox = [this.direction === this.DIRECTION_LEFT ? 8 : 24, 14, 32, 64];
        } else if (animation === 'tux-gameover') {
            hitbox = [18, 6, 32, 32];
        }

        let [offsetX, offsetY, width, height] = hitbox;
        if (frame === 'stand-0.png') {
            offsetX -= this.direction === this.DIRECTION_LEFT ? 8 : 11;
        } else if (frame === 'jump-0.png') {
            offsetX -= this.direction === this.DIRECTION_LEFT ? 0 : 4;
            offsetY -= 8;
        }

        const body = this.body;
        if (this.collisionObject.bbox.width > 0) {
            const candidate = new Rect({
                left: body.x + (body.width - width) / 2,
                top: body.y + body.height - height,
                width: width,
                height: height
            });
            if ((width > body.width || height > body.height) && !this.scene.isFreeOfStatics(candidate, this, true)) {
                return;
            }

            const transform = body.transform;
            this.x += transform.scaleX * (body.offset.x - transform.displayOriginX) - this.scaleX * (offsetX - this.displayOriginX);
            this.y += transform.scaleY * (body.offset.y - transform.displayOriginY) - this.scaleY * (offsetY - this.displayOriginY);
            body.x = candidate.left;
            body.y = candidate.top;
        }
        body.setSize(width, height, false);
        body.setOffset(offsetX, offsetY);
        // if (this.texture.key == "tux" && this.frame.name == "skid-0.png") {
        //     this.adjustBody(64, 63, 1, 14);
        // } else if (this.anims.getName() == 'tux-stand') {
        //     this.adjustBodyStanding();
        // } else if (this.anims.getName() == 'tux-walk') {
        //     let textureKey = this.anims.currentFrame.textureFrame;

        //     switch (textureKey) {
        //         case "walk-0.png":
        //             this.adjustBody(52, 65, 7, 14);
        //             break;
        //         case "walk-1.png":
        //             this.adjustBody(53, 66, 7, 12);
        //             break;
        //         case "walk-2.png":
        //             this.adjustBody(53, 60, 7, 18);
        //             break;
        //         case "walk-3.png":
        //             this.adjustBody(39, 63, 11, 15);
        //             break;
        //         case "walk-4.png":
        //             this.adjustBody(47, 65, 10, 13);
        //             break;
        //         case "walk-5.png":
        //             this.adjustBody(51, 65, 10, 13);
        //             break;
        //         case "walk-6.png":
        //             this.adjustBody(50, 60, 10, 18);
        //             break;
        //         case "walk-7.png":
        //             this.adjustBody(41, 64, 12, 15);
        //             break;
        //         default:
        //             console.log("Error: invalid texture in tux-walk!");
        //             break;
        //     }
        // } else if (this.anims.getName() == 'tux-run') {
        //     let textureKey = this.anims.currentFrame.textureFrame;

        //     if (this.direction == this.DIRECTION_RIGHT) {
        //         switch (textureKey) {
        //             case "run-0.png":
        //             case "run-1.png":
        //                 this.adjustBody(62, 64, 7, 12);
        //                 break;
        //             case "run-2.png":
        //                 this.adjustBody(67, 61, 3, 15);
        //                 break;
        //             case "run-3.png":
        //                 this.adjustBody(60, 58, 5, 18);
        //                 break;
        //             case "run-4.png":
        //             case "run-5.png":
        //                 this.adjustBody(60, 63, 5, 13);
        //                 break;
        //             case "run-6.png":
        //                 this.adjustBody(66, 61, 3, 15);
        //                 break;
        //             case "run-7.png":
        //                 this.adjustBody(60, 58, 5, 18);
        //                 break;
        //             default:
        //                 console.log("Error: invalid texture in tux-run!");
        //                 break;
        //         }
        //    }
        // } else if (this.anims.getName() == 'tux-jump') {
        //     let textureKey = this.anims.currentFrame.textureFrame;

        //     if (this.direction == this.DIRECTION_RIGHT) {
        //         switch (textureKey) {
        //             case "jump-0.png":
        //                 this.adjustBody(59, 70, 1, 0);
        //                 break;
        //             case "jump-1.png":
        //             case "jump-2.png":
        //                 this.adjustBody(62, 77, 1, 0);
        //                 break;
        //             default:
        //                 console.log("Error: invalid texture in tux-jump!");
        //         }

        //     } else {

        //     }
        // } else if (this.anims.getName() == 'tux-fall') {
        //     if (this.direction == this.DIRECTION_RIGHT) {
        //         this.adjustBody(62, 77, 1, 0);
        //     }
        // } else if (this.anims.getName() == 'tux-kick') {
        //     let textureKey = this.anims.currentFrame.textureFrame;

        //     if (textureKey == "kick-0.png") {
        //         if (this.direction == this.DIRECTION_RIGHT) {
        //             this.adjustBody(42, 57, 10, 20);
        //         } else {

        //         }

        //     } else if (textureKey == "kick-1.png") {
        //         this.adjustBody(43, 46, 11, 31);
        //     } else if (textureKey == "kick-2.png") {
        //         this.adjustBody(50, 31, 8, 46);
        //     } else if (textureKey == "kick-3.png") {
        //         this.adjustBody(46, 36, 8, 41);
        //     } else if (textureKey == "kick-4.png") {
        //         this.adjustBody(46, 36, 8, 41);
        //     }
        // } else if (this.anims.getName() == 'tux-duck') {
        //     let textureKey = this.anims.currentFrame.textureFrame;

        //     if (textureKey == "duck-0.png") {
        //         this.adjustBody(43, 57, 11, 20);
        //     } else if (textureKey == "duck-1.png") {
        //         this.adjustBody(43, 46, 11, 31);
        //     } else if (textureKey == "duck-2.png") {
        //         this.adjustBody(50, 31, 8, 46);
        //     } else if (textureKey == "duck-3.png") {
        //         this.adjustBody(46, 36, 8, 41);
        //     } else if (textureKey == "duck-4.png") {
        //         this.adjustBody(46, 36, 8, 41);
        //     }
        // }
    }

    forceUpdateSprites(sprites, time, delta) {
        if (sprites != null) {
            for (var i = 0; i < sprites.length; i++) {
                var sprite = sprites[i];

                if (sprite != null) {
                    sprite.update(time, delta);
                }
            }
        }
    }

    checkBounds() {
        /* Keep tux in sector bounds: */
        if (this.body.x < 0) {
            // Lock Tux to the size of the level, so that he doesn't fall off
            // the left side
            this.body.x = 0; // half of 32
        }

        if (this.body.right > Sector.getCurrentSectorWidth()) {
            // Lock Tux to the size of the level, so that he doesn't fall off
            // the right side
            this.body.x = Sector.getCurrentSectorWidth() - this.body.width / 2;
        }
            
        // If Tux is swimming, don't allow him to go below the sector
        if (this.swimming && !this.ghostMode && this.isAlive() && this.body.y > Sector.getCurrentSectorHeight()) {
            this.body.y = Sector.getCurrentSectorHeight() - this.body.height;
        }

        /* fallen out of the level? */
        if ((this.body.y > Sector.getCurrentSectorHeight()) && !this.ghostMode && !this.tempSafetyTimer.started()) {
            this.die();
        }
    }

    removeParticle(particle) {
        var index = particle.id;
        this.particleSprites[index] = null;
    }
    
    resetHurtIfNeeded() {
        if (this.wasHurt <= 0 || this.invincible) {
            this.resetHurt();
        }
    }

    bounce(enemy) {
        if (!(this.getBonus() == PlayerBonus.BONUS_AIR))
            this.setVelocityY(this.keyController.hold(Control.JUMP) ? -520.0 : -300.0);
        else {
            this.setVelocityY(this.keyController.hold(Control.JUMP) ? -580.0 : -340.0);
        }
    }

    kill(completely) {
        if (this.dying || this.isDeactivated || this.isWinning) {
            return;
        }

        if (!completely && (this.isIntentionallySafe || this.postDamageSafetyTimer.started() || this.tempSafetyTimer.started() || this.invincibleTimer.started())) {
            return;
        }

        if (this.isClimbing) { }

        this.setVelocityX(0);
        this.boost = 0;

        this.setAngle(0);

        if (!completely) {
            //play sound hurt
            this.resetAction = true;

            this.hurt();
        } else {
            //play sound killed

            this.die();
        }
    }

    resetHurt() {
        this.alpha = 1;
        this.hurtStep = 0;
    }

    die() {
        if (this.killed) { return; }

        playSoundEffect(this.scene, "tux-killed");
        this.body.setAllowGravity(true);
        this.scene.cameras.main.setLerp(0, 0);
        this.scene.setHealthBar(0);
        this.killed = true;
        this.killAt = 3000;
        this.alpha = 1;
        this.playAnimation("tux-gameover");
        this.setVelocityX(0);
        this.setVelocityY(-550);
        this.setAccelerationX(0);
        this.isDying = true;
        this.duck = this.crawl = false;
        this.setGroup(CollisionGroup.COLGROUP_DISABLED);

        this.scene.isFirstPlay = false;
    }

    isDead() {
        return this.killed;
    }

    doDuck() {
        if (this.duck) {
            return;
        } 

        if (!this.isBig()) {
            return;
        }

        if (this.sliding && this.scene.isFreeOfStatics(new Rect(this.getBbox().left, this.getBbox().top - 32,
            this.getBbox().getRight(), this.getBbox().getBottom()))) {
            return;
        }

        if (!this.swimming && !this.water_jump && this.getVelocityY() != 0) {
            return;
        }
            
        if (!this.onGround()) {
            return;
        }
            
        if (this.doesButtjump) {
            return;
        }

        if (this.adjustHeight(this.DUCKED_TUX_HEIGHT)) {
            this.duck = true;
            this.growing = false;
            this.unduckHurtTimer.stop();
        } else {
            // FIXME: what now?
        }
    }

    onGround() {
        return this.isOnGroundFlag;
    }

    onObject() {
        var isOnObject = false;

        if (this.onTopOfBlock()) {
            isOnObject = true;
        } else if (this.onTopOfEnemy()) {
            isOnObject = true;
        }

        return isOnObject;
    }

    slightlyAboveObject() {
        var tileBelowX = this.body.x;
        var bottomY = this.body.bottom - 5;
        var tileBelowY = bottomY + 32;

        return Level.isFreeOfObjects(tileBelowX, tileBelowY, this.scene);
    }

    onTopOfBlock() {
        var isOnTopOfBlock = false;
        var playerY = Math.floor(this.y / 32);

        //Array.from(this.level.blockGroup.children.entries).forEach(
        //    (block) => {
        //        var blockY = Math.floor(block.y / 32);

        //        if (this.x >= block.x - 20 && this.x <= block.x + 20 && playerY == blockY - 2) {
        //            isOnTopOfBlock = true;
                    
        //            return;
        //        }
        //    }
        //);

        return isOnTopOfBlock;
    }

    onTopOfEnemy() {
        var isonTopOfEnemy = false;

        Array.from(this.scene.enemyGroup.children.entries).forEach(
            (enemy) => {
                if (enemy.enemyType == "krosh") {
                    if (this.x >= enemy.x - (enemy.width / 2) && this.x <= enemy.x + (enemy.width / 2) //128 40 //enemy still in air, so player moves left and right!!!
                        && this.y >= enemy.y - 111 && this.y <= enemy.y - 109) {
                        isonTopOfEnemy = true;
                        return;
                    }
                }
            }
        );

        return isonTopOfEnemy;
    }

    

    doStandUp(forceStandup) {
        if (forceStandup === undefined) {
            forceStandup = true;
        }

        if (!this.duck || !this.isBig() || this.backflipping || this.stone) {
            this.crawl = false;
            return;
        }

        var bbox = this.getBbox();
        var newHeight = this.swimming ? this.TUX_WIDTH : 64;
        var newBbox = new Rect({ left: bbox.left, top: bbox.getBottom() - newHeight, width: bbox.getWidth(), height: newHeight });
        if (!this.scene.isFreeOfMovingStatics(newBbox, this, true) && !forceStandup)
        {
            this.crawl = true;
            return;
        }

        if (this.adjustHeight(newHeight)) {
            this.duck = false;
            this.crawl = false;
            this.unduckHurtTimer.stop();
        } else if (forceStandup) {
            // if timer is not already running, start it.
            if (this.unduckHurtTimer.getPeriod() == 0) {
                this.unduckHurtTimer.start(this.UNDUCK_HURT_TIME);
            }
            else if (this.unduckHurtTimer.check()) {
                this.kill(false);
            }
        }
    }

    handleInput(delta) {
        if (this.unControllable !== undefined && this.unControllable) { return; }

        this.handleInputClimbing(delta);

        if (this.isClimbing) {
            return;
        }

        if (!this.hasMoved && (this.getKeyController().hold("left") || this.getKeyController().hold("right"))) {
            this.hasMoved = true;
            this.tagTimer.start(1000);
        }

        if (this.ghostMode) {
            this.handleInputGhost();
            return;
        }
        if (this.isClimbing) {
            this.handleInputClimbing();
            return;
        }
        if (this.stone) {
            this.handleInputRolling();
            return;
        }
        if (this.swimming) {
            this.handleInputSwimming();
        } else {
            if (this.waterJump) {
                this.swim(0, 0, 0);
            }
        }

        if (!this.swimming) {
            if (!this.waterJump && !this.backflipping && !this.sliding) {
                this.setAngle(0);
                //this.santahatsprite.set_angle(0);
            }

            if (!this.jumpEarlyApex) {
                this.setGravityModifier(1.0);

            }
            else {
                this.setGravityModifier(this.JUMP_EARLY_APEX_FACTOR);
            }
        }

        /* Peeking */
        if (!this.getKeyController().hold("peek-left") && !this.getKeyController().hold("peek-right"))
            this.peekingX = this.DIRECTION_AUTO;
        if (!this.getKeyController().hold("peek-up") && !this.getKeyController().hold("peek-down"))
            this.peekingY = this.DIRECTION_AUTO;

        if (this.getKeyController().pressed("peek-left"))
            this.peekingX = this.DIRECTION_LEFT;
        else if (this.getKeyController().pressed("peek-right"))
            this.peekingX = this.DIRECTION_RIGHT;

        if (this.getKeyController().pressed("peek-up"))
            this.peekingY = this.DIRECTION_UP;
        else if (this.getKeyController().pressed("peek-down"))
            this.peekingY = this.DIRECTION_DOWN;

        /* Handle horizontal movement: */
        if (!this.backflipping && !this.stone && !this.swimming && !this.sliding) this.handleHorizontalInput();

        /* Jump/jumping? */
        if (this.onGround())
            this.canJump = true;

        /* Handle vertical movement: */
        if (!this.stone && !this.swimming) this.handleVerticalInput();

        /* grabbing */
        var justGrabbed = this.tryGrab();

        /* Shoot! */
        if (this.getKeyController().pressed("fire") && (this.getBonus() == PlayerBonus.BONUS_FIRE || this.getBonus() == PlayerBonus.BONUS_ICE) && !justGrabbed) {
            const activeBullets = (this.scene.bullets || []).filter(bullet => bullet.player === this).length;
            if ((this.getBonus() == PlayerBonus.BONUS_FIRE && activeBullets < this.MAX_FIRE_BULLETS) ||
                (this.getBonus() == PlayerBonus.BONUS_ICE && activeBullets < this.MAX_ICE_BULLETS)) {
                var x = this.body.x + this.body.width / 2, y = this.body.y + this.body.height / 4;

                var swimDirection = ((Math.abs(this.swimmingAngle) <= Math.PI / 2)
                    || (this.waterJump && Math.abs(this.getVelocityX()) < 10)) ? this.DIRECTION_RIGHT : this.DIRECTION_LEFT;
                if (this.swimming || this.waterJump) {
                    this.direction = swimDirection;
                }
                this.scene.addBullet(x, y,
                    (this.swimming || this.waterJump) ?
                        (new Phaser.Math.Vector2(Math.cos(this.swimmingAngle), Math.sin(this.swimmingAngle)).scale(600).add(this.getVelocity())) :
                        (new Phaser.Math.Vector2(((this.direction == this.DIRECTION_RIGHT ? 600 : -600) + this.getVelocityX()), 0)),
                    this.direction, this.getBonus(), this, !this.swimming);
                playSoundEffect(this.scene, "shoot");
            }
        }

        /* Turn to Stone */
        if (this.getKeyController().hold("down") && !this.doesButtjump && this.coyoteTimer.started() && !this.swimming && (Math.abs(this.getVelocityX()) > 150) && this.getBonus() == this.BONUS_EARTH && !this.growing) {
            this.setGravityModifier(1.0); // Undo jump_early_apex
            this.adjustHeight(this.TUX_WIDTH);
            this.stone = true;
            this.swimming = false;
            this.sliding = false;
            this.wasCrawlingBeforeSlide = false;
            this.crawl = false;
            this.duck = false;
        }

        if (this.stone)
            this.applyFriction();
        /* Duck or Standup! */
        if (((this.getKeyController().pressed("down") && !this.growing && !this.stone) || ((this.duck || this.wantsButtjump || this.crawl) && this.getKeyController().hold("down"))) &&
            !this.swimming && !this.sliding && !this.stone && !this.growing) {
            this.doDuck();
        } else if (!this.sliding && !this.growing) {
            this.doStandUp(false);
        }

        /* Drop grabbed object when releasing the Action button on keyboard or gamepad, and on the second button press when using touchscreen */
        if ((this.getKeyController().isTouchscreen() ? this.getKeyController().pressed("action") : !this.getKeyController().hold("action")) &&
            this.grabbedObject && !justGrabbed) {
            var movingObject = this.grabbedObject.isMovingObject ? this.grabbedObject : null;

            if (movingObject) {
                // move the grabbed object a bit away from tux
                var grabbedBbox = movingObject.getBbox();
                var dest_ = new Rect();

                if (this.swimming || this.waterJump) {
                    dest_.setBottom(this.getBbox().getBottom() + (Math.sin(this.swimmingAngle) * 32));
                    dest_.top = dest_.getBottom() - grabbedBbox.getHeight();
                    dest_.left = this.getBbox().left + (Math.cos(this.swimmingAngle) * 32);
                    dest_.setRight(dest_.left + grabbedBbox.getWidth());
                } else {
                    playerHeadClearBox = this.getBbox().grown(-2);
                    playerHeadClearBox.top = this.getBbox().top - 2;
                    if ((this.isBig() && !this.duck) || this.scene.isFreeOfStatics(playerHeadClearBox, movingObject, true)) {
                        dest_.setBottom(this.getBbox().top + this.getBbox().getHeight() * 0.66666);
                    } else {
                        dest_.setBottom(this.getBbox().getBottom() + 2);
                    }
                    dest_.top = dest_.getBottom() - grabbedBbox.getHeight();

                    if (this.direction == this.DIRECTION_LEFT) {
                        dest_.setRight(this.getBbox().left - 1);
                        dest_.left = dest_.getRight() - grabbedBbox.getWidth();
                    } else {
                        dest_.left = this.getBbox().getRight() + 1;
                        dest_.setRight(dest_.left + grabbedBbox.getWidth());
                    }
                }

                if (this.scene.isFreeOfTiles(dest_, true) &&
                    this.scene.isFreeOfStatics(dest_, movingObject, true)) {
                    movingObject.x = dest_.left;
                    movingObject.y = dest_.top;
                    if (this.getKeyController.hold("up")) {
                        this.grabbedObject.ungrab(this, this.DIRECTION_UP);
                    } else if (this.getKeyController.hold("down")) {
                        this.grabbedObject.ungrab(this, this.DIRECTION_DOWN);
                    } else if (this.swimming || this.waterJump) {
                        this.grabbedObject.ungrab(this, Math.abs(this.swimmingAngle) <= Math.PI / 2 ? this.DIRECTION_RIGHT : this.DIRECTION_LEFT);
                    } else {
                        this.grabbedObject.ungrab(this, this.direction);
                    }
                    //movingObject.del_remove_listener(this.grabbedObjectRemoveListener.get());
                    this.grabbedObject = null;
                    this.releasedObject = true;
                }
            }
        }   

        if (!this.getKeyController().hold("action") && this.releasedObject) {
            this.releasedObject = false;
        }

        /* stop backflipping at will */
        if (this.backflipping && (!this.getKeyController().hold("jump") && !this.backflipTimer.started())) {
            this.stopBackflipping();
        }

        if (this.sliding) {
            this.adjustHeight(this.DUCKED_TUX_HEIGHT);
            this.slide();
        } else if (!this.sliding && (this.coyoteTimer.started()) && !(this.skiddingTimer.started()) &&
            (this.floorNormal.y != 0 || (this.getKeyController().hold("left") || this.getKeyController().hold("right")))
            && this.getKeyController().pressed("down") && Math.abs(this.getVelocityX()) > 1.0 &&
                this.getBonus() != PlayerBonus.BONUS_EARTH) {
            this.sidewaysPush(this.direction == this.DIRECTION_LEFT ? -100.0 : 100.0);
            this.adjustHeight(this.DUCKED_TUX_HEIGHT);
            this.slide();
        }
    }

    handleInputSwimming() {
        var pointx = parseFloat(this.getKeyController().hold("right")) - parseFloat(this.getKeyController().hold("left")),
            pointy = parseFloat(this.getKeyController().hold("down")) - parseFloat(this.getKeyController().hold("up"));

        var boost = this.getKeyController().hold("jump");

        this.swim(pointx, pointy, boost);
    }

    swim(pointx, pointy, boost) {
        if (this.swimming)
            this.setGravityModifier(.0);

        // Angle
        var isAngDefined = (pointx != 0) || (pointy != 0);
        var pointedAngle = Math.atan2(pointy, pointx);
        var delta = 0;

        if (isAngDefined) {
            delta = pointedAngle - this.swimmingAngle;

            if (Math.abs(delta) > Math.PI)
            delta += delta > 0 ? -Math.TAU: Math.TAU;

            var epsilon = (boost ? this.TURN_MAGNITUDE : this.TURN_MAGNITUDE_BOOST) * delta;
            this.swimmingAngle += epsilon;

            if (this.swimmingAngle > Math.PI)
            this.swimmingAngle -= Math.TAU;

            if (this.swimmingAngle <= -Math.PI)
            this.swimmingAngle += Math.TAU;
        }

        var vx = this.getVelocityX();
        var vy = this.getVelocityY();

        if (this.swimming && !this.waterJump) {
            if (isAngDefined && Math.abs(delta) < 0.01)
                this.swimmingAngle = pointedAngle;

            this.mSwimmingAccelModifier = isAngDefined ? 600 : 0.;
            var swimmingDirection = new Phaser.Math.Vector2();
            swimmingDirection.setToPolar(pointedAngle, this.mSwimmingAccelModifier);

            this.setAccelerationX((swimmingDirection.x - 1.0 * vx) * 2.);
            this.setAccelerationY((swimmingDirection.y - 1.0 * vy) * 2.);

            // Limit speed, if you go above this speed your acceleration is set to opposite (?)
            if (this.getVelocity().length() > SWIM_SPEED)
            {
                this.setAcceleration(-vx, -vy);   // Was too lazy to set it properly ~~zwatotem
            }

            // Natural friction
            if (!isAngDefined) {
                this.setAcceleration(-3. * vx, -3. * vy);
            }

            //not boosting? let's slow this penguin down!!!
            if (!boost && isAngDefined && this.getVelocity().length() > (SWIM_SPEED + 10.))
            {
                this.setAcceleration(-5. * vx, -5. * vy);
            }

            // Snapping to prevent unwanted floating
            if (!isAngDefined && new Phaser.Math.Vector2(vx, vy).length() < 100.)
            {
                vx = 0;
                vy = 0;
            }

            // Turbo, using pointsign
            var minboostspeed = 100.;

            if (boost && new Phaser.Math.Vector2(vx, vy).length() > minboostspeed)
            {
                if (new Phaser.Math.Vector2(vx, vy).length() < SWIM_BOOST_SPEED)
                {
                    m_swimboosting = true;
                    if (isAngDefined) {
                        vx += SWIM_TO_BOOST_ACCEL * pointx;
                        vy += SWIM_TO_BOOST_ACCEL * pointy;
                    }
                } else {
                    //cap on boosting
                    this.setAcceleration(-vx, -vy);
                }
                this.setVelocity(vx, vy);
            } else {
                if (new Phaser.Math.Vector2(vx, vy).length() < (SWIM_SPEED + 10.)) {
                    this.swimboosting = false;
                }
            }
        }

        if (this.waterJump && !this.swimming) {
            this.swimmingAngle = Math.atan2(vy, vx);
        }

        // snap angle dir when water jumping to avoid crazy spinning graphics...
        if (this.waterJump && !this.swimming && Math.abs(this.getVelocityX()) < 10.) {
            this.sprite.setAngle(MathTux.toDegrees(this.swimmingAngle));
            //this.santahatSprite.setAngle(math::degrees(this.swimmingAngle));
        } else {
            // otherwise angle the sprite normally
            var angle = (Math.abs(this.swimmingAngle) <= Math.PI / 2) ?
            MathTux.toDegrees(this.swimmingAngle) :
            MathTux.toDegrees(Math.PI + this.swimmingAngle);

            this.setAngle(angle);
            //this.santahatSprite.setAngle(angle);

            //Force the speed to point in the direction Tux is going unless Tux is being pushed by something else
            if (this.swimming && !this.waterJump && boost && this.boost == 0. && !this.velocityOverride) {
                this.setVelocity(Math.atan(this.getVelocity(), this.swimmingAngle));
            }
        }
    }

    handleInputClimbing(delta) {
        if (this.climbingPressedTimer.started()) {
            this.climbingPressedTimer.update(time, delta);
        }

        //We did not get hurt!
        if (this.cannotPeformActionTimer.check()) {
            if (!this.isClimbing) {
                if (this.wantsToClimb()) {
                    this.startClimbing();
                }
            }

            if (this.isClimbing) {
                if (this.keyPressAlwaysJump()) {
                    this.jumpWhenHanging();
                } else if (this.wantsToLetGoOfClimbing()) {
                    this.letGoOfClimbing();
                } else {
                    this.handleClimbingInDirections();
                }
            } else {
                this.isHangingStill = false;
            }
        }
    }

    wantsToClimb() {
        return this.keyPressClimbing() && this.isInClimbingFence() && this.climbingPressedTimer.check();
    }

    startClimbing() {
        this.isClimbing = true;
        this.body.velocity.x = 0;
        this.body.velocity.y = 0;
        this.body.setAllowGravity(false);
        this.climbingPressedTimer.start(this.CLIMBING_PRESSED_TIME);
    }

    wantsToLetGoOfClimbing() {
        return this.keyPressClimbing() && this.climbingPressedTimer.check();
    }

    letGoOfClimbing() {
        this.climbingPressedTimer.start(this.CLIMBING_PRESSED_TIME * 2);
        this.isClimbing = false;
        this.body.setAllowGravity(true);
    }

    isHangingToClimb() {
        return this.isClimbing && this.isInClimbingFence();
    }

    jumpWhenHanging() {
        this.climbingPressedTimer.start(this.CLIMBING_PRESSED_TIME);
        this.body.setAllowGravity(true);
        this.isClimbing = false;
        this.doJump(-550);
    }

    setUnControllable(bool) {
        this.unControllable = bool;
    }

    handleClimbingInDirections() {
        var vx = 0;
        var vy = 0;

        if (!((this.keyPressClimbingUp() && this.keyPressClimbingDown())
            || (this.keyPressClimbingLeft() && this.keyPressClimbingRight()))) {
            if (this.keyPressClimbingLeft() && Level.hasClimbingLeftToLeft(this, this.scene)) {
                vx = -this.MAX_CLIMB_XM;
                this.isHangingStill = false;
            }

            if (this.keyPressClimbingRight() && Level.hasClimbingLeftToRight(this, this.scene)) {
                vx = this.MAX_CLIMB_XM;
                this.isHangingStill = false;
            }

            if (this.keyPressClimbingUp() && Level.hasClimbingLeftToTop(this, this.scene)) {
                vy = -this.MAX_CLIMB_YM;
                this.isHangingStill = false;
            }

            if (this.keyPressClimbingDown() && Level.hasClimbingLeftToBottom(this, this.scene)) {
                vy = this.MAX_CLIMB_YM;
                this.isHangingStill = false;
            }
        }

        // Is still climbing and no keys pushed == no movement

        if (!this.keyPressClimbingUp() && !this.keyPressClimbingDown()
            && !this.keyPressClimbingLeft() && !this.keyPressClimbingRight()) {
            // When we press no climbing keys, character tends to move right or left with tiny fractions.
            // This is a rounding bug.

            if (!this.isHangingStill) {
                this.hangingStillX = this.body.x;
                this.isHangingStill = true;
            } else {
                this.body.x = Math.ceil(this.hangingStillX);
            }
        }

        this.body.setVelocityX(vx);
        this.body.setVelocityY(vy);
    }

    stopClimbingButKeepHanging() {
        if (this.isClimbing) {
            this.body.setVelocityX(0);
            this.body.setVelocityY(0);
        }
    }

    keyPressAlwaysJump() {
        return this.getKeyController().pressed('jumpalways') || this.getKeyController().hold('jumpalways');
    }

    keyPressClimbing() {
        return this.getKeyController().pressed('use') || this.getKeyController().hold('use')
            || this.getKeyController().pressed('grab') || this.getKeyController().hold('grab');
    }

    keyPressClimbingUp() {
        return this.getKeyController().hold('jump');
    }

    keyPressClimbingDown() {
        return this.getKeyController().hold('duck');
    }

    keyPressClimbingLeft() {
        return this.getKeyController().hold('left');
    }

    keyPressClimbingRight() {
        return this.getKeyController().hold('right');
    }

    isInClimbingFence() {
        return Level.isInClimbingFence(this, this.scene);
    }

    handleHorizontalInput() {
        let vx = this.getVelocityX();
        let vy = this.getVelocityY();
        let ax = 0;
        let ay = this.getAccelerationY();

        let controller = this.getKeyController();

        this.directionSign = 0;

        if (!this.duck || vy != 0) {
            if (controller.hold('left') && !controller.hold('right')) {
                this.oldDirection = this.direction;
                this.direction = this.DIRECTION_LEFT;
                this.directionSign = -1;
            } else if (!controller.hold('left') && controller.hold('right')) {
                this.oldDirection = this.direction;
                this.direction = this.DIRECTION_RIGHT;
                this.directionSign = 1;
            }
            
            if (this.direction != this.oldDirection) {
                this.flipDirection = true;
            }
        }

        // player on slope -> duck? start sliding.
        if (this.getKeyController().hold("down") && this.onGround() && this.floorNormal.y != 0) {
            if (this.getBonus() == PlayerBonus.BONUS_EARTH) {
                this.stone = true;
                this.doesButtjump = false;
            }

            this.sliding = true;
            // silly nonsense; tuxs "unslides" back into tall tux if he's large and his
            // action 'clips' through the ground. Don't blame me, i hate this file.
            if (this.isBig())
                this.duck = true;
        }

        if (this.crawl && this.onGround() && Math.abs(this.getVelocityX()) < this.WALK_SPEED)
        {
            if (this.getKeyController().hold('left') && !this.getKeyController().hold('right')) {
                vx = -this.WALK_SPEED;
                this.direction = this.DIRECTION_LEFT;
            } else if (this.getKeyController().hold('right') && !this.getKeyController().hold('left')) {
                vx = this.WALK_SPEED;
                this.direction = this.DIRECTION_RIGHT;
            } else {
                vx = 0;
            }
        }

        // do not run if we're holding something which slows us down
        if (this.grabbedObject && this.grabbedObject.isHampering()) {
            ax = this.directionSign * this.WALK_ACCELERATION_X;
            // limit speed
            if (vx >= this.MAX_WALK_XM && this.directionSign > 0) {
                ax = Math.min(ax, -this.OVERSPEED_DECELERATION);
            } else if (vx <= -this.MAX_WALK_XM && this.directionSign < 0) {
                ax = Math.max(ax, this.OVERSPEED_DECELERATION);
            }
        } else {
            if (vx * this.directionSign < this.MAX_WALK_XM) {
                ax = this.directionSign * this.WALK_ACCELERATION_X;
            } else {
                ax = this.directionSign * this.RUN_ACCELERATION_X;
            }
            // limit speed
            if (vx >= this.MAX_RUN_XM + this.BONUS_RUN_XM * ((this.getBonus() == PlayerBonus.BONUS_AIR) ? 1 : 0)) {
                ax = Math.min(ax, -this.OVERSPEED_DECELERATION);
            } else if (vx <= -this.MAX_RUN_XM - this.BONUS_RUN_XM * ((this.getBonus() == PlayerBonus.BONUS_AIR) ? 1 : 0)) {
                ax = Math.max(ax, this.OVERSPEED_DECELERATION);
            }
        }

        // we can reach WALK_SPEED without any acceleration
        if (this.directionSign != 0 && Math.abs(vx) < this.WALK_SPEED) {
            vx = this.directionSign * this.WALK_SPEED;
        }

        //Check speedlimit.
        if (this.speedlimit > 0 && vx * this.directionSign >= this.speedlimit) {
            vx = this.directionSign * this.speedlimit;
            ax = 0;
        }

        // changing directions?
        if ((vx < 0 && this.directionSign > 0) || (vx > 0 && this.directionSign < 0)) {
            if (this.onGround()) {
                // let's skid!
                if (Math.abs(vx) > this.SKID_XM && !this.skiddingTimer.started()) {
                    this.skiddingTimer.start(this.SKID_TIME);
                    playSoundEffect(this.scene, "skid");
                    // dust some particles
                    // Sector:: get().add < Particles > (
                    //     Vector(m_dir == Direction:: LEFT ? m_col.m_bbox.get_right() : m_col.m_bbox.get_left(), m_col.m_bbox.get_bottom()),
                    //     m_dir == Direction:: LEFT ? 50 : -70, m_dir == Direction:: LEFT ? 70 : -50, 260.0f, 280.0f,
                    //         Vector(0, 300), 3, Color(.4f, .4f, .4f), 3, .8f, LAYER_OBJECTS + 1);

                    ax *= 2.5;
                } else {
                    ax *= 2;
                }
            }
            else {
                // give Tux tighter air control
                ax *= 2.;
            }
        }

        if (this.onIce && this.onGround()) {
            ax *= this.ICE_ACCELERATION_MULTIPLIER;
        }

        if (this.getCollisionObject().getPressure().x != 0.0 || this.getCollisionObject().getPressure().y != 0.0) {
            vx = 0.0; vy = 0.0;
            ax = 0.0; ay = 0.0;
        }

        this.setVelocity(vx, vy);
        this.setAcceleration(ax, ay);

        // we get slower when not pressing any keys
        if (this.directionSign == 0) {
            this.applyFriction();
        }
    }

    isAtEndSector(sector) {
        return this.x >= sector.sectorWidth - 32;
    }

    isSkidding() {
        return this.skiddingTimer.started();
    }

    applyFriction() {
        if (this.onGround() && Math.abs(this.getVelocityX()) < this.WALK_SPEED) {
            this.setVelocityX(this.getVelocityX() / 2);
            this.setAccelerationX(0);
        } else {
            var friction = this.WALK_ACCELERATION_X * (this.onIce ? this.ICE_FRICTION_MULTIPLIER : this.NORMAL_FRICTION_MULTIPLIER);

            if (this.getVelocityX() < 0) {
                this.setAccelerationX(friction);
            } else if (this.getVelocityX() > 0) {
                this.setAccelerationX(-friction);
            }
        }
    }

    makeInvincible() {
        this.invincible = true;
        this.invincibleTimer.start(this.INVINCIBLE_TIME);
    }

    onIce() {
        return false;
    }

    ducked() {
        return false;
    }

    isActiveAndAlive() {
        return !this.isDying && !this.isDeactivated;
    }

    handleVerticalInput() {
        if (this.getKeyController().pressed("jump")) this.jumpButtonTimer.start(this.JUMP_GRACE_TIME);
        if (this.getKeyController().hold("jump") && this.jumpButtonTimer.started() && (this.canJump || this.coyoteTimer.started())) {
            this.jumpButtonTimer.stop();
            if (this.duck && !this.sliding) {
                // when running, only jump a little bit; else do a backflip
                if ((this.getVelocityX() != 0) ||
                    (this.getKeyController().hold("left")) ||
                    (this.getKeyController().hold("right"))) {
                    this.doJump(-300);
                }
                else {
                    this.doBackflip();
                }
            } else {
                // airflower allows for higher jumps-
                // jump a bit higher if we are running; else do a normal jump
                if (!this.canWalljump) {
                    if (this.getBonus() == PlayerBonus.BONUS_AIR)
                        this.doJump((Math.abs(this.getVelocityX()) > this.MAX_WALK_XM) ? -620.0 : -580.0);
                    else
                        this.doJump((Math.abs(this.getVelocityX()) > this.MAX_WALK_XM) ? -580.0 : -520.0);
                }
            }
            //Stop the coyote timer only after calling do_jump, because do_jump also checks for the timer
            this.coyoteTimer.stop();
            // airflower glide only when holding jump key
        } else if (this.getKeyController().hold("jump") && this.getBonus() == PlayerBonus.BONUS_AIR && this.getVelocityY() > this.MAX_GLIDE_YM) {
            // glide stops if buttjump is initiated
            if (!this.getKeyController().hold("down")) {
                this.setVelocityY(this.MAX_GLIDE_YM);
                this.setAccelerationY(0);
            }
        }


        // Let go of jump key
        else if (!this.getKeyController().hold("jump")) {
            if (!this.backflipping && this.jumping && this.getVelocityY() < 0) {
                this.jumping = false;

                if (this.sliding) {
                    this.isSlidejumpFalling = true;
                }

                this.earlyJumpApex();
            }
        }

        if (this.jumpEarlyApex && (this.getVelocityY() >= 0 ||
            (this.canWalljump && this.getKeyController().pressed("jump")))) {
            this.doJumpApex();
        }

        /* In case the player has pressed Down while in a certain range of air,
           enable butt jump action */
        if (this.getKeyController().hold("down") && !this.duck && this.isBig() && !this.onGround() && !this.sliding && !this.stone) {
            if (!this.wantsButtjump && !this.doesButtjump) {
                this.buttjumpTimer.start(this.BUTTJUMP_WAIT_TIME);
            }
            this.wantsButtjump = true;
            if (this.buttjumpTimer.check()) {
                this.doesButtjump = true;
            }
            if (this.doesButtjump) {
                this.setVelocityY(this.BUTTJUMP_SPEED);
            }
        }

        /* When Down is not held anymore, disable butt jump */
        if (!this.getKeyController().hold("down")) {
            this.wantsButtjump = false;
            this.doesButtjump = false;
            this.buttjumpStomp = false;
        }

        //The real walljumping magic
        if (this.getKeyController().pressed("jump") && this.canWalljump && !this.backflipping) {
            playSoundEffect(this.scene, (this.isBig()) ? "bigjump" : "jump");
            this.setVelocityX(this.getBonus() == PlayerBonus.BONUS_AIR ?
                this.onLeftWall ? 480 : -480 : this.onLeftWall ? 380 : -380);
            this.doJump(-520);
        }

        this.setAccelerationY(0);
    }

    drawStone() {
        this.playAnimation("tux-stone");
    }

    doJump(yspeed) {
        if (!this.canWalljump && !this.onGround() && !this.coyoteTimer.started()) { return; }

        if (this.canWalljump || this.getVelocityY() > yspeed) {
            this.jumpEarlyApex = false;
            this.setGravityModifier(1.0);
            this.restoreGravityY();
            this.setVelocityY(yspeed * (this.sliding ? 0.75 : 1.));
            //bbox.move(Vector(0, -1));
            this.jumping = true;
            this.isOnGroundFlag = false;
            this.canJump = false;
            playSoundEffect(this.scene, "bigjump");
        }
    }

    earlyJumpApex() {
        if (!this.jumpEarlyApex) {
            this.jumpEarlyApex = true;
            this.setGravityModifier(this.JUMP_EARLY_APEX_FACTOR);
            this.restoreGravityY();
        }
    }

    doJumpApex() {
        if (this.jumpEarlyApex) {
            this.jumpEarlyApex = false;
            this.setGravityModifier(1.0);
            this.restoreGravityY();
        }
    }

    draw(time, delta) {
        if (this.killed) {
            return;
        } 

        var animationPrefix = this.getAnimationPrefix();

        this.flipX = (this.direction == this.DIRECTION_RIGHT ? false : true);

        if (this.isDying) {
            this.playAnimation(animationPrefix + "gameover");;
        } else if (this.unControllable !== undefined && this.unControllable) {
            this.playAnimation(animationPrefix + "pushback-hurt");
        } else if (this.growing) {
            var anim = "grow";
            if (m_swimming || m_water_jump) {
                anim = "swimgrow";
            } else if (this.sliding) {
                anim = "slidegrow";
            } else if (this.climbing) {
                anim = "climbgrow";
            }

            this.playAnimation(animationPrefix + anim, true);
        } else if (this.stone) {
            this.playAnimation("earth-stone");
        } else if (this.climbing) {
            this.playAnimation(animationPrefix + "climb");

            // Avoid flickering briefly after growing on ladder
            if ((this.getVelocityX() == 0) && (this.getVelocityY() == 0))
                this.anims.pause();
        } else if (this.backflipping) {
            this.playAnimation(animationPrefix + "backflip");
        } else if (this.sliding) {
            if (this.jumping || this.isSlidejumpFalling) {
                this.playAnimation(animationPrefix + "slidejump");
            } else {
                let wasGrowingBefore = (this.getCurrentAnimationKey() ?? "")?.substr(0, 9) == "slidegrow";
                this.anims.play(animationPrefix + "slide", true);
                if (this.wasCrawlingBeforeSlide || wasGrowingBefore) {
                    //m_sprite -> set_frame(m_sprite -> get_frames()); // Skip the "duck" animation when coming from crawling or slidegrowing
                    this.wasCrawlingBeforeSlide = false;
                }
            }
        } else if (this.duck && this.isBig() && !this.swimming && !this.crawl && !this.stone) {
            this.anims.play(animationPrefix + "duck");
        } else if (this.crawl) {
            if (this.onGround()) {
                this.anims.play(animationPrefix + "crawl", true);
                if (this.getVelocityX() != 0) {
                    this.anims.resume();
                } else {
                    this.anims.pause();
                }
            } else {
                this.anims.play(animationPrefix + "slidejump", true);
            }
        } else if (this.skiddingTimer > 0 && !this.swimming) {
            this.anims.play(animationPrefix + "skid", true);
        } else if (this.kickTimer.started() && !this.swimming && !this.waterJump) {
            this.anims.play(animationPrefix + "kick", true);
        } else if ((this.wantsButtjump || this.doesButtjump) && this.isBig() && !this.waterJump) {
            if (this.buttjumpStomp) {
                this.anims.play(animationPrefix + "stomp", 1);
            } else {
                this.anims.play(animationPrefix + "buttjump", 1);
            }
        } else if ((this.getKeyController().hold("left") || this.getKeyController().hold("right")) && this.canWalljump) {
            this.anims.play(animationPrefix + "walljump", 1);
        } else if (!this.onGround()) {
            if (this.swimming || this.waterJump) {
                if (new Phaser.Math.Vector2(this.getVelocityX(), this.getVelocityY()).length() < 50.)
                    this.anims.play(animationPrefix + "float", true);
                else if (this.waterJump)
                    this.anims.play(animationPrefix + "swimjump", true);
                else if (this.swimBoosting)
                    this.anims.play(animationPrefix + "boost", true);
                else
                    this.anims.play(animationPrefix + "swim", true);
            } else {
                if (this.getVelocityY() >= 0)
                    this.anims.play(animationPrefix + "fall", true);
                else if (this.getCurrentAnimationKey() !== animationPrefix + "jump")
                    this.anims.play(animationPrefix + "jump", true);
            }
        } else {
            if (Math.abs(this.getVelocityX()) < 1) {
                let isNotIdle = true;

                for (var stage of this.IDLE_STAGES) {
                    if (this.getCurrentAnimationKey() === animationPrefix + stage) {
                        isNotIdle = false;
                        break;
                    }
                }

                if (isNotIdle || (this.shouldFancyIdle && !this.fancyIdleActive) || this.resetAction) {
                    this.idleStage = 0;
                    this.idleTimer.start(this.TIME_UNTIL_IDLE);
                    this.anims.play(animationPrefix + (this.IDLE_STAGES[this.idleStage]), this.LOOPS_CONTINUED);

                    if (!this.shouldFancyIdle) {
                        //this.set_animation_loops(-1);
                        this.fancyIdleActive = false;
                    }
                    else
                        this.fancyIdleActive = true;

                    if (this.resetAction)
                        this.resetAction = false;
                } else if (this.shouldFancyIdle) {

                    if (this.idleTimer <= 0 || (this.anims.isPlaying && this.anims.currentAnim.isFinished)) {
                        this.idleStage++;
                        this.idleTimer = this.TIME_UNTIL_IDLE;

                        if (this.idleStage >= this.IDLE_STAGES.length) {
                            this.idleStage = this.IDLE_STAGES.length - 1;
                            this.anims.play(animationPrefix + (this.IDLE_STAGES[this.idleStage]));
                            //this.set_animation_loops(-1);
                        } else
                            this.anims.play(animationPrefix + (this.IDLE_STAGES[this.idleStage]), 1);
                    }
                } else {
                    if (this.idleStage != 0 || this.getCurrentAnimationKey() != animationPrefix + this.IDLE_STAGES[0]) {
                        this.idleStage = 0;
                        this.anims.play(animationPrefix + this.IDLE_STAGES[0]);
                        //this.set_animation_loops(-1);
                    }
                    this.fancyIdleActive = false;
                }
            } else {
                if (Math.abs(this.getVelocityX()) >= this.MAX_RUN_XM - 3)
                    this.anims.play(animationPrefix + "run", true);
                else
                    this.anims.play(animationPrefix + "walk", true);

                this.fancyIdleActive = false;
            }
        }

        if (this.visible || (this.postDamageSafetyTimer > 0 && (this.gameTime * 40) % 2)) {
            // don't draw Tux
        }

        switch (this.getBonus()) {
            case PlayerBonus.BONUS_FIRE:
                this.setTint(0xffb380);
                break;
            case PlayerBonus.BONUS_ICE:
                this.setTint(0xb3ffff);
                break;
            case PlayerBonus.BONUS_AIR:
                this.setTint(0xb3ff80);
                break;
            case PlayerBonus.BONUS_EARTH:
                this.setTint(0xffe699);
                break;
            default:
                this.setTint(0xffffff);
                break;
        }

        // bubbles
    }

    getAnimationPrefix() {
        return "tux-";
    }

    flipDraw() {
        if (this.flipDirection) {
            this.flipX = (this.direction == this.DIRECTION_RIGHT ? false : true);
            //this.pointingTo = this.direction;
            this.flipDirection = false;
        }
    }

    adjustBody(width, height, offsetX, offsetY) {
        this.body.setSize(width, height);
        this.body.setOffset(offsetX, offsetY);
    }

    adjustBodyStanding() {
        if (this.direction == this.DIRECTION_RIGHT) {
            this.adjustBodyStandingRight();
        } else {
            this.adjustBodyStandingLeft();
        }
    }

    adjustBodyFalling() {
        if (this.direction == this.DIRECTION_RIGHT) {
            this.adjustBodyFallingRight();
        } else {
            this.adjustBodyFallingLeft();
        }
    }

    adjustBodySkidding() {
        if (this.direction == this.DIRECTION_RIGHT) { //Watch out, when walking right and skidding, skidding is left and vice versa!
            this.adjustBodySkiddingRight();
        } else {
            this.adjustBodySkiddingLeft();
        }
    }

    adjustBodyStandingRight() { //ok
        this.adjustBody(43, 66, 0, 12);
    }

    adjustBodyStandingLeft() { //ok
        this.adjustBody(43, 66, 8, 12);
    }

    adjustBodySkiddingRight() {
        this.adjustBody(38, 70, 11, 0);
    }

    adjustBodySkiddingLeft() {
        this.adjustBody(38, 70, 11, 0);
    }

    adjustBodyFallingRight() { //ok
        this.adjustBody(59, 70, 1, 0);
    }

    adjustBodyFallingLeft() { //ok
        this.adjustBody(60, 70, 0, 0);
    }

    drawFalling() {
        this.setTexture("tux", "jump-0.png");
    }

    drawHurtFalling() {
        this.playAnimation("tux-pushback-hurt");
    }

    drawJumping() {
        //if (this.forceDrawWalking > 0) { return; }
        if (!this.hasPlayerJump) {
            this.playAnimationOnce("tux-jump");
            this.hasPlayerJump = true;
        } else if (this.fallingStartTimer <= 0) {
            this.playAnimation("tux-fall");
        }
    }

    drawClimingHanging() {
        this.playAnimation("tux-climb-hang");
    }

    drawClimbing() {
        this.playAnimation("tux-climb");
    }

    drawIdle() {
        if (this.forceDrawWalking > 0) { return; }
        
        this.playAnimation(this.idleStages[this.idleStage]);
        
        // strange bug rounding float, player sprite trembles!
        this.body.y = Math.ceil(this.body.y);
    }

    removeFalling() {
        this.falling = false;
    }

    drawDuck() {
        if (this.forceDrawWalking > 0) { return; }

        if (!this.hasPlayedDuck) {
            this.playAnimationOnce("tux-duck");
            this.hasPlayedDuck = true;
        }

        //strange bug rounding float, player sprite trembles!
        this.body.y = Math.ceil(this.body.y);
    }

    drawSkid() {
        if (this.forceDrawWalking > 0) { return; }

        this.flipDraw();
        this.setTexture("tux", "skid-0.png");
    }

    drawKicking() {
        if (this.forceDrawWalking > 0) { return; }

        if (!this.hasPlayedKick) {
            this.anims.play("tux-kick", true);
            this.hasPlayedKick = true;
        }
    }

    drawWalking() {
        this.playAnimation("tux-walk");
    }

    drawRunning() {
        if (this.forceDrawWalking > 0) { return; }

        this.playAnimation("tux-run");
    }

    bounce(enemy) {
        this.body.y = enemy.body.y - this.body.height;
        this.body.setVelocityY(-150);
    }

    hurt() {
        if (this.killed || this.wasHurt > 0) {
            return;
        }

        this.setVelocityX(this.direction * -1 * 300);
        this.setVelocityY(-150);
        this.hurtFalling = true;

        this.cannotPeformActionTimer.start(1000);

        this.setHealth(Math.max(0, this.health - 1));

        if (this.health <= 0) {
            this.die();
        } else {
            this.wasHurt = 4000;
        }   
    }

    setHealth(health) {
        this.health = health;
        GameSession.session.health = health;
        this.scene.setHealthBar(this.health);
    }

    addHealth(health) {
        this.health += health;
        this.health = Math.min(3, this.health);
        this.setHealth(this.health);
    }

    getGrabbedObject() {
        return this.grabbedObject;
    }

    unGrab() {
        this.grabbedObject = null;
    }

    isStone() {
        return this.stone;
    }

    kick() {
        this.kickTimer.start(this.KICK_TIME);
    }
}

class Tony {//sprite.anims.msPerFrame = n;

}

class Tix {

}

class Tax {

}