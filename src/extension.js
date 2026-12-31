
// Import the module and reference it with the alias vscode in your code below
const vscode = require('vscode');
const pathModule = require('path');
const fs = require('fs');
const CompletionProvider = require('./CompleteCodeWithDB/CompleteProvider');
const RenderXMLToDB = require('./CompleteCodeWithDB/renderXMLToDB');
const OpenWithVS2008 = require('./VS2008/openWithVS2008');
const ReadXMLVS2008 = require('./VS2008/ReadXMLVS2008');
const ReloadEntityBySave = require('./VS2008/ReloadEntityBySave');
const EntityHoverProvider = require("./VS2008/EntityHoverProvider");
const EntityDefinitionProvider = require("./VS2008/EntityDefinitionProvider");
const CompleteCodeByHandle = require("./CompleteCodeWithDB/CompleteCodeByHandle");
const Trans = require("./Translate/Translate")
const cnv = require("./ConvertToExcel/ConvertGridToHeader")
const TranslateAuto = require("./Translate/TranslateAuto")
const CheckLegacyCode = require("./CheckLegacy/CheckLegacyCode")
const updateSettings = require("./updateSettings")
const DBStatusBarManagerCls = require("./DBQuery/dbBar");
const QueryDatabase = require("./DBQuery/QueryDatabase_old");
const ViewPanelResult = require("./DBQuery/QueryResultPanel");
const TreeFileProvider = require("./TreeFile/TreeFileProvider");
const TreeFileProviderOneLevel = require("./TreeFile/TreeFileProviderOneLevel");
const GroupFileIdleController = require("./TreeFile/SearchFile/GroupFileIdleController");
const TreeFileProviderDynamic = require("./TreeFile/TreeFileProviderDynamic");
const { registerDirtyFileDecorations } = require("./TreeFile/DirtyFileDecoration");
const ContextMenuHandler = require("./TreeFile/ContextMenu");
const { registerUpdatePackage } = require("./UpdatePackage");
const { registerProfiler } = require("./Profiler");
const { registerAddProject } = require("./TreeFile/AddProject");
const { registerSourceSearch } = require("./SourceSearch");
const { registerHandleMenu } = require("./HandleMenu");
const { registerMailWatcher } = require("./Mail/MailWatcher");
const { registerProjectEditor } = require("./ProjectEditor");
const CheckLegacyMessage = require("./CheckLegacy/CheckLagacyMessage");
const CompleteCodeMobile = require("./CompleteCodeWithDB/Mobile/CompleteCodeMobile");
const CustomDefinition = require("./Definition/CustomDefinition");
const { toggleGrammar } = require("./HighLightSyntax/EnableGrammar.js");
const AnalystXML = require('./TreeFile/BrowserHandle/AnalystXML'); 
var Constant = require('./constant')
const showAllFileShowForm = require('./Definition/showAllFileShowForm');
const calculationProvider = require('./CalculationGridDetail/provider');
const { runCurrentSqlFileVisual } = require("./DBQuery/QueryDatabaseVisualResult");
const PeekSqlClass = require("./DBQuery/PeekSql");
const SqlObjectLinkProvider = require("./DBQuery/SqlObjectLinkProvider");
const { registerFormatXml } = require("./FormatXML/registerFormatXml");
const { registerFormatSql } = require("./FormatSQL/registerFormatSql");
const { registerDirTitleCase } = require("./DirTitleCase/registerDirTitleCase");
const { registerSilentOpen } = require("./SilentOpen");
const ConvertGridToPivotExcel = require("./ConvertToExcel/ConvertGridToPivotExcel");
const { registerConvertExcelFromUpload } = require("./ConvertExcelFromUpload");
const SearchResultTreeView = require("./TreeFile/SearchFile/SearchResultTreeView");
const { activateGroupTextSearch } = require("./TreeFile/SearchText/GroupTextSearchBootstrap");
const { registerXmlFlatPreview } = require("./ReadXMLByJS/XmlFlatPreview");
const { registerFormulaPreview } = require("./FormulaPreview");
const { registerRetrieveFlow } = require("./RetrieveFlow");
const { registerCheckingError } = require('./ReadXMLByJS/CheckingError');
const { registerFboSemanticTokens } = require('./HighLightSyntax/FboSemanticTokensProvider');
const { removeBlankRows } = require('./Utils/removeBlankRows');
const formulaHover = require('./ReadXMLByJS/FormulaHover');
const { registerCategoryHover } = require('./ReadXMLByJS/CategoryHover');
const { registerDataFormatHover } = require('./ReadXMLByJS/DataFormatHover');
const { registerGridConfigHover } = require('./ReadXMLByJS/GridConfigHover');
const EntityWatcherEngine = require('./ReadXMLByJS/EntityWatcherEngine');
const { registerWorkspaceSymbols } = require('./WorkspaceSymbol');
const { registerProjectDiff } = require('./ProjectDiff');
const { registerReferences } = require('./References');
const { registerRenameRefactor } = require('./RenameRefactor');
const { registerFieldTracer } = require('./FieldTracer');
/**
 * @param {vscode.ExtensionContext} context
 */ 
