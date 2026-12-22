(async function () {
    const files = {"archive": ["boot-game-f9fc604614-01.bin", "boot-game-f9fc604614-02.bin", "boot-game-f9fc604614-03.bin", "boot-game-f9fc604614-04.bin", "boot-game-f9fc604614-05.bin", "boot-game-f9fc604614-06.bin", "boot-game-f9fc604614-07.bin", "boot-game-f9fc604614-08.bin", "boot-game-f9fc604614-09.bin", "boot-game-f9fc604614-10.bin", "boot-game-f9fc604614-11.bin", "boot-game-f9fc604614-12.bin", "boot-game-f9fc604614-13.bin", "boot-game-f9fc604614-14.bin", "boot-game-f9fc604614-15.bin", "boot-game-f9fc604614-16.bin", "boot-game-f9fc604614-17.bin", "boot-game-f9fc604614-18.bin", "boot-game-f9fc604614-19.bin", "boot-game-f9fc604614-20.bin", "boot-game-f9fc604614-21.bin", "boot-game-f9fc604614-22.bin", "boot-game-f9fc604614-23.bin", "boot-game-f9fc604614-24.bin", "boot-game-f9fc604614-25.bin", "boot-game-f9fc604614-26.bin", "boot-game-f9fc604614-27.bin", "boot-game-f9fc604614-28.bin", "boot-game-f9fc604614-29.bin", "boot-game-f9fc604614-30.bin", "boot-game-f9fc604614-31.bin", "boot-game-f9fc604614-32.bin", "boot-game-f9fc604614-33.bin", "boot-game-f9fc604614-34.bin", "boot-game-f9fc604614-35.bin", "boot-game-f9fc604614-36.bin", "boot-game-f9fc604614-37.bin", "boot-game-f9fc604614-38.bin", "boot-game-f9fc604614-39.bin", "boot-game-f9fc604614-40.bin", "boot-game-f9fc604614-41.bin", "boot-game-f9fc604614-42.bin"], "wasm": ["boot-wasm-f999416970-01.bin", "boot-wasm-f999416970-02.bin", "boot-wasm-f999416970-03.bin", "boot-wasm-f999416970-04.bin", "boot-wasm-f999416970-05.bin", "boot-wasm-f999416970-06.bin"], "data": ["boot-data-64c6dade93-01.bin", "boot-data-64c6dade93-02.bin", "boot-data-64c6dade93-03.bin", "boot-data-64c6dade93-04.bin", "boot-data-64c6dade93-05.bin", "boot-data-64c6dade93-06.bin"]};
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
