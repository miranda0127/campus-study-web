(function () {
    const bar = document.createElement("div");
    bar.className = "campus-controls";
    const music = document.createElement("button");
    const fullscreen = document.createElement("button");
    const hint = document.createElement("span");
    hint.setAttribute("role", "status");
    music.type = fullscreen.type = "button";
    fullscreen.textContent = "全屏";
    music.textContent = "开启音乐";
    bar.append(fullscreen, music, hint);
    document.body.append(bar);

    const audio = new Audio("game/audio/campus_web_bgm.mp3");
    audio.loop = true;
    audio.preload = "none";
    let enabled = true;
    try { enabled = localStorage.getItem("campus-music") !== "muted"; } catch (_) {}
    function play() {
        return audio.play().catch(() => { music.textContent = "开启音乐"; });
    }
    audio.addEventListener("playing", () => { music.textContent = "关闭音乐"; });
    audio.addEventListener("pause", () => { music.textContent = "开启音乐"; });
    document.getElementById("canvas").addEventListener("click", () => {
        if (enabled && audio.paused) play();
    });
    music.addEventListener("click", () => {
        enabled = audio.paused;
        try { localStorage.setItem("campus-music", enabled ? "enabled" : "muted"); } catch (_) {}
        if (enabled) play();
        else audio.pause();
    });

    const active = () => document.fullscreenElement || document.webkitFullscreenElement;
    const root = document.documentElement;
    function update() { fullscreen.textContent = active() ? "退出全屏" : "全屏"; }
    document.addEventListener("fullscreenchange", update);
    document.addEventListener("webkitfullscreenchange", update);
    fullscreen.addEventListener("click", async () => {
        hint.textContent = "";
        try {
            if (active()) {
                const exit = document.exitFullscreen || document.webkitExitFullscreen;
                await exit.call(document);
            } else {
                const enter = root.requestFullscreen || root.webkitRequestFullscreen;
                if (!enter) throw new Error("Fullscreen unavailable");
                await enter.call(root);
            }
            update();
        } catch (_) {
            hint.textContent = "当前浏览器无法隐藏地址栏。可横屏游玩，iPhone 可在 Safari 分享菜单中选“添加到主屏幕”。";
        }
    });
}());
