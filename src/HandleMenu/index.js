const vscode = require("vscode");
const fs = require("fs");
const path = require("path");
const MenuService = require("./MenuService");
const { getHandleMenuHtml } = require("./webviewHtml");
const { loadProjectDbConnections } = require("../UpdatePackage/UpdateSqlService");
const AppDataPathHelper = require("../TreeFile/AppDataPathHelper");
const { buildCommandUpdateScripts } = require("../UpdatePackage/UpdateMenuService");
const TranslatedText = require("../Translate/Translate");
const { resolveProjectFromConfigDb } = require("../UpdatePackage/ConfigDbService");
const { addGroupPanel, registerGroupPanels } = require("../TreeFile/GroupPanels");
const OpenLinkByChrome = require("../TreeFile/BrowserHandle/OpenLinkByChrome");
const { listMenuFiles } = require("./menuFiles");
const { toUnc } = require("../Utils/toUnc");
const { readSettings, saveSetting } = require("../Utils/userSettings");
const { listObjects, objectScript, editableScript } = require("./sqlBrowser");
const { inspectFieldTarget, applyFieldCustomizations, applyIndexCustomization, syncLogTable } = require("./fieldCustomize");
const { deleteStruct, hasAlterTableAddColumn } = require("../TreeFile/ContextMenuActions/DeleteStruct");
const { loadDeclarationIndex } = require("../UpdatePackage/DeclarationIndex");
const { listTables, tableInfo } = require("./tableInfo");
const { CODEMIRROR } = require("./queryTab");
const { executeSqlVisual } = require("../DBQuery/QueryDatabaseVisualResult");
const QueryResultPanel = require("../DBQuery/QueryResultPanel");
const { formatSql } = require("../FormatSQL/engine");
const { normalizeSqlFormatConfig } = require("../FormatSQL/config");
const { getMailConfig, saveMailConfig, testConnection, sendMail } = require("../Mail/MailService");
const { reloadMailWatcher } = require("../Mail/MailWatcher");

const CUSTOM_SUFFIX = /\s*\(C\)\s*$/i;
const panels = new Map(); // root -> { panel, state }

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
    const subject = `[${info.currDept || "FSD"}] XIN SOURCE FBO`;
    const body = [
        "Nhờ anh cung cấp source FBO với thông tin sau:",
        `• Dự án: ${project}`,
        `• Phiên bản: ${version}`,
        `• File aspx: ${pages.join(", ")}`,
        "",
        "Em cảm ơn!"
    ].join("\r\n");
    return { subject, body, text: `Title: ${subject}\r\n\r\n${body}` };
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

