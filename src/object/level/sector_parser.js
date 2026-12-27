import { Sector } from './sector.js';
import { validateWeather, WEATHER_DEFAULTS } from '../weather_layers.js';

export class SectorParser {
    static fromNothing(level, name = 'main') {
        const width = 40;
        const height = 25;

        return this.fromData({
            key: name,
            name,
            tilesets: [{
                name: 'Snow',
                value: './assets/tilemaps/snow/convex.png',
                firstgid: 1,
                margin: 0,
                spacing: 0
            }],
            tilemaps: [{
                data: Array.from({ length: height }, () => Array(width).fill(0)),
                solid: true
            }],
            playerPosition: { x: 3, y: 10 },
            objects: [],
            creatures: []
        }, level);
    }

    static fromData(sectorData, level) {
        if (!sectorData || typeof sectorData !== 'object' || Array.isArray(sectorData)) {
            throw new TypeError('Sector data must be an object');
        }

        let data = sectorData;
        if (sectorData.tilemaps === undefined && sectorData.data !== undefined) {
            const tilemap = { data: sectorData.data, solid: true };
            if (sectorData.fillTilesForegrounds !== undefined) {
                tilemap.fillTilesForegrounds = sectorData.fillTilesForegrounds;
            }
            data = { ...sectorData, tilemaps: [tilemap] };
        }

        if (!Array.isArray(data.tilemaps) || data.tilemaps.length === 0) {
            throw new TypeError('Sector data must contain at least one tilemap');
        }

        for (const [index, tilemap] of data.tilemaps.entries()) {
            const rows = tilemap && tilemap.data;
            if (!Array.isArray(rows) || rows.length === 0 ||
                !Array.isArray(rows[0]) || rows[0].length === 0 ||
                rows.some(row => !Array.isArray(row) || row.length !== rows[0].length)) {
                throw new TypeError(`Sector tilemap ${index} must contain a non-empty rectangular tile grid`);
            }
        }

        if (data.weatherLayers !== undefined) {
            if (!Array.isArray(data.weatherLayers)) throw new TypeError('Sector weatherLayers must be an array');
            for (const layer of data.weatherLayers) {
                if (!layer || typeof layer !== 'object' || Array.isArray(layer) ||
                    !Object.hasOwn(WEATHER_DEFAULTS, layer.type)) {
                    throw new TypeError('Sector contains an unknown weather layer');
                }
                validateWeather({ ...WEATHER_DEFAULTS[layer.type], ...layer });
            }
        }

        return new Sector(data, level);
    }
}
