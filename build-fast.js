const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const esbuild = require("esbuild");

// Run: node build-fast.js
//   FBO_FORCE_NPM_INSTALL=1 — cài lại node_modules production của thư mục đóng gói.
// Đóng gói từ bản sao trong .pack/app nên không sửa package.json, .vscodeignore, node_modules của dự án.

const root = __dirname;
const stage = path.join(root, ".pack", "app");
const depsStamp = path.join(root, ".pack", "deps.json");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

/* Chỉ native + ripgrep (external khi bundle) — AG Grid nằm trong media/vendor. */
const runtimeDeps = {
    "level-rocksdb": pkg.dependencies["level-rocksdb"] || "^5.0.0",
    rocksdb: pkg.dependencies.rocksdb || "^5.2.1",
    "@vscode/ripgrep": pkg.dependencies["@vscode/ripgrep"] || "^1.15.9",
};

const exec = (command, cwd = root) => execSync(command, { stdio: "inherit", cwd });

async function step(label, fn) {
    const started = Date.now();
    console.log(`▶ ${label}`);
    await fn();
    console.log(`✓ ${label} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
}

/** Thay style-loader + css-loader: import CSS thành đoạn gắn thẻ <style> lúc chạy. */
const injectCss = {
    name: "inject-css",
    setup(build) {
        build.onLoad({ filter: /\.css$/ }, async args => {
            const css = await fs.promises.readFile(args.path, "utf8");
            return {
                loader: "js",
                contents: `const s = document.createElement("style"); s.textContent = ${JSON.stringify(css)}; ` +
                    "document.head.appendChild(s);",
            };
        });
    },
};

function bundleAll() {
    const common = {
        absWorkingDir: root,
        bundle: true,
        minify: true,
        logLevel: "warning",
        define: { "process.env.NODE_ENV": '"production"' },
    };
    const webview = (entry, outfile) => esbuild.build({
        ...common,
        entryPoints: [entry],
        outfile,
        platform: "browser",
        format: "iife",
        target: "es2020",
        sourcemap: true,
        plugins: [injectCss],
    });
    return Promise.all([
        esbuild.build({
            ...common,
            entryPoints: {
                extension: "src/extension.js",
                CheckLegacyWorker: "src/CheckLegacy/CheckLegacyWorker.js",
                "AnalystXML.worker": "src/TreeFile/BrowserHandle/AnalystXML.worker.js",
            },
            outdir: "src/dist",
            platform: "node",
            format: "cjs",
            target: "node20",
            keepNames: true,
            external: ["vscode", "rocksdb", "level-rocksdb", "@vscode/ripgrep"],
        }),
        webview("src/PreviewForm/media/src/main.js", "src/PreviewForm/media/bundle.js"),
        webview("src/FormulaPreview/media/src/App.jsx", "src/FormulaPreview/media/bundle.js"),
    ]);
}

function copyRuntimeFiles() {
    const files = [
        "AnalystXML.js",
        "OpenBrowser.js",
        "AnalystASPX.js",
        "syncDBOpenBrowser.js",
        "OpenLinkByChrome.js",
    ];
    for (const name of files) {
        const src = path.join(root, "src/TreeFile/BrowserHandle", name);
        if (fs.existsSync(src)) fs.copyFileSync(src, path.join(root, "src/dist", name));
        else console.warn(`⚠ File không tìm thấy: ${src}`);
    }
    exec("node scripts/vendor-ag-grid.js");
}

/** Chép dự án sang thư mục đóng gói (giữ node_modules đã cài); phần loại trừ còn lại do .vscodeignore lo. */
function syncStage() {
    fs.mkdirSync(stage, { recursive: true });
    for (const name of fs.readdirSync(stage)) {
        if (name !== "node_modules") fs.rmSync(path.join(stage, name), { recursive: true, force: true });
    }
    const skipTop = new Set(["node_modules", ".git", ".pack", ".cursor", ".agents", ".vscode", ".vscode-test",
        "scripts", "PivotExcel", "_vsix_inspect", "nul", "package.json", "package-lock.json"]);
    // cache máy dev, chunk cũ của webpack, sourcemap
    const skipPath = /^src\/(Database\/(entity-cache-leveldb|TreeFileCache)(\/|$)|Database\/extensionKey\.dat$|dist\/\d+\.extension\.js$)|\.map$/;
    const filter = src => !skipPath.test(path.relative(root, src).replace(/\\/g, "/"));
    for (const name of fs.readdirSync(root)) {
        if (skipTop.has(name) || name.endsWith(".vsix") || name.startsWith(".codegraph")) continue;
        fs.cpSync(path.join(root, name), path.join(stage, name), { recursive: true, filter });
    }
    const staged = { ...pkg, main: "./src/dist/extension.js", dependencies: runtimeDeps, devDependencies: {} };
    fs.writeFileSync(path.join(stage, "package.json"), JSON.stringify(staged, null, 2));
}

function installRuntimeDeps() {
    const wanted = JSON.stringify(runtimeDeps);
    const installed = fs.existsSync(depsStamp) ? fs.readFileSync(depsStamp, "utf8") : "";
    const force = process.env.FBO_FORCE_NPM_INSTALL === "1";
    if (!force && installed === wanted && fs.existsSync(path.join(stage, "node_modules"))) {
        console.log("  dependencies không đổi, dùng lại node_modules đã cài.");
        return;
    }
    fs.rmSync(depsStamp, { force: true });
    fs.rmSync(path.join(stage, "node_modules"), { recursive: true, force: true });
    exec("npm install --omit=dev --no-audit --no-fund --no-package-lock", stage);
    fs.writeFileSync(depsStamp, wanted);
}

/** Thiếu native module hoặc bundle thì dừng, không xuất VSIX hỏng. */
function assertRuntimeDepsIntact() {
    const required = [
        "node_modules/level-rocksdb/level-rocksdb.js",
        "node_modules/rocksdb/leveldown.js",
        "node_modules/rocksdb/prebuilds/win32-x64/node.napi.node",
        "node_modules/abstract-leveldown/package.json",
        "node_modules/levelup/package.json",
        "node_modules/level-packager/package.json",
        "node_modules/node-gyp-build/package.json",
        "node_modules/@vscode/ripgrep/lib/index.js",
        "src/dist/extension.js",
        "src/PreviewForm/media/bundle.js",
        "src/FormulaPreview/media/bundle.js",
        "src/FormulaPreview/media/preview.html",
        "src/HandleMenu/media/codemirror/codemirror.js",
    ];
    // ripgrep mới đặt rg.exe ở package theo nền tảng, bản cũ đặt trong bin
    const newRg = "node_modules/@vscode/ripgrep-win32-x64/bin/rg.exe";
    required.push(fs.existsSync(path.join(stage, newRg)) ? newRg : "node_modules/@vscode/ripgrep/bin/rg.exe");

    const missing = required.filter(rel => !fs.existsSync(path.join(stage, rel)));
    if (missing.length) throw new Error(`Thiếu file runtime bắt buộc:\n - ${missing.join("\n - ")}`);
}

async function run() {
    const started = Date.now();
    await step("Bundle (esbuild)", bundleAll);
    await step("Copy BrowserHandle + AG Grid", copyRuntimeFiles);
    await step("Chép sang .pack/app", syncStage);
    await step("Dependencies production", installRuntimeDeps);
    assertRuntimeDepsIntact();
    await step("Đóng gói VSIX", () => {
        const vsce = path.join(root, "node_modules/@vscode/vsce/vsce");
        const out = path.join(root, `${pkg.name}-${pkg.version}.vsix`);
        exec(`node "${vsce}" package --allow-package-secrets gcp --out "${out}"`, stage);
    });
    console.log(`✅ Hoàn tất trong ${((Date.now() - started) / 1000).toFixed(1)}s`);
}

run().catch(err => {
    console.error("❌", err.message || err);
    process.exit(1);
});
