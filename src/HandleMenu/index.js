const vscode = require("vscode");
const fs = require("fs");
const path = require("path");
const MenuService = require("./MenuService");
const { getHandleMenuHtml } = require("./webviewHtml");
const { loadProjectDbConnections } = require("../UpdatePackage/UpdateSqlService");
const { buildCommandUpdateScripts } = require("../UpdatePackage/UpdateMenuService");
const TranslatedText = require("../Translate/Translate");
const { resolveProjectFromConfigDb } = require("../UpdatePackage/ConfigDbService");
const { addGroupPanel, registerGroupPanels } = require("../TreeFile/GroupPanels");
const OpenLinkByChrome = require("../TreeFile/BrowserHandle/OpenLinkByChrome");
const { listMenuFiles } = require("./menuFiles");
const { toUnc } = require("../Utils/toUnc");
const { listObjects, objectScript, editObject } = require("./sqlBrowser");
const { loadDeclarationIndex } = require("../UpdatePackage/DeclarationIndex");
const { listTables, tableInfo } = require("./tableInfo");
const { CODEMIRROR } = require("./queryTab");
const { executeSqlVisual } = require("../DBQuery/QueryDatabaseVisualResult");
const QueryResultPanel = require("../DBQuery/QueryResultPanel");
const { formatSql } = require("../FormatSQL/engine");
const { normalizeSqlFormatConfig } = require("../FormatSQL/config");

const CUSTOM_SUFFIX = /\s*\(C\)\s*$/i;
const panels = new Map();

async function toEnglish(text) {
    const source = text.replace(CUSTOM_SUFFIX, "").trim();
    const english = await new TranslatedText().trans_to_en(source);
    return CUSTOM_SUFFIX.test(text) ? `${english} (C)` : english;
}

async function readMenuImages(root) {
    const dir = path.join(root, "Images", "Menu");
    const images = {};
    let names = [];
    try {
        names = await fs.promises.readdir(dir);
    } catch {
        return images;
    }
    await Promise.all(names.filter(n => /\.png$/i.test(n)).map(async name => {
        const data = await fs.promises.readFile(path.join(dir, name));
        images[name.toLowerCase()] = `data:image/png;base64,${data.toString("base64")}`;
    }));
    return images;
}

/** <web_host>/Main/<link>?id=<wmenu_id>; config.db không có địa chỉ thì ghép từ browserBaseUrl và tên dự án. */
async function buildMenuUrl(root, project, menu) {
    const cfg = vscode.workspace.getConfiguration("fbo-autocomplete");
    const dbPath = String(cfg.get("updateConfigDbPath", "E:\\FSDStudio\\config.db") || "").trim();
    const info = await resolveProjectFromConfigDb(dbPath, project, root);
    const host = info.webHost || `${cfg.get("browserBaseUrl", "http://172.168.5.14")}/${project}/`;
    const separator = menu.link.includes("?") ? "&" : "?";
    return `${host.replace(/\/+$/, "")}/Main/${menu.link}${separator}id=${menu.id}`;
}

/** Nội dung mail xin source .xml theo trang .aspx của các menu đã chọn. */
async function buildSourceMail(root, project, menus) {
    const cfg = vscode.workspace.getConfiguration("fbo-autocomplete");
    const dbPath = String(cfg.get("updateConfigDbPath", "E:\\FSDStudio\\config.db") || "").trim();
    const info = await resolveProjectFromConfigDb(dbPath, project, root);
    // tên dự án trong config.db ghi phiên bản ở cặp ngoặc cuối, vd "CỬU VÂN LONG (FBIHRMSP30)"
    const inName = String(info.tenDa || "").match(/\(([^()]*SP\d[^()]*)\)\s*$/i);
    const version = inName ? inName[1].trim() : path.basename(root);
    const pages = [...new Set(menus.map(m => m.link).filter(link => link && link !== "."))];
    return [
        `Title: [${info.currDept || "FSD"}] XIN SOURCE FBO`,
        "",
        "Nhờ anh cung cấp source FBO với thông tin sau:",
        `• Dự án: ${project}`,
        `• Phiên bản: ${version}`,
        `• File aspx: ${pages.join(", ")}`,
        "",
        "Em cảm ơn!"
    ].join("\r\n");
}

