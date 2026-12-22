(async function () {
    const files = {"archive": ["boot-game-4a131820f7-01.bin", "boot-game-4a131820f7-02.bin", "boot-game-4a131820f7-03.bin", "boot-game-4a131820f7-04.bin", "boot-game-4a131820f7-05.bin", "boot-game-4a131820f7-06.bin", "boot-game-4a131820f7-07.bin", "boot-game-4a131820f7-08.bin", "boot-game-4a131820f7-09.bin", "boot-game-4a131820f7-10.bin", "boot-game-4a131820f7-11.bin", "boot-game-4a131820f7-12.bin", "boot-game-4a131820f7-13.bin", "boot-game-4a131820f7-14.bin", "boot-game-4a131820f7-15.bin", "boot-game-4a131820f7-16.bin", "boot-game-4a131820f7-17.bin", "boot-game-4a131820f7-18.bin"], "wasm": ["boot-wasm-f999416970-01.bin", "boot-wasm-f999416970-02.bin", "boot-wasm-f999416970-03.bin", "boot-wasm-f999416970-04.bin", "boot-wasm-f999416970-05.bin", "boot-wasm-f999416970-06.bin"], "data": ["boot-data-64c6dade93-01.bin", "boot-data-64c6dade93-02.bin", "boot-data-64c6dade93-03.bin", "boot-data-64c6dade93-04.bin", "boot-data-64c6dade93-05.bin", "boot-data-64c6dade93-06.bin"], "rawWasm": ["boot-wasm-raw-fef3568881-01.bin", "boot-wasm-raw-fef3568881-02.bin", "boot-wasm-raw-fef3568881-03.bin", "boot-wasm-raw-fef3568881-04.bin", "boot-wasm-raw-fef3568881-05.bin", "boot-wasm-raw-fef3568881-06.bin", "boot-wasm-raw-fef3568881-07.bin", "boot-wasm-raw-fef3568881-08.bin", "boot-wasm-raw-fef3568881-09.bin", "boot-wasm-raw-fef3568881-10.bin", "boot-wasm-raw-fef3568881-11.bin", "boot-wasm-raw-fef3568881-12.bin", "boot-wasm-raw-fef3568881-13.bin", "boot-wasm-raw-fef3568881-14.bin", "boot-wasm-raw-fef3568881-15.bin", "boot-wasm-raw-fef3568881-16.bin", "boot-wasm-raw-fef3568881-17.bin", "boot-wasm-raw-fef3568881-18.bin", "boot-wasm-raw-fef3568881-19.bin", "boot-wasm-raw-fef3568881-20.bin", "boot-wasm-raw-fef3568881-21.bin"], "rawData": ["boot-data-raw-b19ecdbe94-01.bin", "boot-data-raw-b19ecdbe94-02.bin", "boot-data-raw-b19ecdbe94-03.bin", "boot-data-raw-b19ecdbe94-04.bin", "boot-data-raw-b19ecdbe94-05.bin", "boot-data-raw-b19ecdbe94-06.bin", "boot-data-raw-b19ecdbe94-07.bin", "boot-data-raw-b19ecdbe94-08.bin", "boot-data-raw-b19ecdbe94-09.bin", "boot-data-raw-b19ecdbe94-10.bin", "boot-data-raw-b19ecdbe94-11.bin", "boot-data-raw-b19ecdbe94-12.bin", "boot-data-raw-b19ecdbe94-13.bin", "boot-data-raw-b19ecdbe94-14.bin", "boot-data-raw-b19ecdbe94-15.bin"]};
    const progressBox = document.getElementById("statusDiv");
    const progressText = document.getElementById("statusTextDiv");
    const progressBar = document.getElementById("statusProgress");
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "重试加载";
    retry.hidden = true;
    progressBox.append(retry);
    progressBox.classList.remove("hidden");
    const downloaded = new Map();
    const partial = new Map();
    let activePaths = [];
    let lastUpdate = 0;
    const supported = () => typeof DecompressionStream === "function" &&
        typeof Blob.prototype.stream === "function";
    let useCompressed = supported();

    function showProgress(force = false) {
        const now = Date.now();
        if (!force && now - lastUpdate < 125) return;
        lastUpdate = now;
        let complete = 0;
        let bytes = 0;
        let fraction = 0;
        for (const path of activePaths) {
            const done = downloaded.get(path);
            const pending = partial.get(path);
            if (done) {
                complete++;
                bytes += done.size;
                fraction++;
            } else if (pending) {
                bytes += pending.bytes;
                fraction += pending.total ? pending.bytes / pending.total : 0;
            }
        }
        progressBar.value = 100 * fraction / activePaths.length;
        progressText.textContent = bytes
            ? "正在下载游戏 " + (bytes / 1048576).toFixed(1) + " MB（" + complete + "/" + activePaths.length + " 个文件）"
            : "正在连接游戏资源服务器，等待首批数据…";
    }

    async function download(path) {
        let reason;
        const state = partial.get(path) || {chunks: [], bytes: 0, total: 0};
        partial.set(path, state);
        for (let attempt = 0; attempt < 3; attempt++) {
            const controller = new AbortController();
            let timer;
            function resetTimeout() {
                clearTimeout(timer);
                timer = setTimeout(() => controller.abort(), 30000);
            }
            resetTimeout();
            try {
                const offset = state.bytes;
                const reply = await fetch(path, {
                    signal: controller.signal, credentials: "omit",
                    cache: attempt ? "reload" : "default",
                    headers: offset ? {"Range": "bytes=" + offset + "-"} : {},
                });
                if (!reply.ok) throw new Error("HTTP " + reply.status);
                resetTimeout();
                if (reply.status === 206) {
                    const range = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(reply.headers.get("Content-Range") || "");
                    if (!range || Number(range[1]) !== offset || (state.total && Number(range[3]) !== state.total)) {
                        state.chunks = [];
                        state.bytes = state.total = 0;
                        throw new Error("分段响应不匹配");
                    }
                    state.total = Number(range[3]);
                } else {
                    state.chunks = [];
                    state.bytes = 0;
                    state.total = Number(reply.headers.get("Content-Length")) || 0;
                }
                if (reply.body && typeof reply.body.getReader === "function") {
                    const reader = reply.body.getReader();
                    while (true) {
                        const {done, value} = await reader.read();
                        if (done) break;
                        state.chunks.push(value);
                        state.bytes += value.byteLength;
                        resetTimeout();
                        showProgress();
                    }
                } else {
                    const part = await reply.blob();
                    state.chunks.push(part);
                    state.bytes += part.size;
                }
                if (!state.bytes || (state.total && state.bytes !== state.total)) {
                    if (state.total && state.bytes > state.total) {
                        state.chunks = [];
                        state.bytes = state.total = 0;
                    }
                    throw new Error("文件未下载完整");
                }
                partial.delete(path);
                return new Blob(state.chunks);
            } catch (error) {
                if (state.total && state.bytes === state.total) {
                    partial.delete(path);
                    return new Blob(state.chunks);
                }
                reason = error.name === "AbortError" ? "下载超时" : error.message;
            } finally {
                clearTimeout(timer);
            }
        }
        throw new Error(path + "（" + reason + "）");
    }

    async function fetchMissing(paths) {
        activePaths = paths;
        const queue = paths.filter(path => !downloaded.has(path));
        let failure;
        showProgress(true);
        async function work() {
            while (queue.length) {
                const path = queue.shift();
                try {
                    downloaded.set(path, await download(path));
                    showProgress(true);
                } catch (error) {
                    failure = failure || error;
                }
            }
        }
        await Promise.all(Array.from({length: 4}, work));
        if (failure) throw failure;
    }

    const collect = names => new Blob(names.map(name => downloaded.get(name)));
    const decompress = blob => new Response(
        blob.stream().pipeThrough(new DecompressionStream("gzip"))
    ).arrayBuffer();

    async function engineFiles() {
        const wasm = useCompressed ? files.wasm : files.rawWasm;
        const data = useCompressed ? files.data : files.rawData;
        await fetchMissing([...files.archive, ...wasm, ...data]);
        if (!useCompressed) {
            return Promise.all([collect(wasm).arrayBuffer(), collect(data).arrayBuffer()]);
        }
        try {
            return await Promise.all([decompress(collect(wasm)), decompress(collect(data))]);
        } catch (error) {
            console.warn("Compressed startup unavailable, trying compatible assets.", error);
            useCompressed = false;
            files.wasm.concat(files.data).forEach(name => downloaded.delete(name));
            return engineFiles();
        }
    }

    async function start() {
        retry.hidden = true;
        try {
            const [wasm, data] = await engineFiles();
            window.campusGameArchive = collect(files.archive);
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
                script.remove();
                progressText.textContent = "游戏启动脚本未下载，请重试加载。";
                retry.hidden = false;
            };
            script.onload = () => downloaded.clear();
            document.body.appendChild(script);
        } catch (error) {
            console.error(error);
            progressText.textContent = "游戏资源未能加载：" + error.message + "。点击下方重试，已下载的文件会保留。";
            retry.hidden = false;
        }
    }
    retry.addEventListener("click", start);
    await start();
}());
