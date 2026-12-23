import { EPSILON_COLLISION, SHIFT_DELTA, TILE_SIZE } from '../common/constants.js';
import { SectorScene } from '../scenes/sectorscene.js';
import { Tile, TileType } from '../object/level/tile.js';
import { GlobalGameConfig } from '../game.js';
import { AATriangle } from '../math/aatriangle.js';
import { Rect } from '../math/rect.js';
import { Sector } from '../object/level/sector.js';
import { Collision } from './collision.js';
import { CollisionGroup } from './collision_group.js';
import { CollisionHit, HitResponse } from './collision_hit.js';
import { Constraints } from './constraints.js';

export class RaycastResult {
    constructor() {
        this.isValidFlag = false;
        this.hit = {}; // Tile or CollisionObject
        this.box = new Rect();
    }

    isValid() {
        return this.isValidFlag;
    }
}

export var RaycastIgnore = {
    IGNORE_NONE: 0,
    IGNORE_TILES: 1,
    IGNORE_OBJECTS: 2
};

export class CollisionSystem {
    constructor(config) {
        this.sectorScene = config.sectorScene;
    }

    update(time, delta) {
        this.delta = delta;

        for (var object of this.sectorScene.collisionObjects) {
            if (object.isScheduledForRemoval || object.parent.isScheduledForRemoval) { continue; }

            object.dest = new Rect(object.bbox);
            object.pressure = new Phaser.Math.Vector2(0, 0);
        }

        var i = 0;
        // Part 1: COLGROUP_MOVING vs COLGROUP_STATIC and tilemap.
        for (var object of this.sectorScene.collisionObjects) {
            if (object.isScheduledForRemoval || object.parent.isScheduledForRemoval) { continue; }
            
            if (object.group === 'undefined' || object.getGroup() === undefined)
                continue;

            if ((object.getGroup() != CollisionGroup.COLGROUP_MOVING
                && object.getGroup() != CollisionGroup.COLGROUP_MOVING_STATIC
                && object.getGroup() != CollisionGroup.COLGROUP_MOVING_ONLY_STATIC)
                || !object.isValid())
                continue;

            this.collisionStaticConstrains(object);
        }

        // Part 2: COLGROUP_MOVING vs tile attributes.
        for (var object of this.sectorScene.collisionObjects) {
            if (object.isScheduledForRemoval || object.parent.isScheduledForRemoval) { continue; }

            if (object.group === 'undefined' || object.getGroup() === undefined)
                continue;

            if ((object.group !== 'undefined' && object.getGroup() !== undefined
                && object.getGroup() != CollisionGroup.COLGROUP_MOVING
                && object.getGroup() != CollisionGroup.COLGROUP_MOVING_STATIC
                && object.getGroup() != CollisionGroup.COLGROUP_MOVING_ONLY_STATIC)
                || !object.isValid())
                continue;

            var tileAttributes = this.collisionTileAttributes(object.dest, object.getMovement(delta));
            if (tileAttributes >= TileType.FIRST_INTERESTING_FLAG) {
                object.collisionTile(tileAttributes);
            }
        }

        // Part 2.5: COLGROUP_MOVING vs COLGROUP_TOUCHABLE.
        for (var object of this.sectorScene.collisionObjects) {
            if (object.isScheduledForRemoval || object.parent.isScheduledForRemoval) { continue; }

            if (object.group === 'undefined' || object.getGroup() === undefined)
                continue;

            if (((object.group === undefined || object.getGroup() === undefined)
                && object.getGroup() != CollisionGroup.COLGROUP_MOVING
                && object.getGroup() != CollisionGroup.COLGROUP_MOVING_STATIC)
                || !object.isValid())
                continue;

            for (var object2 of this.sectorScene.collisionObjects) {
                if (object2.isScheduledForRemoval || object2.parent.isScheduledForRemoval) { continue; }

                if (object2.getGroup() === undefined || object2.getGroup() != CollisionGroup.COLGROUP_TOUCHABLE
                    || !object2.isValid())
                    continue;
                
                var rect1 = new Rect(object.dest);
                var rect2 = new Rect(object2.dest);

                if (rect1.overlaps(rect2)) {
                    var normal = new Phaser.Math.Vector2(0, 0);
                    var hit = new CollisionHit();

                    ({ hit, normal } = this.hitNormal(object, object2, hit, normal));
                    if (!object.collides(object2, hit))
                        continue;
                    if (!object2.collides(object, hit))
                        continue;

                    object.collision(object2, hit);
                    object2.collision(object, hit);
                }
            }
        }

        var index = 0;
        // Part 3: COLGROUP_MOVING vs COLGROUP_MOVING.
        for (var object of this.sectorScene.collisionObjects) {
            index++;

            if (object.isScheduledForRemoval || object.parent.isScheduledForRemoval) { continue; }

            if (object.getGroup() === undefined)
                continue;
                
            if (!object.isValid() ||
                (object.getGroup() != CollisionGroup.COLGROUP_MOVING &&
                object.getGroup() != CollisionGroup.COLGROUP_MOVING_STATIC))
                continue;

            for (var i2 = index; i2 < this.sectorScene.collisionObjects.length; ++i2) {
                var object2 = this.sectorScene.collisionObjects[i2];

                if (object2.isScheduledForRemoval || object2.parent.isScheduledForRemoval) { continue; }

                if ((object2.group !== undefined && object2.getGroup() !== undefined
                    && object2.getGroup() != CollisionGroup.COLGROUP_MOVING
                    && object2.getGroup() != CollisionGroup.COLGROUP_MOVING_STATIC)
                    || !object2.isValid())
                    continue;

                this.collisionObject(object, object2);
            }
        }

        // Apply object movement.
        for (var object of this.sectorScene.collisionObjects) {
            object.bbox = new Rect(object.dest);
        }
    }   