async function openInChrome(url) {
    try {
        await OpenLinkByChrome.openUrlInChrome(url);
    } catch {
        await vscode.env.openExternal(vscode.Uri.parse(url));
    }
}

async function toggleCustom(tx, id) {
    const rows = await MenuService.run(tx, "SELECT * FROM wcommand WHERE wmenu_id = @id", { id });
    if (!rows.length) throw new Error(`Không còn menu ${id}, bấm Refresh.`);
    const menu = rows[0];
    const on = !CUSTOM_SUFFIX.test(String(menu.bar).trim());
    const mark = value => {
        const base = String(value || "").trim().replace(CUSTOM_SUFFIX, "");
        return base && on ? `${base} (C)` : base;
    };
    await MenuService.updateMenu(tx, { ...menu, id, p: menu.wmenu_id0, bar: mark(menu.bar), bar2: mark(menu.bar2) }, id);
}

const recentKey = state => `fboQueryRecent:${state.project}`;
const recentTables = state => state.context.globalState.get(recentKey(state), []);

async function addRecentTable(state, table) {
    const next = [table, ...recentTables(state).filter(t => t !== table)].slice(0, 8);
    await state.context.globalState.update(recentKey(state), next);
    return next;
}

const freeKey = state => `fboQueryFree:${state.project}`;

/** Chạy câu SQL của tab Query, hiện ở panel Query Results. */
async function runQuery(state, msg) {
    const conn = state.conns[msg.db];
    const started = Date.now();
    const result = await executeSqlVisual(msg.sql, conn);
    QueryResultPanel.getShared(state.context).show({
        ...result,
        executionTime: Date.now() - started,
        database: conn.database || ""
    });
}

