(async function () {
    const files = {"archive": ["boot-game-01.bin", "boot-game-02.bin", "boot-game-03.bin", "boot-game-04.bin", "boot-game-05.bin", "boot-game-06.bin", "boot-game-07.bin", "boot-game-08.bin", "boot-game-09.bin", "boot-game-10.bin", "boot-game-11.bin", "boot-game-12.bin", "boot-game-13.bin", "boot-game-14.bin", "boot-game-15.bin", "boot-game-16.bin", "boot-game-17.bin", "boot-game-18.bin", "boot-game-19.bin", "boot-game-20.bin", "boot-game-21.bin", "boot-game-22.bin", "boot-game-23.bin", "boot-game-24.bin", "boot-game-25.bin", "boot-game-26.bin", "boot-game-27.bin", "boot-game-28.bin", "boot-game-29.bin", "boot-game-30.bin", "boot-game-31.bin", "boot-game-32.bin", "boot-game-33.bin", "boot-game-34.bin", "boot-game-35.bin", "boot-game-36.bin", "boot-game-37.bin", "boot-game-38.bin", "boot-game-39.bin", "boot-game-40.bin", "boot-game-41.bin", "boot-game-42.bin"], "wasm": ["boot-wasm-01.bin", "boot-wasm-02.bin", "boot-wasm-03.bin", "boot-wasm-04.bin", "boot-wasm-05.bin", "boot-wasm-06.bin"], "data": ["boot-data-01.bin", "boot-data-02.bin", "boot-data-03.bin", "boot-data-04.bin", "boot-data-05.bin", "boot-data-06.bin"]};
    const progressBox = document.getElementById("statusDiv");
    const progressText = document.getElementById("statusTextDiv");
    const progressBar = document.getElementById("statusProgress");
    const queue = Object.values(files).flat();
    const total = queue.length;
    const downloaded = new Map();
    progressBox.classList.remove("hidden");
    progressText.textContent = "正在加载校园副本，请稍候…";

    async function download(path) {
        for (let attempt = 0; attempt < 3; attempt++) {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 25000);
            try {
                const reply = await fetch(path, { signal: controller.signal, credentials: "omit" });
                if (!reply.ok) throw new Error("HTTP " + reply.status);
                return await reply.blob();
            } catch (error) {
                if (attempt === 2) throw error;
            } finally {
                clearTimeout(timeout);
            }
        }
    }

    async function work() {
        while (queue.length) {
            const path = queue.shift();
            downloaded.set(path, await download(path));
            progressBar.value = 100 * downloaded.size / total;
            progressText.textContent = "正在加载校园副本 " + downloaded.size + "/" + total;
        }
    }

    function collect(names) {
        const result = new Blob(names.map((name) => downloaded.get(name)));
        names.forEach((name) => downloaded.delete(name));
        return result;
    }

    async function decompress(blob) {
        return new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    }

    try {
        await Promise.all(Array.from({ length: 4 }, work));
        window.campusGameArchive = collect(files.archive);
        const [wasm, data] = await Promise.all([decompress(collect(files.wasm)), decompress(collect(files.data))]);
        Module.wasmBinary = new Uint8Array(wasm);
        let preloaded = data;
        Module.getPreloadedPackage = () => {
            const result = preloaded;
            preloaded = null;
            return result;
        };
        const script = document.createElement("script");
        script.src = "renpy.js";
        script.onerror = () => {
            progressText.textContent = "游戏启动文件未加载，刷新网页可以重试。";
        };
        document.body.appendChild(script);
    } catch (error) {
        console.error(error);
        progressText.textContent = "游戏资源加载失败。请使用最新版浏览器，检查网络后刷新重试。";
    }
}());
