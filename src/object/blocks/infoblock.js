import { Block } from './block.js';

export class InfoBlock extends Block {
    constructor(config) {
        super({ ...config, key: config.key || 'info-block' });

        this.scene = config.scene;
        this.player = config.player;
        this.id = config.id;
        this.content = config.message ?? config.content ?? '';
        this.message = typeof this.content === 'string' ? this.content : String(this.content);
        this.fadeTransition = config.fadeTransition ?? config.fadetransition ?? true;
        this.frontColor = config.frontColor ?? config.frontcolor ?? 0x99b3cc;
        this.backColor = config.backColor ?? config.backcolor ?? 0x202832;
        this.roundness = config.roundness ?? 16;
        this.transitionProgress = 0;
        this.targetProgress = 0;
        this.activationCooldown = 0;

        this.setTexture(config.key || 'info-block');
        this.setOrigin(0, 0);
        this.body.setVelocity(0, 0);
        this.body.setAllowGravity(false);
        this.body.setImmovable(true);
        this.body.setCollideWorldBounds(false);
        this.body.setSize(32, 32);
        this.body.setOffset(0, 0);

        this.popupWidth = 416;
        this.popupText = this.scene.add.text(8, 8, this.message, {
            fontFamily: 'SuperTux-Medium',
            fontSize: '18px',
            color: '#101820',
            stroke: '#1c1c2e',
            strokeThickness: 1,
            shadow: {
                offsetX: 2,
                offsetY: 2,
                color: '#000000',
                blur: 2,
                stroke: true,
                fill: true
            },
            wordWrap: { width: 400 },
            lineSpacing: 4
        }).setOrigin(0, 0);
        this.popupHeight = Math.max(this.popupText.height + 16, 48);

        this.popupBackground = this.scene.add.graphics();
        this.popupBackground.fillStyle(this.backColor, 1);
        this.popupBackground.fillRoundedRect(0, 0, this.popupWidth, this.popupHeight, this.roundness + 4);
        this.popupBackground.fillStyle(this.frontColor, 1);
        this.popupBackground.fillRoundedRect(4, 4, this.popupWidth - 8, this.popupHeight - 8, this.roundness);

        this.infoPopup = this.scene.add.container(0, 0, [this.popupBackground, this.popupText]);
        this.infoPopup.setDepth(10000);
        this.infoPopup.setVisible(false);
    }

    update(time, delta) {
        super.update(time, delta);

        this.activationCooldown = Math.max(0, this.activationCooldown - delta);
        if (this.targetProgress > 0 && this.player?.body) {
            const distance = Phaser.Math.Distance.Between(
                this.body.center.x,
                this.body.center.y,
                this.player.body.center.x,
                this.player.body.center.y
            );
            if (distance > 128) {
                this.hideInfoTooltip();
            }
        }

        const transitionSpeed = this.fadeTransition ? 2 : 5;
        const step = transitionSpeed * delta / 1000;
        if (this.transitionProgress < this.targetProgress) {
            this.transitionProgress = Math.min(this.targetProgress, this.transitionProgress + step);
        } else if (this.transitionProgress > this.targetProgress) {
            this.transitionProgress = Math.max(this.targetProgress, this.transitionProgress - step);
        }

        if (this.infoPopup) {
            this.infoPopup.setAlpha(this.fadeTransition ? this.transitionProgress : 1);
            const scale = this.fadeTransition ? 1 : Math.max(this.transitionProgress, 0.01);
            this.infoPopup.setScale(scale);
            if (this.transitionProgress === 0 && this.targetProgress === 0) {
                this.infoPopup.setVisible(false);
            }
        }
    }

    hit(player) {
        if (this.activationCooldown > 0) {
            return;
        }

        this.activationCooldown = 250;
        this.startBounce(player);
        this.toggleInfoTooltip();
    }

    playerHitEvents() {
        this.toggleInfoTooltip();
    }

    toggleInfoTooltip() {
        if (this.targetProgress > 0) {
            this.hideInfoTooltip();
        } else {
            this.showInfoTooltip();
        }
    }

    showInfoTooltip() {
        if (!this.message.trim()) {
            return;
        }

        for (const block of this.scene.blocks || []) {
            if (block !== this && block instanceof InfoBlock) {
                block.hideInfoTooltip();
            }
        }

        const camera = this.scene.cameras.main;
        const view = camera.worldView;
        const centerX = this.body.center.x;
        const x = Phaser.Math.Clamp(centerX - this.popupWidth / 2, view.x + 8, view.right - this.popupWidth - 8);
        const y = Math.max(this.body.top - this.popupHeight - 16, view.y + 8);

        this.infoPopup.setPosition(x, y);
        this.infoPopup.setVisible(true);
        this.targetProgress = 1;
    }

    hideInfoTooltip() {
        this.targetProgress = 0;
    }

    destroy(fromScene) {
        if (this.infoPopup) {
            this.infoPopup.destroy();
            this.infoPopup = null;
        }
        super.destroy(fromScene);
    }
}
