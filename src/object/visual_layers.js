import { Alignment } from './background.js';

const alignments = {
    none: Alignment.NO_ALIGNMENT, left: Alignment.LEFT_ALIGNMENT, right: Alignment.RIGHT_ALIGNMENT,
    top: Alignment.TOP_ALIGNMENT, bottom: Alignment.BOTTOM_ALIGNMENT
};

export function backgroundConfig(layer) {
    const color = Array.isArray(layer.color) ? layer.color : null;
    const channels = color ? color.slice(0, 3).map(value => Math.round(value * 255)) : null;
    return {
        alignment: alignments[layer.alignment] ?? Alignment.NO_ALIGNMENT,
        image: layer.image,
        imageTop: layer['image-top'] ?? layer.imagetop,
        imageBottom: layer['image-bottom'] ?? layer.imagebottom,
        parallaxSpeed: {
            x: layer['speed-x'] ?? layer.speedx ?? layer.speed ?? 0.5,
            y: layer['speed-y'] ?? layer.speedy ?? layer['speed-x'] ?? layer.speedx ?? layer.speed ?? 0.5
        },
        scrollSpeedX: layer['scroll-speed-x'] ?? layer.scrollspeedx ?? 0,
        scrollSpeedY: layer['scroll-speed-y'] ?? layer.scrollspeedy ?? 0,
        scrollOffsetX: (layer['scroll-offset-x'] ?? 0) + (layer.x ?? 0),
        scrollOffsetY: (layer['scroll-offset-y'] ?? 0) + (layer.y ?? 0),
        fill: layer.fill ?? false,
        depth: layer['z-pos'] ?? layer.zpos ?? layer.depth ?? -300,
        color: channels ? (channels[0] << 16 | channels[1] << 8 | channels[2]) : Number(layer.color ?? 0xffffff),
        alpha: color?.[3] ?? 1
    };
}

function gradientColor(value, legacy, fallback) {
    if (Array.isArray(value) && value.length >= 3) {
        const [r, g, b] = value.map(channel => Math.round(channel * 255));
        return { color: (r << 16) | (g << 8) | b, alpha: value[3] ?? 1 };
    }
    return { color: legacy === undefined ? fallback : Number(legacy), alpha: 1 };
}

export function createGradientLayer(scene, sector, layer, container = null) {
    const graphic = scene.add.graphics();
    if (container) container.add(graphic);
    graphic.setDepth(layer['z-pos'] ?? layer.zpos ?? layer.depth ?? -300);
    const first = gradientColor(layer.top_color, layer.topcolor, 0x80b3ff);
    const second = gradientColor(layer.bottom_color, layer.bottomcolor, 0xffffff);
    const direction = layer.direction ?? 'vertical';
    const horizontal = direction === 'horizontal' || direction === 'horizontal_sector';
    const sectorWide = direction === 'vertical_sector' || direction === 'horizontal_sector';
    const update = () => {
        const view = scene.cameras.main.worldView;
        const x = sectorWide ? 0 : view.x;
        const y = sectorWide ? 0 : view.y;
        const width = sectorWide ? sector.sectorWidth : view.width;
        const height = sectorWide ? sector.sectorHeight : view.height;
        graphic.clear();
        graphic.fillGradientStyle(first.color, horizontal ? second.color : first.color,
            horizontal ? first.color : second.color, second.color,
            first.alpha, horizontal ? second.alpha : first.alpha,
            horizontal ? first.alpha : second.alpha, second.alpha);
        graphic.fillRect(x, y, width, height);
    };
    update();
    return { update, destroy: () => graphic.destroy() };
}
