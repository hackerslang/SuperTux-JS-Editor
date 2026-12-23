export var CameraMode = {
    NORMAL: 0,
    MANUAL: 1,
    FREE: 2,
    AUTOSCROLL: 3,
    SCROLLTO: 4
};

export class TuxCamera {
    constructor(config) {
        this.camera = config.camera;
        this.player = config.player;

        this.CAMERA_EPSILON = .00001;
        this.HORIZONTAL_MARGIN = 196.; // 6 tiles.
        this.VERTICAL_MARGIN = 196.; // 6 tiles.
        this.PEEK_ADD_HORIZONTAL_MARGIN = 320.; // 10 tiles.
        this.PEEK_ADD_VERTICAL_MARGIN = 320.; // 10 tiles.
        this.peekX = 0;
        this.peekY = 0;

        /* 0 = no movement, 1 = no smooth adaptation. */
        this.MULTIPLAYER_CAM_WEIGHT = 0.1;

        let modeName = config.modeName || "normal";

        if (modeName == "normal") {
            this.mode = CameraMode.NORMAL;
        }
        else if (modeName == "autoscroll") {
            this.mode = CameraMode.AUTOSCROLL;

            //this.initPath(reader, true);
        }
        else if (modeName == "manual") {
            this.mode = CameraMode.MANUAL;
        }
        else if (modeName == "free") {
            this.mode = CameraMode.FREE;
        }
        else {
            this.mode = CameraMode.NORMAL;
            console.log(`invalid camera mode '${modeName}' found in worldfile.`);
        }

        let defaultMode = this.mode;

        this.name = config.name || "Camera";
    }

    setMode(mode) {
        if (mode == "normal")
            this.mode = CameraMode.NORMAL;
        else if (mode == "manual")
            this.mode = CameraMode.MANUAL;
        else if (mode == "free")
            this.mode = CameraMode.FREE;
        else
            console.log(`Camera mode '${mode}' unknown.`);
    }

    update(delta) {
        // For use by camera position prediction
        //this.lastScale = this.getCurrentScale();
        //this.lastTranslation = this.getTranslation();

        // Fetch the current screen size from the VideoSystem. The main loop always
        // processes input and window events, updates game logic, and then draws zero
        // or more frames, in that order, so this screen size will be used by the next
        // draw() operation.
        //this.screenSize = Sizef(static_cast < float > (SCREEN_WIDTH), static_cast < float > (SCREEN_HEIGHT)) / get_current_scale();

        // Minimum scale should be set during the update sequence; else, reset it.
        this.enforceMinimumScale = false;

        switch (this.mode) {
            case CameraMode.NORMAL:
                // if (Sector:: current() && Sector:: current() -> get_object_count < Player > () > 1)
                // {
                //     update_scroll_normal_multiplayer(dt_sec);
                // } else {
                    this.updateScrollNormal(delta);
                //}
                break;
            case CameraMode.MANUAL:
                this.keepInBounds(this.translation);
                break;
            case CameraMode.AUTOSCROLL:
                this.updateScrollAutoscroll(delta);
                break;
            case CameraMode.SCROLLTO:
                this.updateScrollTo(delta);
                break;
            case CameraMode.FREE:
            default:
                break;
          }

        // this.updateScale(delta);
        // this.updateShake();
        // this.updateEarthquake();
    }

    updateScrollNormal(delta) {
        if (delta < this.CAMERA_EPSILON)
            return;

        if (!this.player.isDying) {
            let controller = this.player.getKeyController();
            let horizontal = (controller.hold("peek-left") ? 1 : 0) - (controller.hold("peek-right") ? 1 : 0);
            let vertical = (controller.hold("peek-up") ? 1 : 0) - (controller.hold("peek-down") ? 1 : 0);
            let targetX = horizontal * this.camera.width / this.camera.zoom * 3;
            let targetY = vertical * this.camera.height / this.camera.zoom * 2;
            let weight = 1 - Math.pow(0.9, delta / (1000 / 60));

            this.peekX += (targetX - this.peekX) * weight;
            this.peekY += (targetY - this.peekY) * weight;

            this.camera.setFollowOffset(this.peekX, this.peekY);
        }
    }
}