export class Cursor {
    constructor(config) {
        this.scene = config.scene;
        this.currentCursor = "default";

        this.defaultCursorTexture = "./assets/images/ui/cursor/mousecursor.png";
        this.linkCursorTexture = "./assets/images/ui/cursor/mousecursor-link-32.png";
        this.downCursorTexture = "./assets/images/ui/cursor/mousecursor-click.png";
        this.defaultCursorStyle = `url(${this.defaultCursorTexture}), default`;
        this.linkCursorStyle = `url(${this.linkCursorTexture}), ${this.defaultCursorStyle}`;
        this.downCursorStyle = `url(${this.downCursorTexture}), ${this.defaultCursorStyle}`;

        this.idleTimeout = 3000;
        this.idleTimer = this.idleTimeout;

        this.isInMenu = this.scene.isInMenu || false;
        this.autoHide = config.autoHide ?? !this.isInMenu;
        this.hoveringLink = false;

        this.scene.input.on('pointermove', this.onMove, this);

        this.setDefaultCursor();
    }

    setDefaultCursor() {
        this.scene.input.setDefaultCursor(this.defaultCursorStyle);
        this.currentCursor = "default";
        this.hoveringLink = false;
    }

    setCursorLink(bool) {
        this.hoveringLink = bool;
        if (this.currentCursor === "hidden" || this.currentCursor === "link-down") return;
        if (bool && this.currentCursor !== "link-hover") {
            this.scene.input.setDefaultCursor(this.linkCursorStyle);
            this.currentCursor = "link-hover";
        } else if (!bool && this.currentCursor !== "default") {
            this.setDefaultCursor();
        }
    }

    setCursorDown() {
        if (this.currentCursor !== "link-down") {
            this.scene.input.setDefaultCursor(this.downCursorStyle);
            this.currentCursor = "link-down";
        }
    }

    setCursorUp() {
        if (this.hoveringLink) {
            this.currentCursor = "default";
            this.setCursorLink(true);
        } else {
            this.setDefaultCursor();
        }
    }

    showCursorAgain() {
        const hoveringLink = this.hoveringLink;
        this.setDefaultCursor();
        if (hoveringLink) this.setCursorLink(true);
        this.idleTimer = this.idleTimeout;
    }

    hideCursor() {
        if (this.currentCursor !== "link-down") {
            this.scene.input.setDefaultCursor('none');
            this.currentCursor = "hidden";
        }
    }

    onMove() {
        this.idleTimer = this.idleTimeout;
        if (this.currentCursor === "hidden") {
            this.showCursorAgain();
        }
    }

    update(time, delta) {
        if (this.idleTimer > 0) {
            this.idleTimer -= delta;
        }

        if (this.currentCursor === "link-down") {
            this.idleTimer = this.idleTimeout;
        }

        if (this.idleTimer <= 0 && this.autoHide) {
            this.hideCursor();
        }
    }

    destroy() {
        this.scene.input.off('pointermove', this.onMove, this);
        this.scene.input.setDefaultCursor('default');
    }
}