    draw() {
        if (GlobalGameConfig.physics.arcade.debug) {
            const camera = this.sectorScene.cameras.main;
            let cameraX = camera.scrollX;
            let cameraY = camera.scrollY;

            let graphics = this.sectorScene.add.graphics();
        }
    }

    getTilesInCameraView(scrollX, scrollY, width, height) {
        const tileXStart = Math.floor(scrollX / TILE_SIZE);
        const tileYStart = Math.floor(scrollY / TILE_SIZE);
        const tileXEnd = Math.ceil((scrollX + width) / TILE_SIZE);
        const tileYEnd = Math.ceil((scrollY + height) / TILE_SIZE);

        let tileData = sectorData.data;
        let tiles = [];

        for (var x = tileXStart; x < tileXEnd; x += 32) {
            for (var y = tileYStart; y < tileYEnd; y += 32) {
                var tile = Tile.getTileAtInside(x, y);

                this.drawDebugTile(tile);
            }
        }
    }

    collisionStaticConstrains(object) {
        var infinity = Number.MAX_VALUE;
        var constraints = new Constraints();
        var movement = object.getMovement(this.delta);
        var dest = new Rect(object.dest);

        for (var i = 0; i < 2; ++i) {
            constraints = this.collisionStatic(object, dest, movement);

            if (!constraints.hasConstraints())
                break;
        }

        var standing = constraints.hit.bottom && movement.y >= 0;
        if (object.parent.isPlayer && !standing && object.parent.isOnGroundFlag) {
            object.parent.isOnGroundFlag = false;
            object.parent.restoreGravityY();
        }

        if (constraints.hit.bottom && standing && constraints.positionBottom < infinity) {
            dest.top = constraints.positionBottom + EPSILON_COLLISION - object.bbox.height;
            object.parent.body.y = dest.top;
            object.dest.top = dest.top;
        } else if (constraints.hit.top && movement.y < 0) {
            dest.top = constraints.positionTop - EPSILON_COLLISION;
            object.parent.body.y = dest.top;
            object.dest.top = dest.top;
        }

        let resolvedBulletVertical = false;
        if (constraints.hasConstraints()) {
            if (constraints.hit.top || constraints.hit.bottom) {
                constraints.hit.left = false;
                constraints.hit.right = false;
                object.collisionSolid(constraints.hit);
                if (object.parent.isScheduledForRemoval) return;
                resolvedBulletVertical = object.parent.isBullet;
            }
        }

        constraints = new Constraints();

        for (var i = 0; i < 2; ++i) {
            constraints = this.collisionStatic(object, dest, movement);

            if (!constraints.hasConstraints())
                break;
        }

        if (constraints.hit.right && constraints.positionRight < infinity) {
            dest.left = constraints.positionRight + EPSILON_COLLISION - object.bbox.width;
            object.parent.body.x = dest.left;
            object.dest.left = dest.left;
        } else if (constraints.hit.left && constraints.positionLeft > -infinity) {
            dest.left = constraints.positionLeft - EPSILON_COLLISION;
            object.parent.body.x = dest.left;
            object.dest.left = dest.left;
        }

        if (constraints.hasConstraints()) {
            if (resolvedBulletVertical) {
                constraints.hit.top = false;
                constraints.hit.bottom = false;
                constraints.hit.slopeNormal.x = 0;
                constraints.hit.slopeNormal.y = 0;
            }
            if (constraints.hit.left || constraints.hit.right
                || constraints.hit.top || constraints.hit.bottom
                || constraints.hit.crush)
                object.collisionSolid(constraints.hit);
        }

    }

