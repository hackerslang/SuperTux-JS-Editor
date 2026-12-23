import { EPSILON_COLLISION } from '../common/constants.js';

export class Collision {

    constructor(config) {

    }

    static rectangleCollidesWithAATriangle(constraints, rect, triangle, collisionObject) {
        if (!rect.overlaps(triangle.bbox)) {
            return false;
        }
        let left = triangle.bbox.left;
        let right = triangle.bbox.getRight();
        let top = triangle.bbox.top;
        let bottom = triangle.bbox.getBottom();

        switch (triangle.direction & triangle.DEFORM_MASK) {
            case triangle.DEFORM_BOTTOM:
                top = (top + bottom) / 2;
                break;
            case triangle.DEFORM_TOP:
                bottom = (top + bottom) / 2;
                break;
            case triangle.DEFORM_LEFT:
                right = (left + right) / 2;
                break;
            case triangle.DEFORM_RIGHT:
                left = (left + right) / 2;
                break;
        }

        let diagonal;
        let linePoint;
        let insideSign;

        switch (triangle.direction & triangle.DIRECTION_MASK) {
            case triangle.SOUTHWEST:
                diagonal = { x: bottom - top, y: left - right };
                linePoint = { x: left, y: top };
                insideSign = -1;
                break;
            case triangle.NORTHEAST:
                diagonal = { x: bottom - top, y: left - right };
                linePoint = { x: left, y: top };
                insideSign = 1;
                break;
            case triangle.SOUTHEAST:
                diagonal = { x: bottom - top, y: right - left };
                linePoint = { x: right, y: top };
                insideSign = 1;
                break;
            case triangle.NORTHWEST:
                diagonal = { x: bottom - top, y: right - left };
                linePoint = { x: right, y: top };
                insideSign = -1;
                break;
        }

        const diagonalLength = Math.hypot(diagonal.x, diagonal.y);
        if (diagonalLength === 0) {
            return false;
        }
        diagonal.x /= diagonalLength;
        diagonal.y /= diagonalLength;

        const lineOffset = linePoint.x * diagonal.x + linePoint.y * diagonal.y;
        const box = [
            { x: triangle.bbox.left, y: triangle.bbox.top },
            { x: triangle.bbox.getRight(), y: triangle.bbox.top },
            { x: triangle.bbox.getRight(), y: triangle.bbox.getBottom() },
            { x: triangle.bbox.left, y: triangle.bbox.getBottom() }
        ];
        const vertices = [];
        for (let i = 0; i < box.length; i++) {
            const start = box[i];
            const end = box[(i + 1) % box.length];
            const startDistance = insideSign * (start.x * diagonal.x + start.y * diagonal.y - lineOffset);
            const endDistance = insideSign * (end.x * diagonal.x + end.y * diagonal.y - lineOffset);
            if (startDistance >= 0) {
                vertices.push(start);
            }
            if ((startDistance < 0 && endDistance > 0) || (startDistance > 0 && endDistance < 0)) {
                const fraction = startDistance / (startDistance - endDistance);
                vertices.push({ x: start.x + (end.x - start.x) * fraction, y: start.y + (end.y - start.y) * fraction });
            }
        }

        const corners = [
            { x: rect.left, y: rect.top },
            { x: rect.getRight(), y: rect.top },
            { x: rect.left, y: rect.getBottom() },
            { x: rect.getRight(), y: rect.getBottom() }
        ];
        let closest = null;

        for (const axis of [{ x: 1, y: 0 }, { x: 0, y: 1 }, diagonal]) {
            const triangleProjections = vertices.map(point => point.x * axis.x + point.y * axis.y);
            const rectProjections = corners.map(point => point.x * axis.x + point.y * axis.y);
            const triangleMin = Math.min(...triangleProjections);
            const triangleMax = Math.max(...triangleProjections);
            const rectMin = Math.min(...rectProjections);
            const rectMax = Math.max(...rectProjections);

            if (rectMax < triangleMin || rectMin > triangleMax) {
                return { hits: false, constraints: constraints, hitsRectangleBottom: false };
            }

            const negative = triangleMin - rectMax;
            const positive = triangleMax - rectMin;
            const sign = Math.abs(negative) <= Math.abs(positive) ? -1 : 1;
            const distance = sign < 0 ? negative : positive;
            if (closest === null || Math.abs(distance) < Math.abs(closest.distance)) {
                closest = { axis: axis, distance: distance, sign: sign };
            }
        }

        const normal = new Phaser.Math.Vector2(closest.axis.x * closest.sign, closest.axis.y * closest.sign);
        const isDiagonal = closest.axis === diagonal;
        const velocityY = collisionObject?.getVelocityY();
        if (normal.y < 0 && velocityY < 0) {
            return { hits: false, constraints: constraints, hitsRectangleBottom: false };
        }

        let hitsRectangleBottom = false;
        if (isDiagonal || normal.y !== 0) {
            const offsetY = isDiagonal ? closest.distance / closest.axis.y : closest.distance;
            if (normal.y < 0) {
                constraints.constrainBottom(rect.getBottom() + offsetY - EPSILON_COLLISION);
                constraints.hit.bottom = true;
                hitsRectangleBottom = true;
            } else {
                constraints.constrainTop(rect.top + offsetY + EPSILON_COLLISION);
                constraints.hit.top = true;
            }
        } else if (normal.x < 0) {
            constraints.constrainRight(rect.getRight() + closest.distance - EPSILON_COLLISION);
            constraints.hit.right = true;
        } else {
            constraints.constrainLeft(rect.left + closest.distance + EPSILON_COLLISION);
            constraints.hit.left = true;
        }

        if (isDiagonal) {
            constraints.hit.slopeNormal = normal;
        }

        return { hits: true, constraints: constraints, hitsRectangleBottom: hitsRectangleBottom };
    }