async function handleMessage(panel, root, state, msg) {
    const post = data => panel.webview.postMessage(data);
    const sendList = async extra => post({ type: "data", items: await MenuService.listMenus(state.conn), ...extra });
    const inTx = fn => MenuService.withMenuTransaction(state.conn, fn);

    try {
        switch (msg.type) {
            case "ready":
            case "refresh": {
                const conns = await loadProjectDbConnections(root);
                if (!conns.sys) throw new Error(conns.error || "Thiếu kết nối SQL Sys trong Web.config.");
                state.conn = conns.sys;
                state.conns = conns;
                void loadDeclarationIndex(root); // lập chỉ mục khai báo ở nền
                await sendList({ project: state.project });
                break;
            }
            case "save": {
                const data = msg.data;
                if (msg.translate) {
                    try {
                        data.bar2 = await toEnglish(data.bar);
                    } catch {
                        // không dịch được thì giữ tiếng Anh đang nhập
                    }
                }
                const id = await inTx(tx => msg.isNew
                    ? MenuService.createMenu(tx, data, msg.sourceId, msg.autoId)
                    : MenuService.updateMenu(tx, data, msg.oldId));
                await sendList({ select: id, saved: id, moved: msg.isNew && id !== data.id ? data.id : "" });
                break;
            }
            case "prepare":
                await sendList({ select: msg.id, prepare: { id: msg.id, mode: msg.mode } });
                break;
            case "customize":
                await inTx(tx => toggleCustom(tx, msg.id));
                await sendList({ select: msg.id, customized: msg.id });
                break;
            case "reissue": {
                const menuId = await inTx(tx => MenuService.reissueMenuId(tx, msg.id));
                await sendList({ select: msg.id, note: `Đã cấp menu_id ${menuId}` });
                break;
            }
            case "delete":
                await inTx(tx => MenuService.deleteMenu(tx, msg.id));
                await sendList({ select: "", note: `Đã xóa ${msg.id}` });
                break;
            case "translate":
                try {
                    post({ type: "translated", seq: msg.seq, force: msg.force, text: await toEnglish(msg.text) });
                } catch {
                    // dịch nền lỗi thì im lặng (lúc lưu sẽ thử lại), bấm nút thì webview báo
                    if (msg.force) post({ type: "translated", seq: msg.seq, force: true, text: "" });
                }
                break;
            case "files":
                try {
                    const files = await listMenuFiles(root, msg.menu,
                        partial => post({ type: "files", seq: msg.seq, files: partial, partial: true }));
                    post({ type: "files", seq: msg.seq, files });
                } catch (err) {
                    post({ type: "files", seq: msg.seq, files: [], error: err instanceof Error ? err.message : String(err) });
                }
                break;
            case "objects":
                try {
                    post({ type: "objects", items: await listObjects(state.conns) });
                } catch (err) {
                    post({ type: "objects", items: [], error: err instanceof Error ? err.message : String(err) });
                }
                break;
            case "tables":
                try {
                    post({ type: "tables", items: await listTables(state.conns), recent: recentTables(state) });
                } catch (err) {
                    post({ type: "tables", error: err instanceof Error ? err.message : String(err) });
                }
                break;
            case "tableInfo":
                try {
                    const info = await tableInfo(state.conns, msg.table, msg.db);
                    post({ type: "tableInfo", seq: msg.seq, ...info, recent: await addRecentTable(state, `${info.db}.${msg.table}`) });
                } catch (err) {
                    post({ type: "tableInfo", seq: msg.seq, error: err instanceof Error ? err.message : String(err) });
                }
                break;
            case "runQuery":
                try {
                    await runQuery(state, msg);
                    post({ type: "queryDone" });
                } catch (err) {
                    post({ type: "queryDone", error: err instanceof Error ? err.message : String(err) });
                }
                break;
            case "columns":
                try {
                    const info = await tableInfo(state.conns, msg.table, msg.db);
                    post({ type: "columns", key: msg.key, columns: info.columns });
                } catch {
                    post({ type: "columns", key: msg.key, columns: [] });
                }
                break;
            case "formatSql": {
                const cfg = vscode.workspace.getConfiguration("fbo-autocomplete").get("formatSql");
                const res = formatSql(msg.text, normalizeSqlFormatConfig(cfg));
                const error = !res.tokenSafe || res.error ? res.error || "không an toàn" : "";
                post({ type: "formatted", seq: msg.seq, text: res.formatted, error });
                break;
            }
            case "freeLoad":
                post({ type: "freeText", ...state.context.globalState.get(freeKey(state), {}) });
                break;
            case "freeSave":
                await state.context.globalState.update(freeKey(state), { text: msg.text, db: msg.db });
                break;
            case "script":
                try {
                    post({ type: "script", seq: msg.seq, text: await objectScript(state.conns[msg.db], msg.name, msg.kind) });
                } catch (err) {
                    post({ type: "script", seq: msg.seq, error: err instanceof Error ? err.message : String(err) });
                }
                break;
            case "editObject":
                try {
                    await editObject({ context: state.context, conn: state.conns[msg.db], db: msg.db,
                        name: msg.name, type: msg.kind, groupLabel: state.label, root });
                } catch (err) {
                    vscode.window.showErrorMessage(`Không mở được ${msg.name}: ${err instanceof Error ? err.message : err}`);
                }
                break;
            case "mail": {
                const wanted = new Set(msg.ids);
                const menus = (await MenuService.listMenus(state.conn)).filter(x => wanted.has(x.id));
                const text = await buildSourceMail(root, state.project, menus);
                post({ type: "mail", text });
                break;
            }
            case "copyText":
                await vscode.env.clipboard.writeText(String(msg.text || ""));
                break;
            case "openWeb": {
                const item = (await MenuService.listMenus(state.conn)).find(x => x.id === msg.id);
                if (!item || !item.link || item.link === ".") break;
                await openInChrome(await buildMenuUrl(root, state.project, item));
                break;
            }
            case "searchSource":
                await vscode.commands.executeCommand("fbo-autocomplete.searchSource",
                    { controller: msg.controller, project: state.project, root });
                break;
            case "copyPaths":
                await vscode.env.clipboard.writeText(msg.rels.map(rel => path.resolve(root, rel)).join("\r\n"));
                break;
            case "openFiles": {
                const base = path.resolve(root).toLowerCase();
                // mở cùng nhóm với màn menu (đè lên, không tách thêm cột)
                const viewColumn = panel.viewColumn || vscode.ViewColumn.Active;
                for (const rel of msg.rels) {
                    const full = path.resolve(root, rel);
                    if (!full.toLowerCase().startsWith(base)) continue;
                    const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(full));
                    await vscode.window.showTextDocument(doc, { preview: false, viewColumn });
                }
                break;
            }
            case "openFile": {
                const full = path.resolve(root, msg.rel);
                if (!full.toLowerCase().startsWith(path.resolve(root).toLowerCase())) break;
                const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(full));
                await vscode.window.showTextDocument(doc, { preview: false, viewColumn: panel.viewColumn || vscode.ViewColumn.Active });
                break;
            }
            case "icons":
                post({ type: "icons", images: await readMenuImages(root) });
                break;
            case "copy": {
                const item = (await MenuService.listMenus(state.conn)).find(x => x.id === msg.id);
                if (!item) return;
                const scripts = buildCommandUpdateScripts({ wmenuId: item.id, menuId: item.menu_id });
                await vscode.env.clipboard.writeText(scripts.map(s => s.label).join("\r\n"));
                break;
            }
        }
    } catch (err) {
        post({ type: "error", message: err instanceof Error ? err.message : String(err) });
    }
}