    collisionStatic(object, dest, movement) {
        const constraints = this.collisionTileMap(movement, dest, object);
        
        // Collision with other (static) objects.
        for (var i = 0; i != this.sectorScene.collisionObjects.length; ++i) {
            var staticObject = this.sectorScene.collisionObjects[i];

            if ((staticObject.getGroup() == CollisionGroup.COLGROUP_STATIC || staticObject.getGroup() == CollisionGroup.COLGROUP_MOVING_STATIC) &&
                staticObject.isValid() && !staticObject.equals(object)) {

                var newConstraints = this.checkCollisions(movement, dest, staticObject.dest, object, staticObject);

                if (newConstraints.hit.bottom) {
                    staticObject.collisionMovingObjectBottom(object);
                } else if (newConstraints.hit.top) {
                    object.collisionMovingObjectBottom(staticObject);
                }

                constraints.mergeConstraints(newConstraints);
            }
        }

        return constraints;
    }

    checkCollisions(objectMovement, movingObjectRect, otherObjectRect, movingObject, otherObject) {
        var constraints = new Constraints();

        var grownOtherObjectRect = otherObjectRect.grown(EPSILON_COLLISION);

        if (!movingObjectRect.overlaps(grownOtherObjectRect))
            return constraints;

        // A body jumping away from a surface is not standing on it.
        if (objectMovement.y < 0 && movingObjectRect.getBottom() <= otherObjectRect.top)
            return constraints;

        const dummy = new CollisionHit();

        if (otherObject != null && movingObject != null && !otherObject.collides(movingObject, dummy))
            return constraints;
        if (movingObject != null && otherObject != null && !movingObject.collides(otherObject, dummy))
            return constraints;

        const itop = movingObjectRect.getBottom() - grownOtherObjectRect.top;
        const ibottom = grownOtherObjectRect.getBottom() - movingObjectRect.top;
        const ileft = movingObjectRect.getRight() - grownOtherObjectRect.left;
        const iright = grownOtherObjectRect.getRight() - movingObjectRect.left;

        var shiftout = false;

        if ((otherObject == null || this.isNotUniSolid(otherObject))
            && (movingObject == null || this.isNotUniSolid(movingObject))) {
            if (Math.abs(objectMovement.y) > Math.abs(objectMovement.x)) {
                if (ileft < SHIFT_DELTA) {
                    constraints.constrainRight(grownOtherObjectRect.left);
                    constraints.hit.right = true;
                    shiftout = true;
                } else if (iright < SHIFT_DELTA) {
                    constraints.constrainLeft(grownOtherObjectRect.getRight());
                    constraints.hit.left = true;
                    shiftout = true;
                }
            } else {
                if (itop < SHIFT_DELTA) {
                    constraints.constrainBottom(grownOtherObjectRect.top);
                    constraints.hit.bottom = true;
                    shiftout = true;
                } else if (ibottom < SHIFT_DELTA) {
                    constraints.constrainTop(grownOtherObjectRect.getBottom());
                    constraints.hit.top = true;
                    shiftout = true;
                }
            }
        }

        if (!shiftout) {
            if (otherObject != null && !this.isNotUniSolid(otherObject)) {
                if (movingObjectRect.getBottom() - objectMovement.y <= grownOtherObjectRect.top - (otherObject.getMovement(this.delta).y - 5)) {
                    constraints.constrainBottom(grownOtherObjectRect.top);
                    constraints.hit.bottom = true;
                }
            } else if (otherObject != null && otherObject.getGroup() !== undefined && otherObject.getGroup() == CollisionGroup.COLGROUP_MOVING_STATIC
                && movingObject != null && !this.isNotUniSolid(movingObject)) {
                if (grownOtherObjectRect.top - otherObject.getMovement(this.delta).y <= movingObjectRect.top -
                    (movingObject.getMovement(this.delta).y - 5)) {
                    constraints.constrainTop(grownOtherObjectRect.getBottom());
                    constraints.hit.top = true;
                }
            } else {
                const verticalPenetration = Math.min(itop, ibottom);
                const horizontalPenetration = Math.min(ileft, iright);
                
                if (verticalPenetration < horizontalPenetration) {
                    if (itop < ibottom) {
                        constraints.constrainBottom(grownOtherObjectRect.top);
                        constraints.hit.bottom = true;
                    } else {
                        constraints.constrainTop(grownOtherObjectRect.getBottom());
                        constraints.hit.top = true;
                    }
                } else {
                    if (ileft < iright) {
                        constraints.constrainRight(grownOtherObjectRect.left);
                        constraints.hit.right = true;
                    } else {
                        constraints.constrainLeft(grownOtherObjectRect.getRight());
                        constraints.hit.left = true;
                    }
                }
            }
        }

        if (otherObject != null && movingObject != null) {
            var hit = constraints.hit;
            movingObject.collision(otherObject, hit);

            var temp = hit.left;
            hit.left = hit.right;
            hit.right = temp;

            temp = hit.top;
            hit.top = hit.bottom;
            hit.bottom = temp;

            var response = otherObject.collision(movingObject, hit);

            // Restore the moving object's perspective before merging the hit.
            [hit.left, hit.right] = [hit.right, hit.left];
            [hit.top, hit.bottom] = [hit.bottom, hit.top];

            if (response === HitResponse.ABORT_MOVE)
                return new Constraints();
        }

        return constraints;
    }

