function field(entry, name) {
    return entry.find(value => Array.isArray(value) && value[0] === name);
}

function imageSpec(entry) {
    for (const name of ['editor-images', 'images', 'image']) {
        const values = field(entry, name)?.slice(1);
        if (!values) continue;
        const region = values.find(value => Array.isArray(value) && value[0] === 'region');
        const path = region?.[1] || values.flat(Infinity).find(value =>
            typeof value === 'string' && /\.(?:png|jpe?g|webp)$/i.test(value));
        if (path) return { path: `./assets/images/${path}`, region };
    }
    return null;
}

function catalogTiles(catalog) {
    if (!Array.isArray(catalog) || catalog[0] !== 'supertux-tiles') {
        throw new TypeError('Invalid SuperTux tiles catalog');
    }
    const result = new Map();
    for (const entry of catalog) {
        if (!Array.isArray(entry) || (entry[0] !== 'tile' && entry[0] !== 'tiles')) continue;
        const image = imageSpec(entry);
        const ids = entry[0] === 'tile' ? [Number(field(entry, 'id')?.[1])] :
            (field(entry, 'ids')?.slice(1).flat(Infinity).map(Number) || []);
        const width = entry[0] === 'tile' ? 1 : Number(field(entry, 'width')?.[1]);
        const height = entry[0] === 'tile' ? 1 : Number(field(entry, 'height')?.[1]);
        if (!Number.isSafeInteger(width) || width < 1 || !Number.isSafeInteger(height) ||
            height < 1 || ids.length !== width * height || ids.some(id => !Number.isSafeInteger(id))) {
            throw new Error('Invalid tile definition in SuperTux catalog');
        }
        const attributes = field(entry, 'attributes')?.slice(1).flat(Infinity);
        const datas = field(entry, 'datas')?.slice(1).flat(Infinity);
        const flags = [['solid', 1], ['unisolid', 2], ['ice', 256], ['water', 512],
            ['hurts', 1024], ['fire', 2048], ['walljump', 4096]]
            .reduce((mask, [name, flag]) => mask | (field(entry, name)?.[1] === '#t' ? flag : 0), 0);
        ids.forEach((id, index) => {
            if (id <= 0) return;
            result.set(id, {
                path: image?.path,
                x: Number(image?.region?.[2] ?? 0) + (index % width) * 32,
                y: Number(image?.region?.[3] ?? 0) + Math.floor(index / width) * 32,
                width: image?.region && entry[0] === 'tile' ? Number(image.region[4]) : 32,
                height: image?.region && entry[0] === 'tile' ? Number(image.region[5]) : 32,
                fullImage: entry[0] === 'tile' && !image?.region,
                attributes: Number(attributes?.[index] ?? flags),
                data: Number(datas?.[index] ?? field(entry, 'data')?.[1] ?? 0)
            });
        });
    }
    return result;
}

export async function prepareSectorWithCatalog(sectorData, catalog, getImageSize) {
    const definitions = catalogTiles(catalog);
    const used = new Set();
    for (const layer of sectorData.tilemaps) {
        for (const row of layer.data) {
            for (const id of row) if (Number.isSafeInteger(id) && id > 0) used.add(id);
        }
    }
    const tilesets = [];
    const mapping = new Map();
    const groups = new Map();
    let firstgid = 1;
    for (const id of [...used].sort((a, b) => a - b)) {
        const tile = definitions.get(id);
        if (!tile?.path) throw new Error(`Catalog tile ${id} has no image`);
        let group = groups.get(tile.path);
        if (!group) {
            const size = await getImageSize(tile.path);
            const columns = Math.floor(size.width / 32);
            const rows = Math.floor(size.height / 32);
            if (!columns || !rows) throw new Error(`Invalid tile image size: ${tile.path}`);
            group = { size, columns, rows, sets: [] };
            groups.set(tile.path, group);
        }
        if (tile.x % 32 || tile.y % 32 || tile.width !== 32 || tile.height !== 32 ||
            tile.x + 32 > group.size.width || tile.y + 32 > group.size.height ||
            (tile.fullImage && (group.size.width !== 32 || group.size.height !== 32))) {
            throw new Error(`Catalog tile ${id} cannot be represented as a 32px Phaser tile`);
        }
        const index = tile.y / 32 * group.columns + tile.x / 32;
        let set = group.sets.find(item => !item.ids.has(index));
        if (!set) {
            const count = group.columns * group.rows;
            set = {
                ids: new Set(),
                tileset: {
                    name: `catalog-${tilesets.length + 1}`, value: tile.path,
                    firstgid, lastgid: firstgid + count - 1, margin: 0, spacing: 0,
                    jsonUrl: null, attributes: Array(count).fill(0), datas: Array(count).fill(0)
                }
            };
            group.sets.push(set);
            tilesets.push(set.tileset);
            firstgid += count;
        }
        set.ids.add(index);
        set.tileset.attributes[index] = tile.attributes;
        set.tileset.datas[index] = tile.data;
        mapping.set(id, set.tileset.firstgid + index);
    }
    const output = JSON.parse(JSON.stringify(sectorData));
    output.tilesets = tilesets;
    output.catalogTileIds = Object.fromEntries([...mapping].map(([id, gid]) => [gid, id]));
    for (const layer of output.tilemaps) {
        delete layer.tilesets;
        layer.data = layer.data.map(row => row.map(id => mapping.get(id) ?? id));
    }
    if (output.data !== undefined) output.data = output.tilemaps[0].data;
    return output;
}

export function restoreCatalogTileIds(sectorData) {
    if (sectorData.catalogTileIds === undefined) return sectorData;
    const mapping = sectorData.catalogTileIds;
    if (!mapping || typeof mapping !== 'object' || Array.isArray(mapping)) {
        throw new TypeError('Invalid catalog tile ID mapping');
    }
    const output = JSON.parse(JSON.stringify(sectorData));
    for (const layer of output.tilemaps) {
        layer.data = layer.data.map(row => row.map(gid => {
            if (!Number.isSafeInteger(gid) || gid <= 0) return gid;
            const id = mapping[gid];
            if (!Number.isSafeInteger(id) || id <= 0) throw new Error(`Missing catalog ID for tile ${gid}`);
            return id;
        }));
    }
    if (output.data !== undefined) output.data = output.tilemaps[0].data;
    delete output.catalogTileIds;
    return output;
}