    static lineIntersectsLine(line1Start, line1End, line2Start, line2End) {
        // Adapted from Striker, (C) 1999 Joris van der Hoeven, GPL

        var a1 = line1Start.x, b1 = line1Start.y, a2 = line1End.x, b2 = line1End.y;
        var c1 = line2Start.x, d1 = line2Start.y, c2 = line2End.x, d2 = line2End.y;

        var num = (b2 - b1) * (c2 - c1) - (a2 - a1) * (d2 - d1);
        var den1 = (d2 - b2) * (c1 - c2) + (a2 - c2) * (d1 - d2);
        var den2 = (d2 - b2) * (a1 - a2) + (a2 - c2) * (b1 - b2);

        // Normalize to positive numerator.
        if (num < 0) {
            num = -num;
            den1 = -den1;
            den2 = -den2;
        }

        // Numerator is zero -> Check for parallel or coinciding lines.
        if (num == 0) {
            if ((b1 - b2) * (c1 - a2) != (a1 - a2) * (d1 - b2)) return false;
            if (a1 == a2) {
                [a1, b1] = [b1, a1];
                [a2, b2] = [b2, a2];
                [c1, d1] = [d1, c1];
                [c2, d2] = [d2, c2];
            }
            if (a1 > a2) [a1, a2] = [a2, a1];
            if (c1 > c2) [c1, c2] = [c2, c1];
            return ((a1 <= c2) && (a2 >= c1));
        }

        // Standard check.
        return (den1 >= 0) && (den1 <= num) && (den2 >= 0) && (den2 <= num);

    }

    static intersectsLine(r, lineStart, lineEnd) {
        var p1 = r.p1();
        var p2 = new Phaser.Math.Vector2(r.getRight(), r.top);
        var p3 = r.p2();
        var p4 = new Phaser.Math.Vector2(r.left, r.getBottom());

        if (Collision.lineIntersectsLine(p1, p2, lineStart, lineEnd)) return true;
        if (Collision.lineIntersectsLine(p2, p3, lineStart, lineEnd)) return true;
        if (Collision.lineIntersectsLine(p3, p4, lineStart, lineEnd)) return true;
        if (Collision.lineIntersectsLine(p4, p1, lineStart, lineEnd)) return true;

        return false;
    }
}