    isNotUniSolid(object) {
        return object.isTile === undefined || !object.isTile || (object.isTile && !object.isUniSolid());
    }

    collisionTileMap(movement, dest, object) {
        const constraints = new Constraints();
        const tileMaps = Sector.getCurrentSector().getTileMaps();
        const overlapping = Tile.getTilesOverlapping(dest.grown(EPSILON_COLLISION));

        for (let i = 0; i < tileMaps.length; i++) {
            if (tileMaps[i].solid === false) continue;

            for (let x = overlapping.left; x < overlapping.getRight(); x++) {
                for (let y = overlapping.top; y < overlapping.getBottom(); y++) {
                    const tile = Tile.getTileAt(x, y, i);
                    if (!tile || (!tile.isSolid() && !tile.isUniSolid())) continue;

                    const tileBbox = new Rect({
                        left: x * TILE_SIZE,
                        top: y * TILE_SIZE,
                        right: (x + 1) * TILE_SIZE,
                        bottom: (y + 1) * TILE_SIZE
                    });

                    if (tile.isUniSolid()) {
                        const previousBottom = dest.getBottom() - movement.y;
                        if (movement.y >= 0 && previousBottom <= tileBbox.top + EPSILON_COLLISION &&
                            dest.overlaps(tileBbox.grown(EPSILON_COLLISION))) {
                            constraints.constrainBottom(tileBbox.top - EPSILON_COLLISION);
                            constraints.hit.bottom = true;
                        }
                    } else if (tile.isSlope()) {
                        const triangle = new AATriangle({ bbox: tileBbox, direction: tile.data });
                        const collision = Collision.rectangleCollidesWithAATriangle(constraints, dest, triangle, object);
                        if (!collision.hitsRectangleBottom && object.parent.isPlayer &&
                            object.parent.isOnGroundFlag && movement.y >= 0) {
                            const probe = new Rect(dest);
                            probe.height += EPSILON_COLLISION;
                            const probeConstraints = new Constraints();
                            const probeCollision = Collision.rectangleCollidesWithAATriangle(probeConstraints, probe, triangle, object);
                            if (probeCollision.hitsRectangleBottom) {
                                if (probeConstraints.positionBottom <= constraints.positionBottom) {
                                    constraints.hit.slopeNormal = probeConstraints.hit.slopeNormal;
                                }
                                constraints.mergeConstraints(probeConstraints);
                            }
                        }
                    } else {
                        constraints.mergeConstraints(this.checkCollisions(movement, dest, tileBbox));
                    }
                }
            }
        }

        return constraints;
    }