function openPanel(context, label, root) {
    root = toUnc(root);
    const key = root.toLowerCase();
    const existing = panels.get(key);
    if (existing) {
        existing.reveal(vscode.ViewColumn.Active);
        return;
    }
    const project = label.split(/\s*-\s*/)[0].trim() || "Menu";
    const panel = vscode.window.createWebviewPanel("fboHandleMenu", `Menu · ${project}`, vscode.ViewColumn.Active, {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.file(path.join(context.extensionPath, "src", "HandleMenu", "media"))]
    });
    const state = { project, label, context, conn: null, conns: null };
    panels.set(key, panel);
    addGroupPanel(root, `Menu · ${project}`, panel);
    // quay lại cửa sổ VS Code hoặc tab này thì đọc lại menu (có thể vừa được sửa bằng công cụ khác)
    const sync = async () => {
        if (!state.conn || !panel.visible) return;
        try {
            panel.webview.postMessage({ type: "sync", items: await MenuService.listMenus(state.conn) });
        } catch {
            // mất kết nối tạm thời: giữ danh sách đang có
        }
    };
    const onFocus = vscode.window.onDidChangeWindowState(s => { if (s.focused) sync(); });
    const onView = panel.onDidChangeViewState(sync);
    panel.onDidDispose(() => {
        panels.delete(key);
        onFocus.dispose();
        onView.dispose();
    });
    panel.webview.onDidReceiveMessage(msg => handleMessage(panel, root, state, msg), null, context.subscriptions);
    const asset = name => String(panel.webview.asWebviewUri(
        vscode.Uri.file(path.join(context.extensionPath, "src", "HandleMenu", "media", "codemirror", name))));
    panel.webview.html = getHandleMenuHtml({ css: CODEMIRROR.css.map(asset), js: CODEMIRROR.js.map(asset) });
}

/** @param {vscode.ExtensionContext} context */
function registerHandleMenu(context) {
    registerGroupPanels(context);
    context.subscriptions.push(
        vscode.commands.registerCommand("fbo-autocomplete.openHandleMenu", group => {
            const label = typeof group?.label === "string" ? group.label : String(group?.label?.label || "");
            const root = group?.resourceUri?.fsPath || "";
            if (!root || label.toUpperCase() === "OTHER") {
                vscode.window.showWarningMessage("Vui lòng bấm nút Handle Menu trên một group dự án trong FBO Project.");
                return;
            }
            openPanel(context, label.trim(), root);
        })
    );
}

module.exports = { registerHandleMenu, openPanel };
