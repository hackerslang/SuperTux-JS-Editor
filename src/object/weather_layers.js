// Adapted from SuperTux's snow, rain, cloud particle systems and thunderstorm.
// Copyright (C) 2006 Matthias Braun, Christoph Sommer
// Copyright (C) 2020 A. Semphris; 2024 bruhmoent
// Licensed under GPL-3.0-or-later; see LICENSE.
// https://github.com/SuperTux/supertux/tree/master/src/object

export const WEATHER_DEFAULTS = {
    snow: { enabled: true, 'z-pos': 100, epsilon: 0.5, spin_speed: 60, state_length: 5, wind_speed: 30 },
    rain: { enabled: true, 'z-pos': 100, intensity: 1, angle: 45, speed: 1 },
    thunderstorm: { running: true, 'z-pos': 500, interval: 10 },
    clouds: { enabled: true, 'z-pos': 128, intensity: 15, fog_opacity: 0, x_speed: 1, y_speed: 0 }
};

export const WEATHER_FIELDS = {
    snow: [['epsilon', 'Epsilon'], ['spin_speed', 'Spin speed'], ['state_length', 'State length'], ['wind_speed', 'Wind speed']],
    rain: [['intensity', 'Intensity'], ['angle', 'Angle'], ['speed', 'Speed']],
    thunderstorm: [['interval', 'Interval']],
    clouds: [['intensity', 'Amount'], ['fog_opacity', 'Fog opacity (%)'], ['x_speed', 'X speed'], ['y_speed', 'Y speed']]
};

export function validateWeather(layer) {
    if (!Object.hasOwn(WEATHER_DEFAULTS, layer.type)) throw new TypeError('Unknown weather type.');
    const enabledKey = layer.type === 'thunderstorm' ? 'running' : 'enabled';
    if (typeof layer[enabledKey] !== 'boolean') throw new TypeError('Weather enabled/running must be a boolean.');
    if (!Number.isSafeInteger(layer['z-pos'])) throw new TypeError('Z-pos must be an integer.');
    if (!WEATHER_FIELDS[layer.type].every(([key]) => Number.isFinite(layer[key]))) {
        throw new TypeError('Weather settings must be numbers.');
    }
    if ((layer.type === 'snow' && (layer.epsilon < 0 || layer.state_length <= 0)) ||
        (layer.type === 'rain' && (layer.intensity < 0 || layer.intensity > 5 || layer.speed < 0)) ||
        (layer.type === 'thunderstorm' && layer.interval <= 0) ||
        (layer.type === 'clouds' && (!Number.isInteger(layer.intensity) || layer.intensity < 0 ||
            layer.intensity > 500 || layer.fog_opacity < 0 || layer.fog_opacity > 100))) {
        throw new RangeError('Weather values are out of range.');
    }
}

export function preloadWeather(scene) {
    for (const name of ['snow0', 'snow1', 'snow2', 'rain0', 'rain1', 'cloud']) {
        if (!scene.textures.exists(`weather:${name}`)) {
            scene.load.image(`weather:${name}`, `./assets/images/particles/${name}.png`);
        }
    }
}

const random = (min, max) => min + Math.random() * (max - min);
const wrap = (value, min, max) => min + ((value - min) % (max - min) + max - min) % (max - min);

export function createWeatherLayer(scene, data, container = null) {
    const config = { ...WEATHER_DEFAULTS[data.type], ...data };
    validateWeather(config);
    const root = scene.add.container(0, 0).setDepth(config['z-pos']);
    if (container) container.add(root);
    const view = scene.cameras.main.worldView;
    const particles = [];
    const active = config.type === 'thunderstorm' ? config.running : config.enabled;
    const count = !active ? 0 : config.type === 'snow' ? Math.ceil(view.width * 2 / 10) :
        config.type === 'rain' ? Math.ceil(view.width * 2 * config.intensity / 6) :
        config.type === 'clouds' ? config.intensity : 0;
    for (let i = 0; i < count; i++) {
        const variant = config.type === 'snow' ? Math.floor(random(0, 3)) : Math.floor(random(0, 2));
        const key = config.type === 'clouds' ? 'cloud' : `${config.type}${variant}`;
        const sprite = scene.add.image(random(view.x, view.right), random(view.y, view.bottom), `weather:${key}`);
        root.add(sprite);
        particles.push({
            sprite, anchor: sprite.x, drift: 0, wobble: 0,
            speed: config.type === 'clouds' ? -random(25, 54) :
                config.type === 'rain' ? (variant + 1) * 45 + random(0, 3.6) :
                    6.32 * (1 + (2 - variant) / 2 + random(0, 1.8)),
            size: Math.pow(variant + 3, 4), spin: random(-config.spin_speed || 0, config.spin_speed || 0)
        });
    }
    const overlay = scene.add.graphics();
    root.add(overlay);
    let elapsed = 0;
    let flash = 0;
    let windTime = 0;
    let wind = 0;
    const update = (dt = 0) => {
        const camera = scene.cameras.main.worldView;
        const seconds = Math.min(Math.max(dt, 0), 0.1);
        overlay.clear();
        if (!active) return;
        if (config.type === 'thunderstorm') {
            elapsed += seconds;
            if (elapsed >= config.interval + 2) {
                elapsed -= config.interval + 2;
                flash = 1.3;
            }
            if (flash > 0) {
                overlay.fillStyle(0xffffff, Math.min(0.9, flash / 1.3 * 0.9));
                overlay.fillRect(camera.x, camera.y, camera.width, camera.height);
                flash = Math.max(0, flash - seconds);
            }
            return;
        }
        const fog = config.type === 'clouds' ? config.fog_opacity / 100 :
            config.type === 'rain' ? Math.max(0, (config.intensity - 1) / 4 * 0.6) : 0;
        if (fog > 0) {
            overlay.fillStyle(0x4d6166, fog);
            overlay.fillRect(camera.x, camera.y, camera.width, camera.height);
        }
        if (config.type === 'snow') {
            windTime -= seconds;
            if (windTime <= 0) {
                wind = random(-config.wind_speed, 0);
                windTime = random(0.1, config.state_length);
            }
        }
        for (const particle of particles) {
            const sprite = particle.sprite;
            if (config.type === 'snow') {
                particle.drift += (wind - particle.drift) / particle.size + random(-config.epsilon, config.epsilon);
                particle.anchor += particle.drift * seconds;
                particle.wobble = (particle.wobble + 0.02 * (particle.anchor - sprite.x) +
                    random(-config.epsilon, config.epsilon)) * 0.99;
                sprite.x += particle.wobble * seconds * 10;
                sprite.y += particle.speed * seconds * 10;
                sprite.angle += particle.spin * seconds;
            } else if (config.type === 'rain') {
                const angle = config.angle * Math.PI / 180;
                const movement = particle.speed * seconds * 10 * config.speed * Math.SQRT2;
                sprite.x -= movement * Math.sin(angle);
                sprite.y += movement * Math.cos(angle);
                sprite.angle = config.angle - 45;
            } else {
                sprite.x += particle.speed * seconds * config.x_speed;
                sprite.y += particle.speed * seconds * config.y_speed;
            }
            const marginX = sprite.width || 16;
            const marginY = sprite.height || 16;
            const wrappedX = wrap(sprite.x, camera.x - marginX, camera.right + marginX);
            particle.anchor += wrappedX - sprite.x;
            sprite.x = wrappedX;
            sprite.y = wrap(sprite.y, camera.y - marginY, camera.bottom + marginY);
        }
    };
    update();
    return { update, destroy: () => root.destroy(true) };
}