    collisionTileAttributes(dest, velocity) {
        let result = 0;
        const overlapping = Tile.getTilesOverlapping(dest);
        const iceArea = Tile.getTilesOverlapping(new Rect({
            left: dest.left, top: dest.top, right: dest.getRight(), bottom: dest.getBottom() + SHIFT_DELTA
        }));

        for (let i = 0; i < Sector.getCurrentSector().getTileMapsLength(); i++) {
            for (let x = iceArea.left; x < iceArea.getRight(); x++) {
                for (let y = iceArea.top; y < iceArea.getBottom(); y++) {
                    const tile = Tile.getTileAt(x, y, i);
                    if (!tile) continue;
                    if (x >= overlapping.left && x < overlapping.getRight() &&
                        y >= overlapping.top && y < overlapping.getBottom()) {
                        result |= tile.attributes;
                    } else {
                        result |= tile.attributes & TileType.ICE;
                    }
                }
            }
        }

        return result;
    }

    collisionObject(object1, object2) {
        if (object1.collisionGroup == CollisionGroup.COLGROUP_MOVING_STATIC &&
            object2.collisionGroup == CollisionGroup.COLGROUP_MOVING_STATIC)
            return;

        var rect1 = new Rect(object1.dest);
        var rect2 = new Rect(object2.dest);

        var hit = new CollisionHit();

        if (rect1.overlaps(rect2)) {
            var normal = new Phaser.Math.Vector2(0, 0);

            ({ hit, normal } = this.hitNormal(object1, object2, hit, normal));


            if (!object1.collides(object2, hit))
                return;

            [hit.left, hit.right] = [hit.right, hit.left];
            [hit.top, hit.bottom] = [hit.bottom, hit.top];

            if (!object2.collides(object1, hit))
                return;

            [hit.left, hit.right] = [hit.right, hit.left];
            [hit.top, hit.bottom] = [hit.bottom, hit.top];

            var response1 = object1.collision(object2, hit);

            [hit.left, hit.right] = [hit.right, hit.left];
            [hit.top, hit.bottom] = [hit.bottom, hit.top];

            var response2 = object2.collision(object1, hit);

            if (response1 == HitResponse.CONTINUE && response2 == HitResponse.CONTINUE) {
                normal.scale(0.5 + EPSILON_COLLISION);

                object2.dest.move(normal);
                normal.scale(-1);
                object1.dest.move(normal);
            } else if (response1 == HitResponse.CONTINUE && response2 == HitResponse.FORCE_MOVE) {
                normal.scale(-(1 + EPSILON_COLLISION));

                object1.dest.move(normal);
            } else if (response1 == HitResponse.FORCE_MOVE && response2 == HitResponse.CONTINUE) {
                normal.scale(1 + EPSILON_COLLISION);
                
                object2.dest.move(normal);
            }
        }
    }

    hitNormal(object1, object2, hit, normal) {
        const rect1 = new Rect(object1.dest);
        const rect2 = new Rect(object2.dest);

        const itop = rect1.getBottom() - rect2.top;
        const ibottom = rect2.getBottom() - rect1.top;
        const ileft = rect1.getRight() - rect2.left;
        const iright = rect2.getRight() - rect1.left;
        const verticalPenetration = Math.min(itop, ibottom);
        const horizontalPenetration = Math.min(ileft, iright);

        if (object1.isUniSolid() && rect2.getBottom() - object2.getVelocityY() > rect1.top)
            return;
        if (object2.isUniSolid() && rect1.getBottom() - object1.getVelocityY() > rect2.top)
            return;

        if (verticalPenetration <= horizontalPenetration) {
            if (itop < ibottom) {
                hit.bottom = true;
                normal.y = verticalPenetration;
            } else {
                hit.top = true;
                normal.y = -verticalPenetration;
            }
        } else {
            if (ileft < iright) {
                hit.right = true;
                normal.x = horizontalPenetration;
            } else {
                hit.left = true;
                normal.x = -horizontalPenetration;
            }
        }

        return { hit, normal };
    }

