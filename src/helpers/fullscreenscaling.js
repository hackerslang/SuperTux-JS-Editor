const configuredGames = new WeakSet();

export function requestFullscreenKeyboardLock(viewport = window) {
    const keyboard = viewport.navigator.keyboard;
    if (!keyboard || typeof keyboard.lock !== 'function') {
        console.warn('Keyboard lock is unavailable; Escape will exit fullscreen.');
        return;
    }

    keyboard.lock(['Escape']).catch(error => {
        console.warn('Unable to lock Escape; it will exit fullscreen:', error);
    });
}

export function configureFullscreenScaling(game, viewport = window) {
    if (configuredGames.has(game)) return;
    configuredGames.add(game);

    const scale = game.scale;
    const canvas = game.canvas;
    const unlockKeyboard = () => {
        const keyboard = viewport.navigator.keyboard;
        if (keyboard && typeof keyboard.unlock === 'function') keyboard.unlock();
    };
    let windowedStyle;

    const resizeFullscreen = () => {
        if (!windowedStyle) return;

        const width = viewport.innerWidth;
        const height = viewport.innerHeight;
        const zoom = Math.max(width / scale.gameSize.width, height / scale.gameSize.height) * (1 + Number.EPSILON);
        const displayWidth = Math.floor(scale.gameSize.width * zoom);
        const displayHeight = Math.floor(scale.gameSize.height * zoom);
        canvas.style.marginLeft = `${Math.floor((width - displayWidth) / 2)}px`;
        canvas.style.marginTop = `${Math.floor((height - displayHeight) / 2)}px`;
        scale.setZoom(zoom);
    };

    const enterFullscreen = () => {
        if (!windowedStyle) {
            windowedStyle = {
                zoom: scale.zoom,
                marginLeft: canvas.style.marginLeft,
                marginTop: canvas.style.marginTop,
                display: canvas.style.display
            };
            canvas.style.display = 'block';
        }
        resizeFullscreen();
    };

    const leaveFullscreen = () => {
        unlockKeyboard();
        if (!windowedStyle) return;

        canvas.style.marginLeft = windowedStyle.marginLeft;
        canvas.style.marginTop = windowedStyle.marginTop;
        canvas.style.display = windowedStyle.display;
        const zoom = windowedStyle.zoom;
        windowedStyle = undefined;
        scale.setZoom(zoom);
    };

    scale.on(Phaser.Scale.Events.ENTER_FULLSCREEN, enterFullscreen);
    scale.on(Phaser.Scale.Events.LEAVE_FULLSCREEN, leaveFullscreen);
    scale.on(Phaser.Scale.Events.FULLSCREEN_FAILED, unlockKeyboard);
    scale.on(Phaser.Scale.Events.FULLSCREEN_UNSUPPORTED, unlockKeyboard);
    viewport.addEventListener('resize', resizeFullscreen);
    game.events.once(Phaser.Core.Events.DESTROY, () => {
        unlockKeyboard();
        scale.off(Phaser.Scale.Events.ENTER_FULLSCREEN, enterFullscreen);
        scale.off(Phaser.Scale.Events.LEAVE_FULLSCREEN, leaveFullscreen);
        scale.off(Phaser.Scale.Events.FULLSCREEN_FAILED, unlockKeyboard);
        scale.off(Phaser.Scale.Events.FULLSCREEN_UNSUPPORTED, unlockKeyboard);
        viewport.removeEventListener('resize', resizeFullscreen);
        configuredGames.delete(game);
    });
}