/** Chạy câu SQL của tab Query, hiện ở panel Query Results. */
async function runQuery(state, root, msg) {
    const conn = state.conns[msg.db];
    const started = Date.now();
    const result = await executeSqlVisual(msg.sql, conn);
    QueryResultPanel.getShared(state.context).show({
        ...result,
        executionTime: Date.now() - started,
        database: conn.database || ""
    });
    // đổi cột bảng thì xóa cache Structure của dự án, như khi chạy file .sql
    const autoDelete = vscode.workspace.getConfiguration("fbo-autocomplete").get("autoDeleteStructOnAlterTable", true);
    if (autoDelete && hasAlterTableAddColumn(msg.sql)) await deleteStruct(root, { silent: true });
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
                flushPendingScript(panel, state);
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
                    await runQuery(state, root, msg);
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
            case "setting":
                saveSetting(msg.key, msg.value);
                break;
            case "script":
                try {
                    const conn = state.conns[msg.db];
                    const [text, fieldTarget] = await Promise.all([
                        objectScript(conn, msg.name, msg.kind),
                        msg.kind === "U" ? inspectFieldTarget(conn, msg.name).catch(() => null) : Promise.resolve(null)
                    ]);
                    post({ type: "script", seq: msg.seq, text, fieldTarget });
                } catch (err) {
                    post({ type: "script", seq: msg.seq, error: err instanceof Error ? err.message : String(err) });
                }
                break;
            case "customizeFields":
                try {
                    const conn = state.conns[msg.db];
                    const res = await applyFieldCustomizations(conn, {
                        table: msg.table,
                        fields: msg.fields,
                        includeLogTables: !!msg.includeLogTables
                    });
                    const autoDelete = vscode.workspace.getConfiguration("fbo-autocomplete").get("autoDeleteStructOnAlterTable", true);
                    if (autoDelete) await deleteStruct(root, { silent: true });
                    const [text, fieldTarget] = await Promise.all([
                        objectScript(conn, msg.table, "U"),
                        inspectFieldTarget(conn, msg.table).catch(() => null)
                    ]);
                    post({ type: "customizeFieldsDone", seq: msg.seq, ...res, text, fieldTarget });
                } catch (err) {
                    post({ type: "customizeFieldsDone", seq: msg.seq, error: err instanceof Error ? err.message : String(err) });
                }
                break;
            case "customizeIndex":
                try {
                    const conn = state.conns[msg.db];
                    const res = await applyIndexCustomization(conn, {
                        table: msg.table,
                        kind: msg.kind,
                        oldName: msg.oldName,
                        newName: msg.newName,
                        cols: msg.cols,
                        isUnique: !!msg.isUnique,
                        isClustered: msg.isClustered
                    });
                    const copiedScript = Boolean(res.script);
                    if (copiedScript) await vscode.env.clipboard.writeText(res.script);
                    const autoDelete = vscode.workspace.getConfiguration("fbo-autocomplete").get("autoDeleteStructOnAlterTable", true);
                    if (autoDelete) await deleteStruct(root, { silent: true });
                    const [text, fieldTarget] = await Promise.all([
                        objectScript(conn, msg.table, "U"),
                        inspectFieldTarget(conn, msg.table).catch(() => null)
                    ]);
                    post({ type: "customizeIndexDone", seq: msg.seq, ...res, copiedScript, text, fieldTarget });
                } catch (err) {
                    post({ type: "customizeIndexDone", seq: msg.seq, error: err instanceof Error ? err.message : String(err) });
                }
                break;
            case "syncLogTable":
                try {
                    const conn = state.conns[msg.db];
                    const res = await syncLogTable(conn, { mainTable: msg.mainTable, logTable: msg.logTable });
                    const autoDelete = vscode.workspace.getConfiguration("fbo-autocomplete").get("autoDeleteStructOnAlterTable", true);
                    if (autoDelete && res.synced > 0) await deleteStruct(root, { silent: true });
                    const fieldTarget = await inspectFieldTarget(conn, msg.mainTable).catch(() => null);
                    post({ type: "syncLogTableDone", seq: msg.seq, ...res, fieldTarget });
                } catch (err) {
                    post({ type: "syncLogTableDone", seq: msg.seq, error: err instanceof Error ? err.message : String(err) });
                }
                break;
            case "queryScript": {
                const reply = { type: "queryScript", name: msg.name, db: msg.db };
                try {
                    const text = await editableScript(state.conns[msg.db], msg.name, msg.kind);
                    post({ ...reply, text });
                } catch (err) {
                    post({ ...reply, error: err instanceof Error ? err.message : String(err) });
                }
                break;
            }
            case "mail": {
                const wanted = new Set(msg.ids);
                const menus = (await MenuService.listMenus(state.conn)).filter(x => wanted.has(x.id));
                const [mail, config] = await Promise.all([
                    buildSourceMail(root, state.project, menus),
                    getMailConfig(state.context)
                ]);
                post({ type: "mail", ...mail, config });
                break;
            }
            case "mailSaveConfig": {
                try {
                    const config = await saveMailConfig(state.context, msg.config || {});
                    void reloadMailWatcher(state.context);
                    post({ type: "mailConfigSaved", ok: true, config });
                } catch (err) {
                    post({ type: "mailConfigSaved", ok: false, error: err instanceof Error ? err.message : String(err) });
                }
                break;
            }
            case "mailPickDir": {
                const picked = await vscode.window.showOpenDialog({
                    canSelectFiles: false,
                    canSelectFolders: true,
                    canSelectMany: false,
                    openLabel: "Chọn thư mục lưu file mail"
                });
                if (picked && picked[0]) {
                    post({ type: "mailDirPicked", dir: picked[0].fsPath });
                }
                break;
            }
            case "mailTestConfig": {
                try {
                    const res = await testConnection(state.context, msg.config || {});
                    post({ type: "mailTestResult", ok: true, sentFolder: res.sentFolder || "" });
                } catch (err) {
                    post({ type: "mailTestResult", ok: false, error: err instanceof Error ? err.message : String(err) });
                }
                break;
            }
            case "mailSend": {
                try {
                    const res = await sendMail(state.context, msg.mail || {});
                    post({ type: "mailSendResult", ok: true, ...res });
                } catch (err) {
                    post({ type: "mailSendResult", ok: false, error: err instanceof Error ? err.message : String(err) });
                }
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
        existing.panel.reveal(vscode.ViewColumn.Active);
        return existing;
    }
    const project = label.split(/\s*-\s*/)[0].trim() || "Menu";
    const panel = vscode.window.createWebviewPanel("fboHandleMenu", `Menu · ${project}`, vscode.ViewColumn.Active, {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.file(path.join(context.extensionPath, "src", "HandleMenu", "media"))]
    });
    const state = { project, label, context, conn: null, conns: null, pending: [] };
    panels.set(key, { panel, state });
    void context.globalState.update(`fboQueryFree:${project}`, undefined); // bỏ câu SQL bản trước đã lưu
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
    panel.webview.onDidReceiveMessage(msg => handleMessage(panel, root, state, msg));
    const asset = name => String(panel.webview.asWebviewUri(
        vscode.Uri.file(path.join(context.extensionPath, "src", "HandleMenu", "media", "codemirror", name))));
    panel.webview.html = getHandleMenuHtml(
        { css: CODEMIRROR.css.map(asset), js: CODEMIRROR.js.map(asset) }, readSettings());
    return { panel, state };
}

