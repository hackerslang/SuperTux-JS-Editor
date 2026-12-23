export class Timer {
    constructor() {
        this.period = 0;
        this.cycleStart = 0;
        this.cyclePause = 0;
        this.cyclic = false;
        this.gameTime = 0;
    }

    start(period, cyclic) {
        this.period = period;
        this.cyclic = cyclic;
        this.cycleStart = this.gameTime;
        this.cyclePause = 0;
    }

    stop() {
        this.start(0);
    }

    update(time, delta) {
        this.gameTime = time;
    }

    check() {
        if (this.period == 0)
            return false;

        if (this.gameTime - this.cycleStart >= this.period) {
            if (this.cyclic) {
                this.cycleStart = this.gameTime - fmodf(this.gameTime - this.cycleStart, this.period);
            } else {
                this.period = 0;
            }
            return true;
        }

        return false;
    }

    pause() {
        var left = getTimeLeft();
        this.stop();
        this.cyclePause = left;
    }

    resume() {
        this.start(this.cyclePause);
    }

    getPeriod() {
        return this.period;
    }

    getTimeLeft() {
        return this.period - (this.gameTime - this.cycleStart);
    }

    getTimeGone() {
        return this.gameTime - this.cycleStart;
    }

    getProgress() {
        return this.getTimeGone() / this.getPeriod();
    }

    started() {
        return (this.period != 0 && this.getTimeLeft() > 0); 
    }

    paused() {
        return this.cyclePause != 0;
    }
}