    getFirstLineIntersection(lineStart, lineEnd, ignore, ignoreObject) {
        var tileResult = new RaycastResult();

        if (ignore != RaycastIgnore.IGNORE_TILES) {
            var lsx = lineStart.x;
            var lex = lineEnd.x;
            var lsy = lineStart.y;
            var ley = lineEnd.y;

            var left = lsx > lex;
            var up = lsy > ley;

            var solidTilemaps = Sector.getCurrentSector().getSolidTilemaps();
            outerLoop:
            for (var testX = lsx; left ? testX >= lex : testX <= lex; testX += left ? -16: 16) { // NOLINT.
                for (var testY = lsy; up ? testY >= ley : testY <= ley; testY += up ? -16: 16) { // NOLINT.
                    for (var i = 0; i < solidTilemaps.length; i++) {
                        const solids = solidTilemaps[i];
                        const testVector = new Phaser.Math.Vector2(testX, testY);

                        if (solids.isOutsideBounds(testVector)) {
                            continue;
                        }

                        const tile = solids.getTileAtInside(testX, testY);

                        if (tile == null) { continue; }

                        // FIXME: check collision with slope tiles
                        if (tile.attributes & TileType.SOLID)
                        {
                            tileResult.isValidFlag = true;
                            tileResult.hit = tile;
                            tileResult.box = Tile.getTileBbox(parseInt(testVector.x / 32), parseInt(testVector.y / 32));

                            break outerLoop;
                        }
                    }
                }
            }

            finishTiles:
            if (ignore == RaycastIgnore.IGNORE_OBJECTS) {
                return tileResult;
            }

            var objectResult = new RaycastResult();

            // Check if no object is in the way.
            for (const object of this.sectorScene.collisionObjects) {
                if (object.equals(ignoreObject)) continue;
                if (!object.isValid()) continue;
                if ((object.getGroup() == CollisionGroup.COLGROUP_MOVING)
                    || (object.getGroup() == CollisionGroup.COLGROUP_MOVING_STATIC)
                    || (object.getGroup() == CollisionGroup.COLGROUP_STATIC)) {
                    if (Collision.intersectsLine(object.bbox, lineStart, lineEnd)) {
                        objectResult.isValidFlag = true;
                        objectResult.hit = object;
                        objectResult.box = object.bbox;

                        break;
                    }
                }
            }

            if (ignore == RaycastIgnore.IGNORE_TILES)
                return objectResult;

            if (tileResult.isValid() && objectResult.isValid()) {
                var tiledist = Phaser.Math.Distance.BetweenPoints(new Rect(tileResult.box).getMiddle(), lineStart);
                var objdist = Phaser.Math.Distance.BetweenPoints(new Rect(objectResult.box).getMiddle(), lineStart);

                return tiledist < objdist ? tileResult : objectResult;
            }
            else if (tileResult.isValid())
                return tileResult;
            else if (objectResult.isValid())
                return objectResult;
            else {
                return new RaycastResult();
            }
        }
    }

    isFreeOfTiles(rect, ignoreUnisolid, tiletype) {
        var solidTilemaps = Sector.getCurrentSector().getSolidTilemaps();

        for (var solids of solidTilemaps) {
            // Test with all tiles in this rectangle.
            var testTiles = Tile.getTilesOverlapping(rect);

            for (var x = testTiles.left; x < testTiles.getRight(); ++x) {
                for (var y = testTiles.top; y < testTiles.getBottom(); ++y) {
                    var tile = solids.getTileAt(x, y);

                    if (tile == null) { continue; }

                    if (!(tile.attributes & tiletype))
                        continue;
                    if (tile.isUniSolid() && ignoreUnisolid)
                        continue;;
                    if (tile.isSlope()) {
                        var triangle = {};
                        var tbbox = solids.getTileBbox(x, y);
                        triangle = new AATriangle({ bbox: tbbox, direction: tile.data });
                        var result = Collision.rectangleCollidesWithAATriangle(constraints, rect, triangle);
                        continue;
                    }
                    // We have a solid tile that overlaps the given rectangle.
                    return false;
                }
            }
        }
        return true;
    }

    isFreeOfStatics(rect, ignoreObject, ignoreUnisolid, tiletype) {
        if (!this.isFreeOfTiles(rect, ignoreUnisolid, tiletype)) return false;

        return this.isFreeOf(rect, (1 << CollisionGroup.COLGROUP_STATIC), ignoreObject, ignoreUnisolid);
    }

    isFreeOf(rect, colgroups, ignoreObject, ignoreUnisolid) {
        for (const object of this.sectorScene.collisionObjects) {
            if (object === ignoreObject) continue;
            if (!object.isValid()) continue;
            if (object.isUniSolid() && ignoreUnisolid) continue;
            if ((1 << object.getGroup()) & colgroups) {
                if (rect.overlaps(new Rect(object.bbox))) return false;
            }
        }

        return true;
    }

    isFreeOfMovingStatics(rect, ignoreObject, ignoreUnisolid) {
        if (!this.isFreeOfTiles(rect, ignoreUnisolid)) return false;

        return this.isFreeOf(rect, (1 << CollisionGroup.COLGROUP_STATIC) | (1 << CollisionGroup.COLGROUP_MOVING_STATIC) | (1 << CollisionGroup.COLGROUP_MOVING),
            ignoreObject, ignoreUnisolid);
    }
}