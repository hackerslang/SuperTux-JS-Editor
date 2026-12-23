import { Rect } from '../math/rect.js';

export class SecretArea {
    constructor(scene, config, layers) {
        this.scene = scene;
        this.bounds = new Rect({ left: config.x, top: config.y, width: config.width, height: config.height });
        this.message = config.message || 'You found a secret area!';
        this.layers = layers;
        this.discovered = false;
    }

    update(player) {
        if (this.discovered || player.killed || !this.bounds.overlaps(player.getBbox())) {
            return;
        }

        this.discovered = true;
        this.scene.sectorSecretsFound++;

        for (const layer of this.layers) {
            this.scene.tweens.add({ targets: layer, alpha: 0, duration: 1000 });
        }

        const camera = this.scene.cameras.main;
        const text = this.scene.add.text(camera.width / 2, camera.height / 2, this.message, {
            fontFamily: 'SuperTux-Medium',
            fontSize: '24px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setScrollFactor(0).setDepth(20000);
        this.scene.time.delayedCall(3500, () => text.destroy());
        this.scene.events.emit('secret-discovered', this);
    }
}