/** Webview đã sẵn sàng (có kết nối) thì đưa script đang chờ vào tab Query. */
function flushPendingScript(panel, state) {
    if (!state.conns || !state.pending.length) return;
    for (const script of state.pending.splice(0)) panel.webview.postMessage({ type: "queryScript", ...script });
}

/**
 * Mở màn Menu của dự án và đưa script lên đầu tab Query.
 * @param {vscode.ExtensionContext} context
 * @param {{ name: string, db: string, text: string }} script
 */
function openQueryScript(context, label, root, script) {
    const { panel, state } = openPanel(context, label, root);
    state.pending.push(script);
    flushPendingScript(panel, state);
}

/** Nhóm và thư mục gốc dự án FBO chứa file; null nếu file không thuộc dự án nào. */
function projectOfFile(filePath) {
    const helper = new AppDataPathHelper(filePath);
    const root = helper.getProjectPath();
    return root ? { label: helper.getGroupName().toUpperCase(), root } : null;
}

/** Ghi danh sách file dự án đang mở vào context key để hiện nút Query trên đúng tab editor. */
function trackProjectFiles(context) {
    const cache = new Map();
    const isProjectFile = filePath => {
        if (!cache.has(filePath)) cache.set(filePath, !!projectOfFile(filePath));
        return cache.get(filePath);
    };
    const update = () => {
        const files = vscode.window.tabGroups.all
            .flatMap(group => group.tabs)
            .map(tab => tab.input instanceof vscode.TabInputText ? tab.input.uri
                : tab.input instanceof vscode.TabInputTextDiff ? tab.input.modified : null)
            .filter(uri => uri?.scheme === "file" && isProjectFile(uri.fsPath))
            .map(uri => uri.fsPath);
        vscode.commands.executeCommand("setContext", "fbo-autocomplete.projectFiles", files);
    };
    context.subscriptions.push(vscode.window.tabGroups.onDidChangeTabs(update));
    update();
}

/** Mở màn Menu của dự án chứa file đang xem và chuyển thẳng sang tab Query. */
function openQueryTab(context, uri) {
    const filePath = (uri || vscode.window.activeTextEditor?.document.uri)?.fsPath;
    const project = filePath && projectOfFile(filePath);
    if (!project) {
        vscode.window.showWarningMessage("File này không thuộc dự án FBO nào.");
        return;
    }
    const { panel, state } = openPanel(context, project.label, project.root);
    state.pending.push({ type: "queryTab" });
    flushPendingScript(panel, state);
}

/** @param {vscode.ExtensionContext} context */
function registerHandleMenu(context) {
    registerGroupPanels(context);
    trackProjectFiles(context);
    context.subscriptions.push(
        vscode.commands.registerCommand("fbo-autocomplete.openQueryTab", uri => openQueryTab(context, uri))
    );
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

module.exports = { registerHandleMenu, openPanel, openQueryScript };
