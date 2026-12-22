(async function () {
    const files = {"archive": ["boot-game-f9fc604614-01.bin", "boot-game-f9fc604614-02.bin", "boot-game-f9fc604614-03.bin", "boot-game-f9fc604614-04.bin", "boot-game-f9fc604614-05.bin", "boot-game-f9fc604614-06.bin", "boot-game-f9fc604614-07.bin", "boot-game-f9fc604614-08.bin", "boot-game-f9fc604614-09.bin", "boot-game-f9fc604614-10.bin", "boot-game-f9fc604614-11.bin", "boot-game-f9fc604614-12.bin", "boot-game-f9fc604614-13.bin", "boot-game-f9fc604614-14.bin", "boot-game-f9fc604614-15.bin", "boot-game-f9fc604614-16.bin", "boot-game-f9fc604614-17.bin", "boot-game-f9fc604614-18.bin", "boot-game-f9fc604614-19.bin", "boot-game-f9fc604614-20.bin", "boot-game-f9fc604614-21.bin", "boot-game-f9fc604614-22.bin", "boot-game-f9fc604614-23.bin", "boot-game-f9fc604614-24.bin", "boot-game-f9fc604614-25.bin", "boot-game-f9fc604614-26.bin", "boot-game-f9fc604614-27.bin", "boot-game-f9fc604614-28.bin", "boot-game-f9fc604614-29.bin", "boot-game-f9fc604614-30.bin", "boot-game-f9fc604614-31.bin", "boot-game-f9fc604614-32.bin", "boot-game-f9fc604614-33.bin", "boot-game-f9fc604614-34.bin", "boot-game-f9fc604614-35.bin", "boot-game-f9fc604614-36.bin", "boot-game-f9fc604614-37.bin", "boot-game-f9fc604614-38.bin", "boot-game-f9fc604614-39.bin", "boot-game-f9fc604614-40.bin", "boot-game-f9fc604614-41.bin", "boot-game-f9fc604614-42.bin"], "wasm": ["boot-wasm-f999416970-01.bin", "boot-wasm-f999416970-02.bin", "boot-wasm-f999416970-03.bin", "boot-wasm-f999416970-04.bin", "boot-wasm-f999416970-05.bin", "boot-wasm-f999416970-06.bin"], "data": ["boot-data-64c6dade93-01.bin", "boot-data-64c6dade93-02.bin", "boot-data-64c6dade93-03.bin", "boot-data-64c6dade93-04.bin", "boot-data-64c6dade93-05.bin", "boot-data-64c6dade93-06.bin"], "rawWasm": ["boot-wasm-raw-fef3568881-01.bin", "boot-wasm-raw-fef3568881-02.bin", "boot-wasm-raw-fef3568881-03.bin", "boot-wasm-raw-fef3568881-04.bin", "boot-wasm-raw-fef3568881-05.bin", "boot-wasm-raw-fef3568881-06.bin", "boot-wasm-raw-fef3568881-07.bin", "boot-wasm-raw-fef3568881-08.bin", "boot-wasm-raw-fef3568881-09.bin", "boot-wasm-raw-fef3568881-10.bin", "boot-wasm-raw-fef3568881-11.bin", "boot-wasm-raw-fef3568881-12.bin", "boot-wasm-raw-fef3568881-13.bin", "boot-wasm-raw-fef3568881-14.bin", "boot-wasm-raw-fef3568881-15.bin", "boot-wasm-raw-fef3568881-16.bin", "boot-wasm-raw-fef3568881-17.bin", "boot-wasm-raw-fef3568881-18.bin", "boot-wasm-raw-fef3568881-19.bin", "boot-wasm-raw-fef3568881-20.bin", "boot-wasm-raw-fef3568881-21.bin"], "rawData": ["boot-data-raw-b19ecdbe94-01.bin", "boot-data-raw-b19ecdbe94-02.bin", "boot-data-raw-b19ecdbe94-03.bin", "boot-data-raw-b19ecdbe94-04.bin", "boot-data-raw-b19ecdbe94-05.bin", "boot-data-raw-b19ecdbe94-06.bin", "boot-data-raw-b19ecdbe94-07.bin", "boot-data-raw-b19ecdbe94-08.bin", "boot-data-raw-b19ecdbe94-09.bin", "boot-data-raw-b19ecdbe94-10.bin", "boot-data-raw-b19ecdbe94-11.bin", "boot-data-raw-b19ecdbe94-12.bin", "boot-data-raw-b19ecdbe94-13.bin", "boot-data-raw-b19ecdbe94-14.bin", "boot-data-raw-b19ecdbe94-15.bin"]};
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
    const supported = () => typeof DecompressionStream === "function" &&
        typeof Blob.prototype.stream === "function";
    let useCompressed = supported();

    async function download(path) {
        let reason;
        for (let attempt = 0; attempt < 3; attempt++) {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 40000);
            try {
                const reply = await fetch(path, {signal: controller.signal, credentials: "omit"});
                if (!reply.ok) throw new Error("HTTP " + reply.status);
                const part = await reply.blob();
                if (!part.size) throw new Error("文件为空");
                return part;
            } catch (error) {
                reason = error.name === "AbortError" ? "下载超时" : error.message;
            } finally {
                clearTimeout(timer);
            }
        }
        throw new Error(path + "（" + reason + "）");
    }

    async function fetchMissing(paths) {
        const queue = paths.filter(path => !downloaded.has(path));
        let completed = paths.length - queue.length;
        let failure;
        function update() {
            progressBar.value = 100 * completed / paths.length;
            progressText.textContent = "正在加载校园副本 " + completed + "/" + paths.length;
        }
        update();
        async function work() {
            while (queue.length && !failure) {
                const path = queue.shift();
                try {
                    downloaded.set(path, await download(path));
                    completed++;
                    update();
                } catch (error) {
                    failure = error;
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