async function activate(context) { 

    var constant = new Constant(context);
    const { ensureUserDatabaseRoot } = require("./extensionDatabasePaths");
    ensureUserDatabaseRoot(context);

    // Kích hoạt Engine Watcher 2 chiều cho Entity Cache
    EntityWatcherEngine.init(context);

    // ✅ Sử dụng license check mới (by key)
   // var { checkLicense } = require('./license/checklicense');
    var { checkLicense } = require('./license/checklicense_byKey');
    var license = await checkLicense(context);
    if (!license) {
        vscode.window.showErrorMessage('❌ Invalid license. Extension disabled.');
        return;
    }

    registerFormatXml(context);
    registerFormatSql(context);
    registerDirTitleCase(context);
    // Đăng ký Query Results view trong Panel (Ctrl+J)
    ViewPanelResult.getShared(context);
    const searchResultView = new SearchResultTreeView();
    searchResultView.run(context);

    /*Tree view — chọn provider theo fbo-autocomplete.fileTreeLayout */
    const treeLayout = String(vscode.workspace.getConfiguration('fbo-autocomplete').get('fileTreeLayout', 'nested'));
    const TreeCtor =
        treeLayout === 'oneLevel'
            ? TreeFileProviderOneLevel
            : treeLayout === 'dynamic'
                ? TreeFileProviderDynamic
                : TreeFileProvider;
    const treeDataProvider = new TreeCtor();
    if (typeof treeDataProvider.setSearchResultPublisher === "function") {
        /** @param {any} result @param {any} [options] */
        const publishSearchResult = (result, options) => searchResultView.publishResult(result, options);
        treeDataProvider.setSearchResultPublisher(publishSearchResult);
    }
    if (typeof treeDataProvider.setSearchActiveGroupGetter === "function") {
        treeDataProvider.setSearchActiveGroupGetter(() => searchResultView.getActiveGroupRoot());
    }
    const tTree = Date.now();
    console.log(`[FBO_PERF_DEBUG] [extension] treeDataProvider.run START`);
    await treeDataProvider.run(context);
    console.log(`[FBO_PERF_DEBUG] [extension] treeDataProvider.run END took ${Date.now() - tTree}ms`);
    /** @param {vscode.Uri} uri */
    const beforeOpenFile = (uri) => {
        if (uri && uri.fsPath && typeof treeDataProvider.ensureFileInTree === "function") {
            treeDataProvider.ensureFileInTree(uri.fsPath);
        }
    };
    searchResultView.setBeforeOpenFile(beforeOpenFile);
    activateGroupTextSearch(context, treeDataProvider);
    registerDirtyFileDecorations(context);

    // ==== Symbol / References / Diff / Rename / FieldTracer ====
    // Nguồn group root chung cho các feature mới: lấy từ groupItems trên FBO File tree
    /** @returns {{name:string, root:string}[]} */
    const getGroupRoots = () => {
        /** @type {{name:string, root:string}[]} */
        const out = [];
        const items = treeDataProvider && treeDataProvider.groupItems;
        if (items && typeof items.forEach === "function") {
            items.forEach((item, name) => {
                if (item && item.resourceUri && String(name).toUpperCase() !== "OTHER") {
                    out.push({ name: String(name), root: item.resourceUri.fsPath });
                }
            });
        }
        return out;
    };
    const getIndexService = () => (treeDataProvider && typeof treeDataProvider.getGroupFileIndexService === 'function')
        ? treeDataProvider.getGroupFileIndexService()
        : (treeDataProvider ? treeDataProvider._groupFileIndexService : null);

    // Idle 5 phút sau lần search cuối: xóa kết quả, tắt watcher, giải phóng index RAM.
    // Search lại: nạp lại từ LevelDB + đối chiếu đĩa + bật lại watcher.
    /** @type {any} */
    let wsSymbols = null;
    const idleController = new GroupFileIdleController({
        onIdle: () => {
            searchResultView.clear();
            const bridge = treeDataProvider && treeDataProvider._groupIndexBridge;
            if (bridge) bridge.clearAllSearchMemory();
            const fileWatcher = treeDataProvider && treeDataProvider._groupFileWatcherService;
            if (fileWatcher) fileWatcher.suspend();
            const idx = getIndexService();
            if (idx && typeof idx.dropMemory === "function") idx.dropMemory();
            if (wsSymbols) {
                wsSymbols.symbolWatcher.suspend();
                wsSymbols.symbolIndex.drop();
            }
        },
        onWake: async (groupRoot) => {
            const fileWatcher = treeDataProvider && treeDataProvider._groupFileWatcherService;
            if (fileWatcher) await fileWatcher.resume(groupRoot);
        },
    });
    context.subscriptions.push({ dispose: () => idleController.dispose() });
    const indexServiceForIdle = getIndexService();
    if (indexServiceForIdle) {
        indexServiceForIdle.onBeforeSearch = (groupRoot) => idleController.beforeSearch(groupRoot);
        indexServiceForIdle.onAfterSearch = () => idleController.arm();
    }

    wsSymbols = registerWorkspaceSymbols(context, {
        getGroupRoots,
        getIndexService,
        onActivity: () => idleController.arm(),
    });
    registerProjectDiff(context, { getGroupRoots, getIndexService });
    registerReferences(context, { getGroupRoots });
    registerRenameRefactor(context, { getGroupRoots });
    registerFieldTracer(context, { getGroupRoots, getIndexService, symbolIndex: wsSymbols.symbolIndex });

    /** @param {any} element */
    const runGroupQuickFilter = async (element) => {
        if (treeDataProvider && typeof treeDataProvider.runGroupFilterSearch === 'function') {
            await treeDataProvider.runGroupFilterSearch(element);
            return;
        }
        if (treeDataProvider && typeof treeDataProvider.applyGroupQuickFilter === 'function') {
            await treeDataProvider.applyGroupQuickFilter(element, 'all');
        }
    };
    context.subscriptions.push(
        vscode.commands.registerCommand('fbo-autocomplete.fboFileTreeFilter', async () => {
            await treeDataProvider.promptTreeFilter();
        }),
        vscode.commands.registerCommand('fbo-autocomplete.fboFileTreeClearFilter', async () => {
            await treeDataProvider.clearTreeFilter();
        }),
        vscode.commands.registerCommand('fbo-autocomplete.groupQuickFilter', runGroupQuickFilter),
        vscode.commands.registerCommand('fbo-autocomplete.refreshFileIndex', async () => {
            if (treeDataProvider && treeDataProvider._groupFileWatcherService) {
                idleController.markAwake();
                await treeDataProvider._groupFileWatcherService.reconcileAll(true);
            }
        })
    );
    registerUpdatePackage(context);
    registerAddProject(context);
    registerHandleMenu(context);
    registerMailWatcher(context);
    registerProjectEditor(context);
    registerProfiler(context);
    registerSourceSearch(context);
    // Enđ trê 
    const config = vscode.workspace.getConfiguration('fbo-autocomplete');
    const enableGrammar = config.get('enableGrammar', true);
    toggleGrammar(enableGrammar, context.extensionPath);

    // Theo dõi khi user thay đổi setting:
    vscode.workspace.onDidChangeConfiguration(e => {
        if (e.affectsConfiguration('fbo-autocomplete.enableGrammar')) {
            const newValue = vscode.workspace.getConfiguration('fbo-autocomplete').get('enableGrammar');
            toggleGrammar(newValue, context.extensionPath);
        }
        if (e.affectsConfiguration('fbo-autocomplete.fileTreeLayout')) {
            vscode.window.showInformationMessage(
                'FBO: Để áp dụng kiểu cây mới (oneLevel / nested / dynamic), vui lòng Reload Window.',
                'Reload Window'
            ).then((choice) => {
                if (choice === 'Reload Window') {
                    vscode.commands.executeCommand('workbench.action.reloadWindow');
                }
            });
        }
        if (e.affectsConfiguration('fbo-autocomplete.fileTreeDynamicMinFiles')) {
            if (typeof treeDataProvider.refresh === 'function') {
                void treeDataProvider.refresh();
            }
        }
    });
    
    const provider = new CompletionProvider();
    provider.run(context);

    const upsettings = new updateSettings();
    setTimeout(() => upsettings.updateSettingsJson(context), 10000);

    const completeCodeByHandle = new CompleteCodeByHandle(constant.sheetId);
    completeCodeByHandle.run(context);

    var renderdb = new RenderXMLToDB();
    renderdb.run(context);

    let openWithVS2008 = vscode.commands.registerCommand('my-fbo-toolkit.openWithVS2008', (uri) => {
        OpenWithVS2008.open(uri);
    });

    let removeBlankRowsCmd = vscode.commands.registerCommand('fbo-autocomplete.removeBlankRows', removeBlankRows);

    let copyExtensionKeyCmd = vscode.commands.registerCommand('fbo-autocomplete.copyExtensionKey', async () => {
        const { getOrCreateExtensionKey } = require('./license/checklicense_byKey');
        const key = getOrCreateExtensionKey(context);
        await vscode.env.clipboard.writeText(key);
        vscode.window.showInformationMessage(`Extension Key: ${key} (đã copy vào clipboard)`);
    });
 
    // Mở file XML: Không gọi parse XML trước nữa, để tiết kiệm thời gian mở file. Parse sẽ chạy lazy khi hover hoặc check legacy.
    // const onDidOpenTextDocument = vscode.workspace.onDidOpenTextDocument((document) => {
    //     ReadXMLVS2008.readXmlIfOpenFboDocument(document, context);
    // });
    // for (const doc of vscode.workspace.textDocuments) {
    //     ReadXMLVS2008.readXmlIfOpenFboDocument(doc, context);
    // }
    const reloadEntityBySave = new ReloadEntityBySave(context);

    // UTF-8 BOM bytes để ghi xuống đĩa (không chèn vào nội dung editor → tránh hiển thị dấu ?)
    const UTF8_BOM = Buffer.from([0xEF, 0xBB, 0xBF]);

    

    const entityHoverProvider = new EntityHoverProvider(__dirname, context);
    reloadEntityBySave.setOnReloaded((filePath) => {
        entityHoverProvider.invalidateFileCache(filePath);
    });
    entityHoverProvider.setReloadEntityBySave(reloadEntityBySave);


    var onHoverEntity = vscode.languages.registerHoverProvider({ language: "xml", scheme: "file" }, {
        provideHover(document, position) {
            return entityHoverProvider.provideHover.bind(entityHoverProvider)(document, position);
        },
    });
    const peekSql = new PeekSqlClass();
    const peekSqlHover = vscode.languages.registerHoverProvider(
        [{ language: "xml", scheme: "file" }, { language: "sql", scheme: "file" }],
        {
            provideHover(document, position) {
                return peekSql.provideHover(document, position);
            },
        }
    );

    // Ctrl+Hover trên tên proc/view/function/trigger (trong ngữ cảnh SQL) → tooltip;
    // Ctrl+Click → tạo file .sql temp chứa definition (ALTER) của object đó.
    // Chỉ tạo link candidate sau exec/from/join/... hoặc dbo.xxx — không gạch chân bừa.
    const sqlObjectLinkProvider = new SqlObjectLinkProvider(context);
    context.subscriptions.push(vscode.languages.registerDocumentLinkProvider(
        [{ language: "xml", scheme: "file" }, { language: "sql", scheme: "file" }],
        sqlObjectLinkProvider
    ));
    context.subscriptions.push(vscode.languages.registerHoverProvider(
        [{ language: "xml", scheme: "file" }, { language: "sql", scheme: "file" }],
        sqlObjectLinkProvider
    ));
    context.subscriptions.push({ dispose: () => sqlObjectLinkProvider.dispose() });
    // Đổi tab sang file .sql temp có nguồn ghi nhớ → tự đổi DB status bar về project nguồn
    context.subscriptions.push(vscode.window.onDidChangeActiveTextEditor((ed) => sqlObjectLinkProvider.handleActiveEditorChange(ed)));

    // Đăng ký lệnh Copy
    const copyEntityCommand = vscode.commands.registerCommand("fbo-autocomplete.copyEntity", (entity, document) => {
        var content = entityHoverProvider.findContent.bind(entityHoverProvider)(entity, document.uri.fsPath);
        content = entityHoverProvider.formatXml(content);
        content = content.replace(/<(\w+)([^>]*)>\s*<\/\1>/g, '<$1$2></$1>');
        vscode.env.clipboard.writeText(content).then(() => {
            vscode.window.showInformationMessage(`Copied: ${content}`);
        });
    });

    //Translate
    const trans = new Trans();
    let transAll = vscode.commands.registerCommand('fbo-autocomplete.ApplyTranslateFBO', async (uri) => {
        await trans.translateXmlFile.bind(trans)();
    });

    let translatePaste = vscode.commands.registerCommand('fbo-autocomplete.translatePaste', async function () {
        // Đọc nội dung bạn vừa copy vào clipboard
        const text = await vscode.env.clipboard.readText();
        const editor = vscode.window.activeTextEditor;

        // Kiểm tra xem có editor đang mở không
        if (!editor) {
            vscode.window.showInformationMessage('Không có editor đang mở!');
            return;
        }
        if (text) {
            vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: `Translating`,
                cancellable: false
            }, async (progress, token) => {
                const selection = editor.selection;
                const translatedText = await trans.trans_to_en.bind(trans)(text);
                // Ghi lại văn bản đã dịch vào clipboard
                await vscode.env.clipboard.writeText(translatedText);

                // Đảm bảo gọi lệnh paste khi có editor mở và sẵn sàng
                editor.edit(editBuilder => {
                    if (!selection.isEmpty) {
                        // Nếu có vùng chọn, thay thế nội dung vùng chọn
                        editBuilder.replace(selection, translatedText);
                    } else {
                        // Nếu không có vùng chọn, chèn tại vị trí con trỏ
                        editBuilder.insert(selection.active, translatedText);
                    }
                });
            });
            // Dịch nội dung qua Google Translate API 
        }
    });

    const cvtToEx = new cnv();
    let AddFieldToReport = vscode.commands.registerCommand('fbo-autocomplete.AddFieldToReport', function () {
        const ed = vscode.window.activeTextEditor;
        if (!ed) return;
        var path = ed.document.uri.fsPath;

        const folderPath = pathModule.dirname(path);
        const folderName = pathModule.basename(folderPath);
        if (folderName != 'Grid') {
            vscode.window.showErrorMessage(`Only Work On Grid File`);
            return;
        }
        const reportPath = path.replace('\\Grid\\', '\\Report\\');

        if (fs.existsSync(reportPath)) {
            const xmlReport = cvtToEx.CvtToFieldReport.bind(cvtToEx)(path);

            const ReportXml = cvtToEx.addFieldToReport(xmlReport[0], reportPath);

            if (ReportXml != '') {
                fs.writeFileSync(reportPath, ReportXml, 'utf8');
                vscode.window.showInformationMessage('Report updated successfully!');
            }
        } else {
            vscode.window.showErrorMessage(`${reportPath} does not exist!`);
        }
    });

    let cvtExcel = vscode.commands.registerCommand('fbo-autocomplete.ConvertToExcel', async function () {
        const ed = vscode.window.activeTextEditor;
        if (!ed) return;
        var path = ed.document.uri.fsPath;
        const folderPath = pathModule.dirname(path);
        const folderName = pathModule.basename(folderPath);
        if (folderName !== 'Grid') {
            vscode.window.showErrorMessage(`This Feature is only Work On Grid File`);
            return;
        }
        const documentUri = ed.document.uri;
        const currentFileName = pathModule.basename(documentUri.fsPath, pathModule.extname(documentUri.fsPath));
        const defaultUri = vscode.Uri.joinPath(documentUri, '..', `${currentFileName}.xlsx`);

        // Copy template folder path to clipboard
        const controllersFolder = pathModule.dirname(pathModule.dirname(documentUri.fsPath));
        const targetFolder = pathModule.join(controllersFolder, 'Templates', 'Excel');
        await vscode.env.clipboard.writeText(targetFolder);
        vscode.window.showInformationMessage(`Đã copy đường dẫn Templates\\Excel vào clipboard để bạn dễ dàng Paste.`);

        // Hiển thị hộp thoại chọn đường dẫn lưu file
        const options = {
            title: "Chọn vị trí lưu Excel",
            filters: { 'Excel Files': ['xlsx'] },
            defaultUri: defaultUri
        };

        const fileUri = await vscode.window.showSaveDialog(options);

        if (!fileUri) {
            vscode.window.showWarningMessage("Hủy xuất file Excel.");
            return;
        }
        // Gọi hàm export với đường dẫn đã chọn
        await cvtToEx.exportToExcel.bind(cvtToEx)(path, fileUri.fsPath);
    });

    const pivotExcelConverter = new ConvertGridToPivotExcel();
    const convertGridToPivotExcelCmd = vscode.commands.registerCommand(
        "fbo-autocomplete.ConvertGridToPivotExcel",
        async () => {
            try {
                await pivotExcelConverter.run();
            } catch (err) {
                console.error("[FBO ConvertGridToPivotExcel] Error:", err);
            }
        }
    );

    registerConvertExcelFromUpload(context, {
        getIndexService: () => (treeDataProvider && typeof treeDataProvider.getGroupFileIndexService === 'function')
            ? treeDataProvider.getGroupFileIndexService()
            : (treeDataProvider ? treeDataProvider._groupFileIndexService : null)
    });

    const translateAuto = new TranslateAuto(trans);
    let transautoComplete = translateAuto.activate();

    let transautoWithKey = vscode.commands.registerCommand('fbo-autocomplete.translateAuto', async function () {
        // Đọc nội dung bạn vừa copy vào clipboard
        const text = await vscode.env.clipboard.readText();
        const editor = vscode.window.activeTextEditor;
        // Kiểm tra xem có editor đang mở không
        if (!editor) {
            vscode.window.showInformationMessage('Không có editor đang mở!');
            return;
        }
        if (text) {
            translateAuto.transWithKeyBoards();
        }
    });

    const chk = new CheckLegacyCode(context);

    let CheckLegacy = vscode.commands.registerCommand('fbo-autocomplete.CheckLegacyDirFilter', async () => {
        chk.run.bind(chk)('full'); // nút Check Legacy trên status bar → check toàn bộ rule (kể cả Grid)
    });

    // Toggle On/Off check legacy khi save — nút trên status bar, ghi vào setting checkLegacyWhenSave
    let toggleCheckLegacy = vscode.commands.registerCommand('fbo-autocomplete.toggleCheckLegacy', async () => {
        const cfg = vscode.workspace.getConfiguration('fbo-autocomplete');
        const cur = cfg.get('checkLegacyWhenSave', true);
        await cfg.update('checkLegacyWhenSave', !cur, vscode.ConfigurationTarget.Global);
        chk.refreshToggleItem();
    });

    const chkMessage = new CheckLegacyMessage();
    chkMessage.run(context);

    /** @type {NodeJS.Timeout | null} */
    let chkTimer = null;
    /** @param {vscode.TextEditor | undefined} editor */
    const runCheckForEditor = (editor) => {
        if (!editor) return;
        const filePath = editor.document.uri.fsPath.replace(/\\/g, '/').toLowerCase();
        const isCorrectLang = (editor.document.languageId || "").toLowerCase() === "xml";
        const isInCorrectDir = filePath.includes('/controllers/dir/') || filePath.includes('/controllers/filter/') || filePath.includes('/controllers/grid/');
        
        if (isCorrectLang && isInCorrectDir) {
            if (chkTimer) {
                clearTimeout(chkTimer);
            }
            chkTimer = setTimeout(() => {
                chk.run.bind(chk)();
                chkTimer = null;
            }, 300); // Debounce 300ms khi chuyển editor hoặc mở file
        }
    };

    // 1. Warm entity cache khi chuyển tab/mở file Dir/Filter/Grid — resolve entity nặng chạy lúc mở,
    //    để lúc save check chỉ tra Map (nhanh), không block extension host ngay sau save
    /** @type {NodeJS.Timeout | null} */
    let warmTimer = null;
    /** @param {vscode.TextEditor | undefined} editor */
    const warmEntitiesForEditor = (editor) => {
        if (!editor) return;
        const filePath = editor.document.uri.fsPath.replace(/\\/g, '/').toLowerCase();
        const isCorrectLang = (editor.document.languageId || "").toLowerCase() === "xml";
        const isInCorrectDir = filePath.includes('/controllers/dir/') || filePath.includes('/controllers/filter/') || filePath.includes('/controllers/grid/');
        if (!isCorrectLang || !isInCorrectDir) return;
        if (warmTimer) clearTimeout(warmTimer);
        warmTimer = setTimeout(() => {
            warmTimer = null;
            chk.warmEntities(editor);
        }, 500); // đợi render xong mới warm — không làm chậm thời điểm mở file
    };
    const onDidChangeActiveEditor = vscode.window.onDidChangeActiveTextEditor(warmEntitiesForEditor);
    context.subscriptions.push(onDidChangeActiveEditor);

    // 2. Warm luôn editor đang mở khi extension khởi động (delay lớn để không ảnh hưởng activate)
    setTimeout(() => warmEntitiesForEditor(vscode.window.activeTextEditor), 2000);

    // 3. Quét lỗi khi nhấn lưu bất kỳ file nào trong thư mục controllers/ (cho phép cập nhật khi sửa file DTD phụ)
    // Đọc setting live để nút toggle Legacy On/Off trên status bar ăn ngay, không cần reload
    vscode.workspace.onDidSaveTextDocument((document) => {
        if (!vscode.workspace.getConfiguration('fbo-autocomplete').get('checkLegacyWhenSave', true)) return;
        const filePath = document.uri.fsPath.replace(/\\/g, '/').toLowerCase();
        if (filePath.includes('/controllers/')) {
            runCheckForEditor(vscode.window.activeTextEditor);
        }
    });

    // Command chạy SQL từ file .sql hoặc .xml (selection hoặc toàn file), DB từ status bar
    const runSqlFileCmd = vscode.commands.registerCommand(
        "fbo-autocomplete.runSqlFile",
        async () => {
            const editorBeforeRun = vscode.window.activeTextEditor;
            const selectionBeforeRun = editorBeforeRun ? editorBeforeRun.selection : null;
            const selectionsBeforeRun = editorBeforeRun ? editorBeforeRun.selections : null;
            const viewColumnBeforeRun = editorBeforeRun ? editorBeforeRun.viewColumn : undefined;
            try {
                await runCurrentSqlFileVisual(context);
                if (editorBeforeRun && !editorBeforeRun.document.isClosed) {
                    const reopened = await vscode.window.showTextDocument(editorBeforeRun.document, {
                        viewColumn: viewColumnBeforeRun,
                        preserveFocus: false,
                        preview: false,
                        selection: selectionBeforeRun || undefined,
                    });
                    if (selectionsBeforeRun && selectionsBeforeRun.length > 1) {
                        reopened.selections = selectionsBeforeRun;
                    }
                }
            } catch (err) {
                const errObj = /** @type {{stack?: string, message?: string}} */ (err);
                console.error("[FBO runSqlFile] Error:", err);
                console.error("[FBO runSqlFile] Stack:", errObj && errObj.stack);
                vscode.window.showErrorMessage("Run SQL File: " + (errObj && errObj.message));
            }
        }
    );
    context.subscriptions.push(runSqlFileCmd);

    const peekSqlCmd = vscode.commands.registerCommand("fbo-autocomplete.peekSql", async () => {
        try {
            await peekSql.runPeekSql();
        } catch (err) {
            const errObj = /** @type {{message?: string}} */ (err);
            console.error("[FBO peekSql] Error:", err);
            vscode.window.showErrorMessage("Peek SQL: " + (errObj && errObj.message));
        }
    });
    const peekSqlCopyCmd = vscode.commands.registerCommand("fbo-autocomplete.peekSqlCopyContent", () => peekSql.copyContentToClipboard());
    const openSqlObjectTempCmd = vscode.commands.registerCommand("fbo-autocomplete.openSqlObjectTemp", async (objectName) => {
        try {
            await sqlObjectLinkProvider.openObjectToSqlTemp(objectName);
        } catch (err) {
            const errObj = /** @type {{message?: string}} */ (err);
            console.error("[FBO openSqlObjectTemp] Error:", err);
            vscode.window.showErrorMessage("Open SQL Object Temp: " + (errObj && errObj.message));
        }
    });
    context.subscriptions.push(openSqlObjectTempCmd);
    const entityHoverCopyCmd = vscode.commands.registerCommand("fbo-autocomplete.entityHoverCopyContent", () => entityHoverProvider.copyContentToClipboard());
    const entityHoverCopyFlatCmd = vscode.commands.registerCommand("fbo-autocomplete.entityHoverCopyFlatContent", () => entityHoverProvider.copyFlatContentToClipboard());
    const entityHoverReloadCmd = vscode.commands.registerCommand("fbo-autocomplete.entityHoverReload", () => entityHoverProvider.reloadEntityForLastHover());
    const toggleHoverModeCmd = vscode.commands.registerCommand("fbo-autocomplete.toggleHoverMode", () => entityHoverProvider.toggleHoverMode());

    const entityDefinitionProvider = new EntityDefinitionProvider(context.extensionPath);

    // Đăng ký làm Definition Provider để hỗ trợ Ctrl + Click và F12 nhảy trực tiếp tới tệp tin/dòng khai báo thực thể XML
    const entityDefinitionRegister = vscode.languages.registerDefinitionProvider(
        { language: "xml", scheme: "file" },
        {
            provideDefinition(document, position) {
                return entityDefinitionProvider.resolveLocation(document, position);
            }
        }
    );
    context.subscriptions.push(entityDefinitionRegister);


    const contextMenu = new ContextMenuHandler(context, treeDataProvider);
    const cmpl_mobile = new CompleteCodeMobile();
    cmpl_mobile.run(context);

    const defi = new CustomDefinition();
    defi.run(context);
    var shaf = vscode.commands.registerCommand('fbo-autocomplete.showAllFileShowForm', showAllFileShowForm);
    context.subscriptions.push(peekSqlCmd);
    context.subscriptions.push(peekSqlCopyCmd);
    context.subscriptions.push(entityHoverCopyCmd);
    context.subscriptions.push(entityHoverCopyFlatCmd);
    context.subscriptions.push(entityHoverReloadCmd);
    context.subscriptions.push(toggleHoverModeCmd);
    context.subscriptions.push(peekSqlHover); 
    context.subscriptions.push(shaf);
    context.subscriptions.push(CheckLegacy);
    context.subscriptions.push(toggleCheckLegacy);
    context.subscriptions.push(cvtExcel);
    context.subscriptions.push(convertGridToPivotExcelCmd);
    context.subscriptions.push(transautoWithKey);
    context.subscriptions.push(transautoComplete);
    context.subscriptions.push(AddFieldToReport);
    context.subscriptions.push(translatePaste);
    context.subscriptions.push(transAll);
    context.subscriptions.push(copyEntityCommand);
    // Mở file từ DocumentLink (không dùng preview mode), hỗ trợ nhảy đến dòng/cột
    const openNonPreviewCmd = vscode.commands.registerCommand("fbo-autocomplete.openNonPreview", async (filePath, line, char) => {
        if (filePath && fs.existsSync(filePath)) {
            /** @type {vscode.TextDocumentShowOptions} */
            let options = { preview: false };
            if (line !== undefined && char !== undefined) {
                options.selection = new vscode.Range(new vscode.Position(line, char), new vscode.Position(line, char));
            }
            await vscode.window.showTextDocument(vscode.Uri.file(filePath), options);
        }
    });

    context.subscriptions.push(openNonPreviewCmd);
    context.subscriptions.push(onHoverEntity);
    context.subscriptions.push(openWithVS2008);
    context.subscriptions.push(removeBlankRowsCmd);
    context.subscriptions.push(copyExtensionKeyCmd);
    // context.subscriptions.push(onDidOpenTextDocument);
    context.subscriptions.push(reloadEntityBySave);
    calculationProvider.register(context); 
    /*
     var viewpanelsql = new ViewPanelResult(context)
     var disposable = vscode.commands.registerCommand('fbo-autocomplete.showQueryResult', function () {
         viewpanelsql.show();
       });
     
       context.subscriptions.push(disposable);
    */
    registerXmlFlatPreview(context);
    registerFormulaPreview(context);
    registerRetrieveFlow(context);
    require('./PreviewForm').registerPreviewForm(context);
    registerCheckingError(context, treeDataProvider);
    formulaHover.register(context);
    var anl = new AnalystXML();
    anl.run(context);
    registerFboSemanticTokens(context);
    registerCategoryHover(context);
    registerDataFormatHover(context);
    registerGridConfigHover(context);
    registerSilentOpen(context);
}

// This method is called when your extension is deactivated
async function deactivate() {
    console.log('🛑 Extension deactivated');
    try {
        const EntityLevelStore = require('./ReadXMLByJS/EntityLevelStore');
        if (EntityLevelStore && typeof EntityLevelStore.close === 'function') {
            await EntityLevelStore.close();
        }
    } catch (e) {
        console.error('Error closing EntityLevelStore:', e);
    }
    try {
        const ProjectMappingHelper = require('./Database/ProjectMappingHelper');
        if (ProjectMappingHelper && typeof ProjectMappingHelper.dispose === 'function') {
            ProjectMappingHelper.dispose();
        }
    } catch (e) {
        console.error('Error disposing ProjectMappingHelper:', e);
    }
    try {
        const UpdateSqlService = require('./UpdatePackage/UpdateSqlService');
        if (UpdateSqlService && typeof UpdateSqlService.closeAllPools === 'function') {
            await UpdateSqlService.closeAllPools();
        }
    } catch (e) {
        console.error('Error closing UpdateSqlService pools:', e);
    }
}

module.exports = {
    activate,
    deactivate
}