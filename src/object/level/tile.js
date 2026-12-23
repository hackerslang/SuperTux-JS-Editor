import { Sector } from './sector.js';
import { Rect } from '../../math/rect.js';

export var TileType = {
    // solid tile that is indestructible by Tux
    SOLID: 0x0001,
    // uni-directional solid tile
    UNISOLID: 0x0002,
    // slope tile
    SLOPE: 0x0010,
    // interesting flags (the following are passed to gameobjects)
    FIRST_INTERESTING_FLAG: 0x0100,
    // an ice brick that makes tux sliding more than usual
    ICE: 0x0100,
    // a water tile in which tux starts to swim
    WATER: 0x0200,
    // a tile that hurts Tux if he touches it
    // to be used for spikes?? I think not, because spikes are sprites!
    HURTS: 0x0400,
    // for lava: WATER, HURTS, FIRE, for lava?? I think not!
    FIRE: 0x0800,
    // a walljumping trigger tile, to be used?? I think not, we use sprites & classes for that!
    WALLJUMP: 0x1000,
}

export class SlopeTiles {
    constructor(config) {

    }
}

export class Tile {
    constructor(config) {
        this.index = config.index;
        this.attributes = config.attributes;
        this.data = config.data;

        this.isTile = true;
    }

    isSlope() {
        return this.attributes & TileType.SLOPE;
    }

    static getTileBbox(x, y) {
        return new Rect({ left: x * 32, top: y * 32, right: (x + 1) * 32, bottom: (y + 1) + 32 });
    }

    getBbox() {
        return new Rect({ left: this.x * 32, top: this.y * 32, right: (this.x + 1) * 32, bottom: (this.y + 1) + 32 });
    }

    static getTilesOverlapping(rect) {

        var left = Math.max(0, Math.floor(rect.left / 32));
        var right = Math.min(Math.floor(Sector.getCurrentSector().sectorWidth / 32), Math.ceil(rect.getRight() / 32));
        var top = Math.max(0, Math.floor(rect.top / 32));
        var bottom = Math.min(Math.floor(Sector.getCurrentSector().sectorHeight / 32), Math.ceil(rect.getBottom() / 32));

        return new Rect({ left: left, top: top, right: right, bottom: bottom });
    }

    static getTileAtInside(x, y) {
        const tileX = Math.floor(x / 32);
        const tileY = Math.floor(y / 32);

        return Tile.getTileAt(tileX, tileY);
    }

    static getTileAt(x, y, i) {
        if (i === undefined) { i = 0; }

        const sector = Sector.getCurrentSector();
        const sectorData = sector.sectorData;
        const tileMap = sectorData.tilemaps[i];
        const row = tileMap?.data?.[y];
        if (!row || x < 0 || x >= row.length) return null;

        const tileIndex = row[x];
        if (typeof tileIndex === 'string') {
            const industrial = /^ind-(\d+)$/.exec(tileIndex);
            const metadata = sector.industrialTileMetadata;
            if (!industrial || sectorData.climbableTiles?.includes(tileIndex) || !metadata) return null;

            const index = Number(industrial[1]);
            if (metadata.attributes?.[index] === undefined) return null;
            return new Tile({ index, attributes: metadata.attributes[index], data: metadata.datas?.[index] });
        }
        if (typeof tileIndex !== 'number' || tileIndex < 0) return null;

        const tilesets = tileMap.tilesets ?? sectorData.tilesets ?? [];
        let selected = null;

        for (const tileset of tilesets) {
            if (tileset.firstgid <= tileIndex &&
                (tileset.lastgid == null || tileIndex <= tileset.lastgid) &&
                (!selected || tileset.firstgid > selected.firstgid)) {
                selected = tileset;
            }
        }

        const localIndex = selected && tileIndex - selected.firstgid;
        if (!selected || selected.attributes?.[localIndex] === undefined) return null;

        return new Tile({
            index: tileIndex,
            attributes: selected.attributes[localIndex],
            data: selected.datas?.[localIndex]
        });
    }

    isSolid() {
        return (this.attributes & TileType.SOLID) != 0;
    }

    isUniSolid() {
        return (this.attributes & TileType.UNISOLID) != 0;
    }

    static _tilesetsWithDataAndAttributes = null;
    static _tilesetPromise = null;

    static getTileDataAndAttributes() {
        if (this._tilesetsWithDataAndAttributes) return this._tilesetsWithDataAndAttributes;
        if (this._tilesetPromise) return this._tilesetPromise;

        this._tilesetPromise = (async () => {
            var currentSector = Sector.getCurrentSector();
            var sectorData = currentSector.sectorData;
            var tilesets = sectorData.tilesets;
            var newTilesets = [];

            for (var i = 0; i < tilesets.length; i++) {
                var tileset = tilesets[i];
                var tileJsonUrl = tileset.jsonUrl;

                if (tileJsonUrl === undefined) {
                    tileJsonUrl = tileset.value.substring(0, tileset.value.lastIndexOf('.')) + '.json';
                }

                if (tileJsonUrl !== null) {
                    try {
                        const response = await fetch(tileJsonUrl);
                        if (!response.ok) continue;
                        const json = await response.json();
                        tileset.attributes = json.attributes;
                        tileset.datas = json.datas;
                    } catch (error) {
                        continue;
                    }
                }

                newTilesets.push(tileset);
            }

            this._tilesetsWithDataAndAttributes = newTilesets;
            return newTilesets;
        })();

        return this._tilesetPromise;
    }

    //static getSlopeTiles() {
    //    var tilesetsWithAttributes = this.getTileDataAndAttributes();
    //    var slopeTiles = [];

    //    for (var i = 0; i < tilesetsWithAttributes.length; i++) {
    //        var tileset = tilesetsWithAttributes[i];

    //        if (tileset.attributes === undefined || tileset.datas === undefined) { continue; }

    //        var attributes = tileset.attributes;
    //        var datas = tileset.datas;
    //        var start = 0;
    //        var end = tileset.lastgid - tileset.firstgid;

    //        for (var j = start; j < end && j < attributes.length && j < datas.length; j++) {
    //            var attribute = attributes[j];
    //            var slopeData = datas[j];

    //            if (attribute & TileType.SLOPE) {
    //                var slopeTile = new Tile({
    //                    index: tileset.firstgid + j,
    //                    attributes: attribute,
    //                    data: slopeData
    //                });

    //                slopeTiles.push(slopeTile);
    //            }
    //        }
    //    }

    //    return slopeTiles;
    //}
}