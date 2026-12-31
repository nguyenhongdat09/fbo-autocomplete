const vscode = require("vscode");
const fs = require("fs");
const { spawn } = require("child_process");
const { loadProjectDbConnections } = require("../UpdatePackage/UpdateSqlService");

const DEFAULT_EXE = "E:\\FSDStudio\\Plugin\\FSDProfiler.exe";

const config = () => vscode.workspace.getConfiguration("fbo-autocomplete");
const profilerUser = () => String(config().get("profilerUser", "profile")).trim() || "profile";

async function openProfiler(group) {
    const root = group?.resourceUri?.fsPath || "";
    if (!root) {
        vscode.window.showWarningMessage("Vui lòng bấm nút Profiler trên một group dự án trong FBO Project.");
        return;
    }

    const exe = String(config().get("profilerExePath", DEFAULT_EXE)).trim().replace(/^"|"$/g, "") || DEFAULT_EXE;
    if (!fs.existsSync(exe)) {
        const open = "Mở Settings";
        if (await vscode.window.showErrorMessage(`Không tìm thấy Profiler: ${exe}`, open) === open) {
            vscode.commands.executeCommand("workbench.action.openSettings", "fbo-autocomplete.profilerExePath");
        }
        return;
    }

    const { app, error } = await loadProjectDbConnections(root);
    if (!app?.server || !app?.database) {
        vscode.window.showErrorMessage(error || "Không đọc được server và database trong Web.config.");
        return;
    }

    // Bỏ hậu tố _A/_App để lọc được cả database App và Sys của dự án
    const database = app.database.replace(/_(A|App)$/i, "");
    const args = [
        "-start",
        "-server", app.server,
        "-user", profilerUser(),
        "-password", String(config().get("profilerPassword", "fsd")),
        "-databasename", "like", database
    ];
    const child = spawn(exe, args, { detached: true, stdio: "ignore" });
    child.on("error", err => vscode.window.showErrorMessage(`Không mở được Profiler: ${err.message}`));
    child.unref();
}

/** @param {vscode.ExtensionContext} context */
function registerProfiler(context) {
    context.subscriptions.push(
        vscode.commands.registerCommand("fbo-autocomplete.openProfiler", openProfiler)
    );
}

module.exports = { registerProfiler };
