// @ts-nocheck

/**
 * Sau lần search cuối `idleMs` (mặc định 5 phút): xóa kết quả, tắt watcher, giải phóng index RAM.
 * Search lại: nạp lại từ LevelDB + đối chiếu đĩa + bật lại watcher (giống mới mở IDE).
 */
class GroupFileIdleController {
    /**
     * @param {{
     *   idleMs?: number,
     *   onIdle: () => void,
     *   onWake: (groupRoot: string) => Promise<void>,
     * }} deps
     */
    constructor(deps) {
        this.idleMs = Number(deps.idleMs || 5 * 60 * 1000);
        this.onIdle = deps.onIdle;
        this.onWake = deps.onWake;
        this.idle = false;
        this.timer = null;
        /** @type {Promise<void>|null} */
        this.wakePromise = null;
    }

    /** Gọi trước mỗi search của user. */
    async beforeSearch(groupRoot) {
        this._clearTimer();
        if (this.wakePromise) {
            await this.wakePromise;
            return;
        }
        if (!this.idle) return;
        this.idle = false;
        this.wakePromise = Promise.resolve()
            .then(() => this.onWake(groupRoot))
            .catch((err) => console.warn("[FBO Idle] wake error:", err && err.message ? err.message : err))
            .finally(() => {
                this.wakePromise = null;
            });
        await this.wakePromise;
    }

    /** Gọi sau mỗi search / hoạt động của user: đặt lại đồng hồ. */
    arm() {
        this._clearTimer();
        this.timer = setTimeout(() => {
            this.timer = null;
            this.idle = true;
            try {
                this.onIdle();
            } catch (err) {
                console.warn("[FBO Idle] idle error:", err && err.message ? err.message : err);
            }
        }, this.idleMs);
        if (typeof this.timer.unref === "function") this.timer.unref();
    }

    /** Đánh dấu trạng thái idle đã được bật lại bởi nơi khác (vd Symbol). */
    markAwake() {
        this.idle = false;
    }

    _clearTimer() {
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }
    }

    dispose() {
        this._clearTimer();
    }
}

module.exports = GroupFileIdleController;
