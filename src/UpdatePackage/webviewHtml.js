/**
 * Sinh HTML cho Webview Update Package — port 1-1 từ mockup đã duyệt
 * (src/UpdatePackage/mockup/update-webview.mockup.html) và nối acquireVsCodeApi().
 */
function getUpdateWebviewHtml() {
    return `<!DOCTYPE html>
<html lang="vi" data-theme="dark">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>FBO Update Package</title>
<style>
  :root {
    --shell-bg: #111214;
    --titlebar: #16171A;
    --sidebar: #16171A;
    --editor: #1C1D21;
    --panel: #16171A;
    --input-bg: #202227;
    --elevated: #22252B;
    --hover: rgba(255, 255, 255, 0.045);
    --tinted-active: rgba(59, 130, 246, 0.14);
    --border: rgba(255, 255, 255, 0.07);
    --border-strong: rgba(255, 255, 255, 0.13);
    --text: #D1D5DB;
    --text-bright: #F9FAFB;
    --text-muted: #8B92A0;
    --text-dim: #5C6370;
    --accent: #3B82F6;
    --accent-hover: #4F8FF7;
    --accent-soft: #60A5FA;
    --emerald: #10B981;
    --amber: #F59E0B;
    --red: #EF4444;
    --shadow: 0 18px 50px rgba(0, 0, 0, 0.62);
    --tactile: inset 0 1px 0 rgba(255, 255, 255, 0.12);
    --font-ui: "Inter", "Segoe UI Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    --font-mono: "JetBrains Mono", "Cascadia Code", Consolas, monospace;
  }
  [data-theme="light"] {
    --shell-bg: #ECEEF2;
    --titlebar: #F6F7F9;
    --sidebar: #F6F7F9;
    --editor: #FFFFFF;
    --panel: #F6F7F9;
    --input-bg: #FFFFFF;
    --elevated: #F1F3F5;
    --hover: rgba(0, 0, 0, 0.04);
    --tinted-active: rgba(37, 99, 235, 0.10);
    --border: rgba(0, 0, 0, 0.08);
    --border-strong: rgba(0, 0, 0, 0.15);
    --text: #374151;
    --text-bright: #111827;
    --text-muted: #6B7280;
    --text-dim: #9CA3AF;
    --accent: #2563EB;
    --accent-hover: #1D4ED8;
    --accent-soft: #2563EB;
    --emerald: #059669;
    --amber: #D97706;
    --red: #DC2626;
    --shadow: 0 14px 36px rgba(0, 0, 0, 0.14);
    --tactile: inset 0 1px 0 rgba(255, 255, 255, 0.6);
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    height: 100%; overflow: hidden; background: var(--shell-bg); color: var(--text);
    font-family: var(--font-ui); font-size: 13px; -webkit-font-smoothing: antialiased;
  }
  svg.ico { width: 15px; height: 15px; stroke: currentColor; fill: none; stroke-width: 1.65; stroke-linecap: round; stroke-linejoin: round; flex-shrink: 0; }
  svg.ico-xs { width: 12px; height: 12px; }

  ::-webkit-scrollbar { width: 7px; height: 7px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.12); border-radius: 99px; }
  ::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.22); }
  [data-theme="light"] ::-webkit-scrollbar-thumb { background: rgba(0, 0, 0, 0.14); }

  .app { display: flex; flex-direction: column; height: 100vh; padding: 6px; gap: 6px; background: var(--shell-bg); }

  .topbar {
    height: 40px; min-height: 40px; padding: 0 12px;
    background: var(--titlebar); border: 1px solid var(--border); border-radius: 9px;
    display: flex; align-items: center; gap: 10px; user-select: none;
  }
  .proj-pill {
    display: inline-flex; align-items: center; gap: 7px; height: 26px; padding: 0 10px;
    border-radius: 6px; background: var(--tinted-active); border: 1px solid rgba(59, 130, 246, 0.3);
    color: var(--accent-soft); font-family: var(--font-mono); font-size: 12px; font-weight: 600;
  }
  .db-pill {
    display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 8px;
    border-radius: 6px; background: var(--elevated); border: 1px solid var(--border);
    color: var(--text-muted); font-family: var(--font-mono); font-size: 11px;
  }
  .dot-ok { width: 6px; height: 6px; border-radius: 50%; background: var(--emerald); flex-shrink: 0; }
  .dot-warn { width: 6px; height: 6px; border-radius: 50%; background: var(--amber); flex-shrink: 0; }
  .dot-active { width: 6px; height: 6px; border-radius: 50%; background: var(--emerald); display: inline-block; margin-left: 2px; }
  .user-pill {
    display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 9px;
    border-radius: 6px; background: var(--elevated); border: 1px solid var(--border-strong);
    color: var(--text); font-family: var(--font-mono); font-size: 11px; cursor: pointer;
    transition: border-color 0.12s, background 0.12s;
  }
  .user-pill:hover { border-color: var(--accent); color: var(--text-bright); }
  .user-pill.filtered { border-color: rgba(16, 185, 129, 0.45); background: rgba(16, 185, 129, 0.10); color: #34D399; }
  [data-theme="light"] .user-pill.filtered { color: #059669; }
  .topbar-right { margin-left: auto; display: flex; align-items: center; gap: 6px; }
  .btn-clear { height: 26px; padding: 0 13px; display: inline-flex; align-items: center; gap: 7px; border-radius: 13px; cursor: pointer;
    font-size: 11.5px; font-weight: 600; letter-spacing: .04em; color: var(--text-bright); border: 1px solid var(--border-strong);
    background: linear-gradient(180deg, var(--elevated), transparent); transition: border-color .15s, box-shadow .15s, color .15s; }
  .btn-clear:hover { border-color: rgba(212, 175, 55, .65); color: #D4AF37; box-shadow: 0 0 0 3px rgba(212, 175, 55, .12); }
  .btn-clear.confirm { border-color: rgba(239, 68, 68, .65); color: var(--red); box-shadow: 0 0 0 3px rgba(239, 68, 68, .12); }

  .btn {
    height: 27px; padding: 0 11px; border-radius: 6px; border: 1px solid var(--border-strong);
    background: var(--elevated); color: var(--text-bright); font-size: 12px; font-weight: 500;
    cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: all 0.12s;
    font-family: var(--font-ui); white-space: nowrap;
  }
  .btn:hover { background: var(--hover); border-color: rgba(255, 255, 255, 0.22); }
  .btn:disabled { opacity: 0.5; cursor: default; }
  [data-theme="light"] .btn:hover { border-color: rgba(0, 0, 0, 0.25); }
  .btn-primary {
    background: var(--accent); border-color: var(--accent); color: #fff;
    box-shadow: var(--tactile);
  }
  .btn-primary:hover { background: var(--accent-hover); border-color: var(--accent-hover); }
  @keyframes spin { to { transform: rotate(360deg); } }
  .spinner {
    width: 12px; height: 12px; border-radius: 50%;
    border: 2px solid rgba(255, 255, 255, 0.28); border-top-color: currentColor;
    animation: spin 0.7s linear infinite; display: inline-block; flex-shrink: 0;
  }
  .btn-ghost { background: transparent; border-color: transparent; color: var(--text-muted); }
  .btn-ghost:hover { background: var(--hover); color: var(--text-bright); border-color: transparent; }
  .btn-danger-subtle { background: transparent; border-color: var(--border-strong); color: var(--text-muted); }
  .btn-danger-subtle:hover { border-color: rgba(239, 68, 68, 0.55); background: rgba(239, 68, 68, 0.12); color: var(--red); }
  .btn-sm { height: 24px; padding: 0 8px; font-size: 11.5px; }
  .upd-actions { display: flex; align-items: center; gap: 4px; }
  .upd-output { display: inline-flex; gap: 4px; margin-right: 6px; padding-right: 6px; border-right: 1px solid var(--border-strong); }
  .upd-output[hidden] { display: none; }
  .btn-icon {
    width: 28px; height: 28px; border-radius: 6px; border: 1px solid transparent; background: transparent;
    color: var(--text-muted); cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
  }
  .btn-icon:hover { background: var(--hover); color: var(--text-bright); }
  .btn-icon.active { color: var(--accent-soft); background: var(--tinted-active); border-color: rgba(59, 130, 246, 0.28); }

  .input {
    width: 100%; height: 28px; padding: 0 9px; border-radius: 6px;
    border: 1px solid var(--border-strong); background: var(--input-bg); color: var(--text-bright);
    font-family: var(--font-ui); font-size: 12.5px; outline: none; transition: border-color 0.12s;
  }
  .input:focus { border-color: var(--accent); }
  .input-mono { font-family: var(--font-mono); font-size: 12px; }

  .chip {
    padding: 2px 8px; border-radius: 5px; font-size: 11px; font-weight: 500;
    border: 1px solid var(--border-strong); background: var(--input-bg); color: var(--text-muted);
    cursor: pointer; user-select: none; transition: all 0.1s;
  }
  .chip:hover { color: var(--text-bright); }
  .chip.active { background: var(--tinted-active); border-color: var(--accent); color: var(--accent-soft); }
  .chip-row { display: none; flex-wrap: wrap; gap: 4px; }
  .chip-row.open { display: flex; }

  .workspace { flex: 1; display: flex; gap: 6px; min-height: 0; overflow: hidden; }

  .history-panel {
    width: 280px; min-width: 280px; background: var(--sidebar);
    border: 1px solid var(--border); border-radius: 9px;
    display: flex; flex-direction: column; overflow: hidden;
    transition: width 0.16s ease, min-width 0.16s ease, opacity 0.12s ease, margin 0.16s ease;
  }
  .history-panel.collapsed { width: 0; min-width: 0; opacity: 0; border-width: 0; margin-right: -6px; pointer-events: none; }
  .panel-head {
    padding: 10px 12px; border-bottom: 1px solid var(--border);
    display: flex; flex-direction: column; gap: 7px;
  }
  .pane-title-row { display: flex; align-items: center; gap: 6px; }
  .pane-title { font-size: 11px; font-weight: 600; letter-spacing: 0.05em; color: var(--text-muted); text-transform: uppercase; }
  .pane-sub { font-family: var(--font-mono); font-size: 10.5px; color: var(--text-dim); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pane-scroll { flex: 1; overflow-y: auto; padding: 6px; }

  .upd-item {
    display: flex; align-items: center; gap: 7px; padding: 6px 8px; border-radius: 6px;
    cursor: pointer; user-select: none; margin-bottom: 2px; transition: background 0.1s;
    border: 1px solid transparent;
  }
  .upd-item:hover { background: var(--hover); }
  .upd-item.active { background: var(--tinted-active); border-color: rgba(59, 130, 246, 0.3); color: var(--text-bright); }
  .upd-item-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .upd-item-yc { font-family: var(--font-mono); font-size: 12px; font-weight: 600; color: var(--text-bright); line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word; }
  .upd-item-meta { font-family: var(--font-mono); font-size: 10px; color: var(--text-dim); display: flex; align-items: center; gap: 5px; overflow: hidden; white-space: nowrap; }
  .upd-item-meta .meta-user { color: var(--text-muted); font-weight: 500; margin-left: auto; flex-shrink: 0; }
  .upd-item-act {
    opacity: 0; border: 1px solid var(--border-strong); background: var(--elevated);
    color: var(--text-muted); border-radius: 4px; width: 22px; height: 22px;
    display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0;
  }
  .upd-item:hover .upd-item-act { opacity: 1; }
  .upd-item-act:hover { background: var(--accent); border-color: var(--accent); color: #fff; }

  .main-surface {
    flex: 1; min-width: 0; display: grid; grid-template-columns: 44% 56%;
    gap: 6px; min-height: 0;
  }
  .update-left {
    background: var(--sidebar); border: 1px solid var(--border); border-radius: 9px;
    display: flex; flex-direction: column; min-height: 0; overflow: hidden;
    transition: border-color 0.12s, box-shadow 0.12s;
  }
  .update-left.drop-active {
    border-color: var(--accent);
    box-shadow: inset 0 0 0 1px var(--accent), 0 0 0 2px rgba(59, 130, 246, 0.22);
  }
  .update-right {
    background: var(--editor); border: 1px solid var(--border); border-radius: 9px;
    display: flex; flex-direction: column; min-height: 0; overflow: hidden;
  }

  .sec-head {
    display: flex; align-items: center; gap: 6px; padding: 6px 6px 5px; margin-bottom: 4px;
    border-bottom: 1px solid var(--border); cursor: pointer; user-select: none;
    font-size: 11px; font-weight: 700; letter-spacing: 0.06em; color: var(--text-bright); text-transform: uppercase;
    transition: background 0.1s;
  }
  .sec-head:hover { background: var(--hover); border-radius: 4px 4px 0 0; }
  .sec-head .chev { width: 12px; display: inline-flex; align-items: center; justify-content: center; color: var(--text-muted); transition: transform 0.12s; }
  .sec-head.open .chev { transform: rotate(90deg); }
  .sec-head .sec-count {
    margin-left: auto; font-family: var(--font-mono); font-size: 11px; font-weight: 500;
    color: var(--text-muted); font-variant-numeric: tabular-nums;
  }

  .source-path-wrap { display: none; position: relative; }
  .source-path-wrap.open { display: block; }
  .source-path-bar {
    display: flex; align-items: center; gap: 5px; height: 27px; padding: 0 6px;
    border-radius: 6px; background: var(--input-bg); border: 1px solid var(--border-strong);
    transition: border-color 0.12s;
  }
  .source-path-bar:focus-within { border-color: var(--accent); }
  .source-path-bar input {
    flex: 1; min-width: 0; border: none; background: transparent; color: var(--text-bright);
    outline: none; font-family: var(--font-mono); font-size: 11px;
  }
  .sp-btn {
    border: none; background: transparent; color: var(--text-muted);
    cursor: pointer; width: 20px; height: 20px; border-radius: 4px;
    display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .sp-btn:hover { background: var(--hover); color: var(--text-bright); }
  .source-path-reset { display: none; }
  .source-path-bar.custom .source-path-reset { display: inline-flex; }
  .sp-dropdown {
    position: absolute; top: 30px; left: 0; right: 0; z-index: 60;
    background: var(--elevated); border: 1px solid var(--border-strong); border-radius: 7px;
    box-shadow: var(--shadow); padding: 4px; display: none; max-height: 200px; overflow-y: auto;
  }
  .sp-dropdown.open { display: block; }
  .sp-opt {
    display: flex; align-items: center; gap: 6px; padding: 5px 8px; border-radius: 5px;
    cursor: pointer; font-family: var(--font-mono); font-size: 11px; color: var(--text);
  }
  .sp-opt:hover { background: var(--tinted-active); color: var(--text-bright); }
  .sp-opt .sp-path { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sp-opt .sp-tag { font-size: 9.5px; color: var(--accent-soft); flex-shrink: 0; }
  .sp-opt .sp-del {
    opacity: 0; border: none; background: transparent; color: var(--text-dim);
    cursor: pointer; font-size: 11px; padding: 0 3px; flex-shrink: 0;
  }
  .sp-opt:hover .sp-del { opacity: 1; }
  .sp-opt .sp-del:hover { color: var(--red); }

  .tree-node {
    position: relative; height: 27px; display: flex; align-items: center; gap: 6px; padding: 0 8px;
    border-radius: 6px; cursor: pointer; color: var(--text); font-size: 12.5px; user-select: none;
    transition: background 0.1s, color 0.1s;
  }
  .tree-node:hover { background: var(--hover); }
  .tree-node.is-parent { font-size: 12px; font-weight: 500; color: var(--text-muted); }
  .tree-node.selected { background: rgba(255, 255, 255, 0.065); color: var(--text-bright); }
  [data-theme="light"] .tree-node.selected { background: rgba(0, 0, 0, 0.06); }
  .tree-node .label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tree-node .meta { font-family: var(--font-mono); font-size: 11px; color: var(--text-dim); flex-shrink: 0; font-variant-numeric: tabular-nums; }
  .tree-node .chev { width: 12px; display: inline-flex; align-items: center; justify-content: center; color: var(--text-dim); transition: transform 0.12s; }
  .tree-node.open .chev { transform: rotate(90deg); }

  .tree-children {
    margin-left: 14px; padding-left: 10px;
    border-left: 1px solid rgba(255, 255, 255, 0.08);
  }
  [data-theme="light"] .tree-children { border-left-color: rgba(0, 0, 0, 0.10); }
  .tree-children > .tree-node.selected::before {
    content: ""; position: absolute; left: -11px; top: 50%; transform: translateY(-50%);
    width: 2px; height: 16px; border-radius: 99px; background: var(--accent);
  }

  .quick-stage {
    margin-left: auto; opacity: 0; width: 20px; height: 20px; border-radius: 4px;
    border: 1px solid var(--border-strong); background: var(--elevated); color: var(--text-bright);
    cursor: pointer; display: inline-flex; align-items: center; justify-content: center; font-size: 13px; flex-shrink: 0;
  }
  .tree-node:hover .quick-stage { opacity: 1; }
  .sec-head .quick-stage { opacity: 0.72; }
  .sec-head:hover .quick-stage { opacity: 1; }
  .quick-stage:hover { background: var(--accent); border-color: var(--accent); color: #fff; }
  .row-actions { display: inline-flex; align-items: center; gap: 3px; flex-shrink: 0; }
  .row-actions .quick-stage { margin-left: 0; }
  .quick-stage.btn-all { color: #FBBF24; }
  .quick-stage.btn-all:hover { background: var(--amber); border-color: var(--amber); color: #111; }
  .ma-section { margin-bottom: 10px; }
  .ma-sec-head {
    display: flex; align-items: center; gap: 6px; padding: 4px 2px; margin-bottom: 4px;
    border-bottom: 1px solid var(--border); font-size: 11px; font-weight: 700;
    letter-spacing: 0.05em; color: var(--text-bright); text-transform: uppercase;
  }
  .ma-sec-head .ma-act {
    margin-left: auto; width: 22px; height: 22px; border-radius: 4px;
    display: inline-flex; align-items: center; justify-content: center;
    color: var(--text-muted); cursor: pointer; border: 1px solid transparent; background: transparent;
  }
  .ma-sec-head .ma-act:hover { background: var(--hover); color: var(--text-bright); border-color: var(--border-strong); }
  .ma-sec-head .ma-act.all-on { color: var(--accent-soft); }
  .ma-row {
    display: flex; align-items: center; gap: 7px; padding: 4px 7px; border-radius: 5px;
    cursor: pointer; user-select: none; font-family: var(--font-mono); font-size: 11.5px;
  }
  .ma-row:hover { background: var(--hover); }
  .ma-row.checked { background: var(--tinted-active); color: var(--text-bright); }
  .ma-row.is-std { opacity: 0.72; }
  .ma-row .ma-lbl { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ma-row .ma-tag { font-size: 10px; color: var(--text-dim); flex-shrink: 0; }
  .ma-row .ma-day { font-size: 10px; color: var(--emerald); flex-shrink: 0; }
  .ma-std-toggle {
    display: inline-flex; align-items: center; gap: 4px; padding: 4px 6px; margin-top: 2px;
    font-size: 11px; color: var(--text-muted); cursor: pointer; user-select: none; border-radius: 4px;
  }
  .ma-std-toggle:hover { background: var(--hover); color: var(--text-bright); }

  .push-bar { padding: 8px 10px; display: flex; gap: 6px; align-items: center; background: var(--sidebar); border-top: 1px solid var(--border); }
  .push-bar .btn-primary { flex: 1; justify-content: center; }

  .badge {
    font-size: 9.5px; font-weight: 700; padding: 1.5px 6px; border-radius: 4px;
    font-family: var(--font-mono); flex-shrink: 0; letter-spacing: 0.02em;
  }
  .b-xml { background: rgba(245, 158, 11, 0.15); color: #FBBF24; }
  .b-xlsx { background: rgba(16, 185, 129, 0.15); color: #34D399; }
  .b-proc { background: rgba(168, 85, 247, 0.17); color: #C084FC; }
  .b-f { background: rgba(56, 189, 248, 0.15); color: #38BDF8; }
  .b-func, .b-view, .b-trg { background: rgba(99, 102, 241, 0.17); color: #818CF8; }
  .b-upd { background: rgba(59, 130, 246, 0.16); color: #60A5FA; }
  .b-dir { background: rgba(245, 158, 11, 0.14); color: #FBBF24; }
  .b-data { background: rgba(20, 184, 166, 0.16); color: #2DD4BF; }
  .b-tbl { background: rgba(14, 165, 233, 0.16); color: #38BDF8; }
  [data-theme="light"] .b-xml { color: #B45309; }
  [data-theme="light"] .b-xlsx { color: #047857; }
  [data-theme="light"] .b-proc { color: #7E22CE; }
  [data-theme="light"] .b-f { color: #0369A1; }
  [data-theme="light"] .b-upd { color: #1D4ED8; }
  [data-theme="light"] .b-dir { color: #B45309; }
  [data-theme="light"] .b-data { color: #0F766E; }
  [data-theme="light"] .b-tbl { color: #0284C7; }

  .menu-type-ico {
    width: 16px; height: 16px; display: inline-flex; align-items: center; justify-content: center;
    flex-shrink: 0; border-radius: 4px;
  }
  .mt-v { color: #60A5FA; background: rgba(59, 130, 246, 0.14); }
  .mt-d { color: #FBBF24; background: rgba(245, 158, 11, 0.14); }
  .mt-r { color: #34D399; background: rgba(16, 185, 129, 0.14); }
  .mt-p { color: var(--text-muted); }
  [data-theme="light"] .mt-v { color: #2563EB; }
  [data-theme="light"] .mt-d { color: #B45309; }
  [data-theme="light"] .mt-r { color: #059669; }
  .menu-row-main {
    flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 6px; overflow: hidden;
  }
  .menu-bar {
    flex: 0 1 auto; max-width: 68%; min-width: 0;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    font-size: 12.5px; color: var(--text-bright);
  }
  .menu-bar.full { max-width: 100%; }
  .menu-hint {
    flex: 1 1 48px; min-width: 0;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    font-size: 11px; color: var(--text-dim);
  }
  .menu-id-tag {
    flex-shrink: 0; font-family: var(--font-mono); font-size: 10.5px;
    color: var(--text-dim); font-variant-numeric: tabular-nums;
  }
  .tree-node.is-sep { opacity: 0.52; height: 22px; font-size: 11px; }

  .bar-field {
    flex: 1; display: flex; align-items: center; gap: 8px; height: 29px; padding: 0 10px;
    border-radius: 6px; background: var(--input-bg); border: 1px solid var(--border-strong);
    transition: border-color 0.12s;
  }
  .bar-field:focus-within { border-color: var(--accent); }
  .bar-field .kw { font-family: var(--font-mono); font-size: 11px; font-weight: 600; color: #C084FC; flex-shrink: 0; user-select: none; }
  [data-theme="light"] .bar-field .kw { color: #7C3AED; }
  .bar-field input, .bar-field textarea {
    flex: 1; min-width: 0; border: none; background: transparent; color: var(--text-bright);
    outline: none; font-family: var(--font-mono); font-size: 12px;
  }
  .bar-field.multiline { height: auto; align-items: flex-start; padding: 7px 10px; }
  .bar-field.multiline .kw { line-height: 1.5; }
  .bar-field.multiline textarea { min-height: 68px; line-height: 1.5; resize: vertical; }

  .mini-grid-wrap {
    flex: 1; min-height: 0; overflow: auto; border: 1px solid var(--border); border-radius: 6px; background: var(--editor);
  }
  .seg-tabs {
    display: inline-flex; padding: 2px; border-radius: 6px;
    background: var(--input-bg); border: 1px solid var(--border);
  }
  .seg-tab {
    height: 22px; padding: 0 9px; border: none; border-radius: 4px; background: transparent;
    color: var(--text-muted); font-size: 11.5px; font-weight: 500; cursor: pointer; font-family: var(--font-ui);
    transition: all 0.1s;
  }
  .seg-tab:hover { color: var(--text-bright); }
  .seg-tab.active { background: var(--elevated); color: var(--text-bright); box-shadow: 0 1px 2px rgba(0,0,0,0.25); }

  .ddl-preview {
    flex: 1; min-height: 0; padding: 9px 11px; border-radius: 6px; background: var(--editor); border: 1px solid var(--border);
    font-family: var(--font-mono); font-size: 11.5px; line-height: 1.55; color: var(--text);
    white-space: pre-wrap; overflow: auto;
  }
  .ddl-split { display: grid; grid-template-columns: 44% 56%; gap: 8px; flex: 1; min-height: 0; }
  .ddl-col-box {
    display: flex; flex-direction: column; min-height: 0; border-radius: 6px;
    background: var(--editor); border: 1px solid var(--border); overflow: hidden;
  }
  .ddl-col-list { flex: 1; overflow-y: auto; padding: 4px; }
  .ddl-col-row {
    height: 26px; display: flex; align-items: center; gap: 6px; padding: 0 7px; border-radius: 5px;
    cursor: pointer; user-select: none; font-family: var(--font-mono); font-size: 11.5px;
    transition: background 0.1s;
  }
  .ddl-col-row:hover { background: var(--hover); }
  .ddl-col-row.checked { background: var(--tinted-active); color: var(--text-bright); }
  .ddl-col-row .cname { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ddl-col-row .ctype { margin-left: auto; font-size: 10.5px; color: var(--text-dim); flex-shrink: 0; }

  table.mini-grid { width: 100%; border-collapse: collapse; font-family: var(--font-mono); font-size: 11.5px; }
  table.mini-grid th {
    position: sticky; top: 0; background: var(--elevated); text-align: left;
    padding: 5px 10px; color: var(--text-muted); font-weight: 600;
    border-bottom: 1px solid var(--border-strong); border-right: 1px solid var(--border);
  }
  table.mini-grid td {
    padding: 5px 10px; border-bottom: 1px solid var(--border); border-right: 1px solid var(--border); white-space: nowrap;
  }
  table.mini-grid tbody tr:hover td { background: var(--hover); }

  .cart-head { padding: 9px 14px; background: var(--panel); border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: 8px; }
  .cart-list { flex: 1; overflow-y: auto; padding: 12px 14px; display: flex; flex-direction: column; gap: 12px; }
  .cart-group-title { font-size: 10.5px; font-weight: 600; letter-spacing: 0.05em; color: var(--text-dim); text-transform: uppercase; margin-bottom: 5px; }
  .cart-source-sep {
    display: flex; align-items: center; gap: 8px; margin: 7px 0 4px;
    font-family: var(--font-mono); font-size: 10px; color: var(--text-dim); user-select: none;
  }
  .cart-source-sep::before, .cart-source-sep::after { content: ""; flex: 1; height: 1px; background: var(--border); }
  .cart-source-sep::before { flex: 0 0 10px; }
  .cart-source-sep span { color: var(--text-muted); font-weight: 600; }

  .cart-row {
    display: flex; align-items: center; gap: 8px; padding: 6px 10px; border-radius: 6px;
    background: var(--panel); border: 1px solid var(--border); margin-bottom: 4px;
  }
  .cart-row.dragging { opacity: 0.4; }
  .drag-handle { opacity: 0; color: var(--text-dim); cursor: grab; font-size: 12px; letter-spacing: -2px; user-select: none; }
  .cart-row:hover .drag-handle { opacity: 0.8; }
  .cart-row .path { font-family: var(--font-mono); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cart-row .rm { margin-left: auto; opacity: 0; border: none; background: transparent; color: var(--text-dim); cursor: pointer; font-size: 12px; }
  .cart-row:hover .rm { opacity: 1; }
  .cart-row .rm:hover { color: var(--red); }

  .empty-state {
    flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 6px; color: var(--text-dim); font-size: 12px; text-align: center; padding: 24px;
  }

  .cart-footer {
    padding: 10px 14px; background: var(--panel); border-top: 1px solid var(--border);
    display: flex; flex-direction: column; gap: 8px;
  }
  .path-drawer {
    display: none; flex-direction: column; gap: 7px; padding: 10px;
    border-radius: 6px; background: var(--editor); border: 1px solid var(--border);
  }
  .path-drawer.open { display: flex; }
  .form-group { display: flex; flex-direction: column; gap: 4px; }
  .form-group label { font-size: 11px; color: var(--text-muted); }

  .folder-preview {
    font-family: var(--font-mono); font-size: 11.5px; color: var(--text-muted);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;
    cursor: pointer; padding: 3px 6px; border-radius: 5px;
  }
  .folder-preview:hover { background: var(--hover); color: var(--accent-soft); }

  .backdrop {
    position: fixed; inset: 0; background: rgba(0, 0, 0, 0.56); backdrop-filter: blur(3px);
    display: none; align-items: center; justify-content: center; z-index: 80;
  }
  .backdrop.open { display: flex; }
  .sheet {
    width: 520px; max-width: 94vw; max-height: 86vh; overflow: hidden;
    background: var(--sidebar); border: 1px solid var(--border-strong); border-radius: 10px;
    box-shadow: var(--shadow); display: flex; flex-direction: column;
  }
  .sheet-head { padding: 11px 14px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .sheet-title { font-size: 13.5px; font-weight: 600; color: var(--text-bright); }
  .sheet-body { padding: 12px 14px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
  .sheet-foot { padding: 10px 14px; border-top: 1px solid var(--border); display: flex; align-items: center; justify-content: flex-end; gap: 6px; }

  .ctx-menu {
    position: fixed; display: none; min-width: 200px; padding: 4px;
    background: var(--elevated); border: 1px solid var(--border-strong); border-radius: 7px;
    box-shadow: var(--shadow); z-index: 100;
  }
  .ctx-menu.open { display: block; }
  .ctx-item { display: flex; align-items: center; justify-content: space-between; padding: 6px 10px; border-radius: 5px; font-size: 12px; cursor: pointer; }
  .ctx-item:hover { background: var(--tinted-active); color: var(--text-bright); }
  .ctx-item.danger { color: var(--red); }

  .toast {
    position: fixed; top: 52px; left: 50%; transform: translateX(-50%) translateY(-8px);
    padding: 8px 14px; border-radius: 8px;
    background: var(--elevated); border: 1px solid var(--border-strong); box-shadow: var(--shadow);
    font-size: 12px; color: var(--text-bright); z-index: 120;
    opacity: 0; pointer-events: none; transition: all 0.16s ease;
    max-width: min(560px, 90vw); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
</style>
</head>
<body>
<div class="app">
  <header class="topbar">
    <button class="btn-icon active" id="btnToggleHistory" title="Ẩn / hiện danh sách UpdateFiles (.upd)" onclick="toggleHistoryPanel()">
      <svg class="ico" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/></svg>
    </button>

    <div class="proj-pill" id="projPill" title="Dự án đang mở">
      <svg class="ico ico-xs" viewBox="0 0 24 24"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
      <span id="activeProjectCode">...</span>
    </div>

    <div class="db-pill" id="dbPill" title="Kết nối SQL từ Web.config của dự án">
      <span class="dot-warn" id="dbDot"></span>
      <span id="dbLabel">Đang kết nối SQL...</span>
    </div>

    <button class="user-pill" id="btnUserSetting" title="Mở VS Code Settings (fbo-autocomplete.updateUser)" onclick="vscode.postMessage({ type: 'openSettings' })">
      <svg class="ico ico-xs" viewBox="0 0 24 24"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
      <span id="userSettingLabel">User: Tất cả</span>
    </button>

    <div class="topbar-right">
      <button class="btn-clear" id="btnClearAll" title="Xóa trắng màn hình để làm yêu cầu khác" onclick="clearForNewRequest()">
        <svg class="ico ico-xs" viewBox="0 0 24 24"><path d="m7 21-4.3-4.3a1 1 0 0 1 0-1.4l9.6-9.6a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L13 19"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>
        <span id="clearLabel">Clear</span>
      </button>
      <button class="btn-icon" title="Đổi giao diện Dark / Light" onclick="toggleTheme()">
        <svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
      </button>
    </div>
  </header>

  <div class="workspace">
    <!-- LEFT: UpdateFiles\{MA_DA} -->
    <aside class="history-panel" id="historyPanel">
      <div class="panel-head">
        <div class="pane-title-row">
          <div class="seg-tabs" id="historyModeTabs">
            <button class="seg-tab active" id="tabHistUpd" onclick="setHistoryTab('upd')">.upd</button>
            <button class="seg-tab" id="tabHistFolder" onclick="setHistoryTab('folder')" title="Thư mục update đã tạo (Save To Dir) — click để copy đường dẫn gửi BA">Folder</button>
          </div>
          <div style="margin-left:auto;display:flex;align-items:center;gap:3px;">
            <button class="btn-icon btn-danger-subtle" id="btnDeleteUpdSel" style="display:none;width:22px;height:22px;" title="Xóa các file .upd đang chọn" onclick="deleteSelectedUpdsNow()">
              <svg class="ico ico-xs" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
            </button>
            <button class="btn-icon" id="btnClearUpdSel" style="display:none;width:22px;height:22px;" title="Bỏ chọn tất cả .upd" onclick="clearSelectedUpds()">
              <svg class="ico ico-xs" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            </button>
          </div>
        </div>
        <input class="input input-mono" id="historySearch" spellcheck="false" placeholder="Lọc nhanh tên .upd..." oninput="renderHistoryList()" />
      </div>
      <div class="pane-scroll" id="historyList"><div class="empty-state">Đang tải...</div></div>
    </aside>

    <!-- CENTER + RIGHT -->
    <section class="main-surface">
      <!-- CENTER: FILES & SQL / MENU -->
      <div class="update-left" id="centerPanel" ondragover="onCenterDragOver(event)" ondragleave="onCenterDragLeave(event)" ondrop="onCenterDrop(event)">
        <div class="panel-head">
          <div class="pane-title-row">
            <div class="seg-tabs" id="centerModeTabs">
              <button class="seg-tab active" id="tabModeFilesSql" onclick="setCenterMode('filesSql')">Files &amp; SQL</button>
              <button class="seg-tab" id="tabModeMenu" onclick="setCenterMode('menu')" title="Danh sách Menu (wcommand / command) để đẩy script cập nhật">Menu</button>
            </div>
            <div style="margin-left:auto;display:flex;gap:4px;align-items:center;">
              <button class="btn-icon" style="width:24px;height:24px;border-color:var(--border-strong);background:var(--elevated)" title="Refresh: tải lại File, SQL và UpdateFiles" onclick="refreshAllNow()">
                <svg class="ico ico-xs" viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
              </button>
              <button class="btn-icon" id="btnFindMenuFromActive" style="display:none;width:24px;height:24px;border-color:var(--border-strong);background:var(--elevated)" title="Tìm Menu từ đường dẫn file trong Clipboard (hỗ trợ nhiều file) hoặc từ file đang mở" onclick="findMenuFromActiveFile()">
                <svg class="ico ico-xs" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><circle cx="11.5" cy="14.5" r="2.5"/><path d="M13.5 16.5 15.5 18.5"/></svg>
              </button>
              <button class="btn-icon" id="btnToggleSourcePath" style="width:24px;height:24px;border-color:var(--border-strong);background:var(--elevated)" title="Đổi thư mục nguồn quét file (mặc định ẩn)" onclick="toggleSourcePathBar()">
                <svg class="ico ico-xs" viewBox="0 0 24 24"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>
              </button>
              <button class="btn btn-sm" id="btnBulkPaste" onclick="openBulkPasteModal()">Dán</button>
              <button class="btn btn-sm" id="btnToggleFileChips" onclick="toggleFileFilterChips()">Lọc ▾</button>
            </div>
          </div>
          <div class="source-path-wrap" id="sourcePathWrap" onclick="event.stopPropagation()">
            <div class="source-path-bar" id="sourcePathBar">
              <button class="sp-btn" title="Chọn thư mục từ máy tính..." onclick="browseSourceFolder()">
                <svg class="ico ico-xs" viewBox="0 0 24 24"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>
              </button>
              <input id="inpSourceRoot" spellcheck="false" value="" placeholder="Dán hoặc chọn thư mục nguồn..."
                onfocus="openSourcePathDropdown()"
                oninput="onSourceRootInput()"
                onpaste="setTimeout(applySourceRoot, 30)"
                onblur="applySourceRootIfChanged()"
                onkeydown="onSourceRootKeyDown(event)" />
              <button class="sp-btn" title="Đường dẫn đã nhập gần đây" onclick="toggleSourcePathDropdown(event)">▾</button>
              <button class="sp-btn source-path-reset" title="Khôi phục về thư mục dự án mặc định" onclick="resetSourceRoot()">↺</button>
            </div>
            <div class="sp-dropdown" id="sourcePathDropdown"></div>
          </div>
          <input class="input input-mono" id="updOmniSearch" spellcheck="false" style="height:31px;" placeholder="Tìm file, proc, view, trigger (cách dấu ,)..." oninput="onOmniSearchInput()" />
          <div style="display:flex;align-items:center;gap:6px;">
            <div class="seg-tabs" id="filesSqlScopeTabs" style="padding:1px;">
              <button class="seg-tab active" data-scope="all" style="height:20px;padding:0 8px;font-size:11px;" onclick="setOmniScope('all', this)">All</button>
              <button class="seg-tab" data-scope="files" style="height:20px;padding:0 8px;font-size:11px;" onclick="setOmniScope('files', this)">Files</button>
              <button class="seg-tab" data-scope="app" style="height:20px;padding:0 8px;font-size:11px;" onclick="setOmniScope('app', this)" title="SQL App">App</button>
              <button class="seg-tab" data-scope="sys" style="height:20px;padding:0 8px;font-size:11px;" onclick="setOmniScope('sys', this)" title="SQL Sys">Sys</button>
            </div>
            <div class="seg-tabs" id="menuViewToggle" style="display:none;padding:1px;">
              <button class="seg-tab active" id="btnMenuFlat" style="height:20px;padding:0 8px;font-size:11px;" onclick="setMenuViewMode('flat')" title="Chế độ phẳng — chỉ hiện menu con kèm gợi ý menu cha">Flat</button>
              <button class="seg-tab" id="btnMenuTree" style="height:20px;padding:0 8px;font-size:11px;" onclick="setMenuViewMode('tree')" title="Chế độ cây đầy đủ — gồm cả menu cha và menu con">Tree</button>
            </div>
            <div style="margin-left:auto;display:flex;align-items:center;gap:6px;">
              <select id="sqlDaysFilter" class="input input-mono" style="width:52px;height:22px;padding:0 4px;font-size:11px;" title="Lọc file &amp; SQL sửa trong N ngày gần nhất (* = tất cả, 1 = hôm nay, 3 = 3 ngày gần nhất)" onchange="onDaysFilterChanged()">
                <option value="*">*</option>
                <option value="1" selected>1d</option>
                <option value="2">2d</option>
                <option value="3">3d</option>
                <option value="4">4d</option>
                <option value="5">5d</option>
                <option value="6">6d</option>
                <option value="7">7d</option>
                <option value="8">8d</option>
                <option value="9">9d</option>
                <option value="10">10d</option>
              </select>
            </div>
          </div>
          <div class="chip-row" id="fileFilterChips">
            <span class="chip" onclick="toggleChip(this)">.f</span>
            <span class="chip" onclick="toggleChip(this)">.xml</span>
            <span class="chip" onclick="toggleChip(this)">Dir</span>
            <span class="chip" onclick="toggleChip(this)">Grid</span>
            <span class="chip" onclick="toggleChip(this)">Filter</span>
            <span class="chip" onclick="toggleChip(this)">Report</span>
            <span class="chip" onclick="toggleChip(this)">Upload</span>
          </div>
        </div>

        <div class="pane-scroll" id="updOmniTree" style="padding:8px;"></div>

        <div class="push-bar">
          <button class="btn btn-primary" id="btnPushToCart" onclick="pushCheckedToCart()">+ Thêm 0 mục vào gói →</button>
          <button class="btn btn-ghost btn-sm" onclick="clearAllTreeChecks()" title="Bỏ chọn tất cả">↺</button>
        </div>
      </div>

      <!-- RIGHT: STAGING & EXPORT -->
      <div class="update-right">
        <div class="cart-head">
          <span style="font-family:var(--font-mono);font-weight:600;font-size:12.5px;color:var(--text-bright);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" id="activeUpdBadge"></span>
          <div style="margin-left:auto;display:flex;gap:5px;align-items:center;">
            <button class="btn-icon" style="width:26px;height:26px;border-color:var(--border-strong);background:var(--elevated)" title="Data Script &amp; Cột (Add / Alter / Drop)" onclick="openDataQueryModal('App', 'data')">
              <svg class="ico ico-xs" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>
            </button>
            <button class="btn btn-sm" id="btnAppSql" onclick="openCustomSqlModal('App')">App SQL <span class="dot-active" id="dotAppSql" style="display:none"></span></button>
            <button class="btn btn-sm" id="btnSysSql" onclick="openCustomSqlModal('Sys')">Sys SQL <span class="dot-active" id="dotSysSql" style="display:none"></span></button>
            <button class="btn btn-sm btn-ghost" title="Thao tác khác" onclick="openMoreMenu(event)">⋯</button>
          </div>
        </div>

        <div class="cart-list" id="cartList"></div>

        <div class="cart-footer">
          <div class="path-drawer" id="pathDrawer">
            <div class="form-group">
              <label>Program Dir (config.db → webprogram_dir)</label>
              <input class="input input-mono" id="inpProgramDir" spellcheck="false" value="" />
            </div>
            <div class="form-group">
              <label>Save To Dir (config.db → update_dir)</label>
              <input class="input input-mono" id="inpSaveToDir" spellcheck="false" value="" oninput="updateOutputPreview()" />
            </div>
            <div class="form-group">
              <label>File .upd</label>
              <input class="input input-mono" id="inpUpdFile" spellcheck="false" value="" />
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:8px;">
            <input class="input input-mono" id="updMemo" spellcheck="false" style="width:148px" value="" placeholder="Yêu cầu mấy ?" oninput="updateOutputPreview()" />
            <span class="folder-preview" id="updFolderPreview" title="Click để mở thư mục đích" onclick="openCurrentOutputFolder()"></span>
            <button class="btn btn-sm btn-ghost" onclick="document.getElementById('pathDrawer').classList.toggle('open')">Đường dẫn ▾</button>
          </div>

          <div class="upd-actions">
            <button class="btn-icon" title="Mở file .upd" aria-label="Mở file .upd" onclick="vscode.postMessage({ type: 'browseLoadUpd' })"><svg class="ico" viewBox="0 0 24 24"><path d="M3 19V6a1 1 0 0 1 1-1h5l2 2h7a1 1 0 0 1 1 1v2"/><path d="M3 19l3-9h16l-3 9z"/></svg></button>
            <button class="btn-icon" title="Lưu file .upd" aria-label="Lưu file .upd" onclick="saveUpdNow()"><svg class="ico" viewBox="0 0 24 24"><path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/></svg></button>
            <span style="flex:1"></span>
            <span class="upd-output" id="updOutputActions" hidden>
              <button class="btn-icon" id="btnZipUpdate" title="Nén thành .zip và mở nơi chứa file" aria-label="Nén thành .zip" onclick="zipOutputFolderNow()"><svg class="ico" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4"/></svg></button>
              <button class="btn-icon btn-danger-subtle" style="border-color:transparent" title="Xóa thư mục update vừa tạo" aria-label="Xóa thư mục update" onclick="deleteOutputFolderNow()"><svg class="ico" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></button>
            </span>
            <button class="btn btn-primary" id="btnCreateUpdate" onclick="createUpdateNow()">Create Update</button>
          </div>
        </div>
      </div>
    </section>
  </div>
</div>

<!-- MODAL: DÁN DANH SÁCH FILE & SQL -->
<div class="backdrop" id="modalBulkPaste" onclick="if(event.target===this)closeModal('modalBulkPaste')">
  <div class="sheet" style="width:480px">
    <div class="sheet-head"><span class="sheet-title">Dán danh sách File &amp; SQL</span><button class="btn-icon" onclick="closeModal('modalBulkPaste')">✕</button></div>
    <div class="sheet-body">
      <div style="font-size:11.5px;color:var(--text-muted)">Hỗ trợ đường dẫn file (đầy đủ / ngắn như Dir\\SVTran.f) và tên SQL object (Proc, Func, View, Trigger — mỗi dòng hoặc cách nhau dấu phẩy):</div>
      <textarea class="input input-mono" id="bulkPasteInput" spellcheck="false" style="height:140px;padding:8px;resize:vertical" placeholder="Dir\\SVTran.f&#10;Grid\\SVDetail.f&#10;rs_rptStockSummary, fn_GetRateQD"></textarea>
    </div>
    <div class="sheet-foot"><button class="btn" onclick="closeModal('modalBulkPaste')">Hủy</button><button class="btn btn-primary" id="btnApplyBulkPaste" onclick="applyBulkPaste()">Thêm vào gói</button></div>
  </div>
</div>

<!-- MODAL: APP SQL / SYS SQL -->
<div class="backdrop" id="modalCustomSql" onclick="if(event.target===this)closeModal('modalCustomSql')">
  <div class="sheet" style="width:580px">
    <div class="sheet-head">
      <span class="sheet-title" id="customSqlTitle">App SQL (00.OtherSQL_app.sql)</span>
      <div style="display:flex;align-items:center;gap:4px;">
        <button class="btn-icon" style="width:26px;height:26px" title="Data Script &amp; Cột (Add / Alter / Drop)" onclick="closeModal('modalCustomSql');openDataQueryModal(activeCustomSqlRole, 'column')">
          <svg class="ico ico-xs" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>
        </button>
        <button class="btn-icon" onclick="closeModal('modalCustomSql')">✕</button>
      </div>
    </div>
    <div class="sheet-body">
      <textarea class="input input-mono" id="customSqlEditor" spellcheck="false" style="height:240px;padding:8px;resize:vertical" onkeydown="if(event.ctrlKey&&event.key==='Enter'){event.preventDefault();saveCustomSql();}"></textarea>
    </div>
    <div class="sheet-foot">
      <span style="margin-right:auto;font-size:11px;color:var(--text-dim)">Ctrl+Enter để lưu</span>
      <button class="btn btn-primary" onclick="saveCustomSql()">Lưu &amp; Đóng</button>
    </div>
  </div>
</div>

<!-- MODAL: TABLE TOOLS (DATA SCRIPT + ADD/ALTER/DROP COLUMN) -->
<div class="backdrop" id="modalDataQuery" onclick="if(event.target===this)closeModal('modalDataQuery')">
  <div class="sheet" style="width:820px;height:480px;max-height:88vh;">
    <div class="sheet-head">
      <div style="display:flex;align-items:center;gap:8px;">
        <svg class="ico" style="color:#2DD4BF" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>
        <div class="seg-tabs">
          <button class="seg-tab active" id="tabToolData" onclick="switchTableToolTab('data')">Data Script</button>
          <button class="seg-tab" id="tabToolColumn" onclick="switchTableToolTab('column')">Cột (Add / Alter / Drop)</button>
        </div>
        <div style="display:flex;gap:4px;margin-left:2px;">
          <span class="chip active" id="dqRoleApp" onclick="setDataQueryRole('App')">App</span>
          <span class="chip" id="dqRoleSys" onclick="setDataQueryRole('Sys')">Sys</span>
        </div>
      </div>
      <button class="btn-icon" onclick="closeModal('modalDataQuery')">✕</button>
    </div>

    <!-- TAB 1: DATA SCRIPT -->
    <div class="sheet-body" id="toolPaneData" style="flex:1;min-height:0;">
      <div style="display:flex;gap:8px;flex-shrink:0;">
        <div class="bar-field">
          <span class="kw">SELECT</span>
          <input id="dqSelect" value="*" spellcheck="false" onkeydown="if(event.key==='Enter')runDataQueryPreview()" />
        </div>
        <div class="bar-field" style="flex:0 0 240px;">
          <span class="kw">FROM</span>
          <input id="dqFrom" value="dmkh" spellcheck="false" style="font-weight:600" onkeydown="if(event.key==='Enter')runDataQueryPreview()" />
        </div>
      </div>
      <div class="bar-field multiline" style="flex-shrink:0;">
        <span class="kw">WHERE</span>
        <textarea id="dqWhere" rows="3" spellcheck="false" placeholder="ma_kh = '0102152121' AND status = '1'" onkeydown="if(event.ctrlKey&&event.key==='Enter'){event.preventDefault();runDataQueryPreview();}"></textarea>
      </div>
      <div id="dqPreviewWrap" style="display:none;flex:1;min-height:0;flex-direction:column;gap:5px;">
        <div style="display:flex;align-items:center;justify-content:space-between;font-family:var(--font-mono);font-size:11px;color:var(--text-muted);flex-shrink:0;">
          <span id="dqPreviewSql" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"></span>
          <span id="dqPreviewMeta" style="color:var(--emerald);flex-shrink:0;margin-left:8px;"></span>
        </div>
        <div class="mini-grid-wrap" id="dqPreviewGrid"></div>
      </div>
    </div>

    <!-- TAB 2: COLUMN DDL -->
    <div class="sheet-body" id="toolPaneColumn" style="display:none;flex:1;min-height:0;">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
        <div class="bar-field" style="flex:1;min-width:160px;">
          <span class="kw">TABLE</span>
          <input id="ddlTable" value="dmkh" spellcheck="false" placeholder="dmkh hoặc m81$000000" oninput="renderDdlPreview()" onkeydown="if(event.key==='Enter')loadDdlTableColumns()" />
        </div>
        <button class="btn btn-sm" onclick="loadDdlTableColumns()">Tải cột</button>
        <div style="display:flex;gap:4px;">
          <span class="chip active" data-ddl="add" onclick="setDdlMode('add', this)">Add</span>
          <span class="chip" data-ddl="alter" onclick="setDdlMode('alter', this)">Alter</span>
          <span class="chip" data-ddl="drop" onclick="setDdlMode('drop', this)">Drop</span>
        </div>
        <div style="display:flex;gap:4px;">
          <span class="chip active" id="ddlStyleExec" onclick="setDdlStyle('exec')">EXEC fsd_*</span>
          <span class="chip" id="ddlStyleRaw" onclick="setDdlStyle('raw')">Script thuần</span>
        </div>
      </div>
      <div class="ddl-split">
        <div class="ddl-col-box">
          <div style="padding:6px;border-bottom:1px solid var(--border);">
            <input class="input input-mono" id="ddlColSearch" spellcheck="false" style="height:25px;font-size:11.5px;" placeholder="Tìm cột trong bảng..." oninput="renderDdlColList()" />
          </div>
          <div class="ddl-col-list" id="ddlColList"><div class="empty-state">Nhập tên bảng và bấm Tải cột</div></div>
        </div>
        <div class="ddl-preview" id="ddlPreview"></div>
      </div>
    </div>

    <div class="sheet-foot" id="toolFootData">
      <button class="btn" onclick="runDataQueryPreview()">
        <svg class="ico ico-xs" viewBox="0 0 24 24"><polygon points="6 3 20 12 6 21 6 3" fill="currentColor" stroke="none"/></svg>
        <span>Run</span>
      </button>
      <button class="btn btn-primary" onclick="applyDataQueryToCart()">Update</button>
    </div>

    <div class="sheet-foot" id="toolFootColumn" style="display:none;">
      <span style="margin-right:auto;font-family:var(--font-mono);font-size:11px;color:var(--text-muted)" id="ddlSelectedCount">Đã chọn 0 cột</span>
      <button class="btn btn-sm btn-ghost" onclick="clearDdlColChecks()">Bỏ chọn</button>
      <button class="btn btn-primary" id="btnAddDdlToSql" onclick="appendDdlToCustomSql()">+ Vào App SQL</button>
    </div>
  </div>
</div>

<!-- MODAL: UPDATE ALL FROM MENU -->
<div class="backdrop" id="modalMenuAll" onclick="if(event.target===this)closeModal('modalMenuAll')">
  <div class="sheet" style="width:760px;height:540px;max-height:88vh;">
    <div class="sheet-head">
      <div style="display:flex;align-items:center;gap:8px;min-width:0;">
        <svg class="ico" style="color:#FBBF24" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
        <span class="sheet-title" id="menuAllTitle" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Update All from Menu</span>
      </div>
      <button class="btn-icon" onclick="closeModal('modalMenuAll')">✕</button>
    </div>
    <div style="padding:8px 14px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:6px;">
      <div class="seg-tabs" style="padding:1px;flex-shrink:0;">
        <button class="seg-tab active" id="tabMenuAllMain" style="height:23px;padding:0 9px;font-size:11.5px;" onclick="setMenuAllTab('main')">Files &amp; SQL</button>
        <button class="seg-tab" id="tabMenuAllDeclare" style="height:23px;padding:0 9px;font-size:11.5px;" onclick="setMenuAllTab('declare')">Khai báo <span class="dot-active" id="dotMenuAllDeclare" style="display:none"></span></button>
      </div>
      <input class="input input-mono" id="menuAllSearch" spellcheck="false" style="flex:1;height:27px;font-size:12px;" placeholder="Lọc nhanh file, proc, bảng (cách dấu ,)..." oninput="renderMenuAllModal()" />
      <select id="menuAllDays" class="input input-mono" style="width:54px;height:27px;padding:0 4px;font-size:11px;" title="Lọc theo số ngày sửa gần nhất (* = tất cả)" onchange="renderMenuAllModal()">
        <option value="*" selected>*</option>
        <option value="1">1d</option>
        <option value="3">3d</option>
        <option value="7">7d</option>
        <option value="10">10d</option>
      </select>
      <span class="chip" id="btnMenuAllOnlyChecked" style="height:27px;display:inline-flex;align-items:center;padding:0 9px;flex-shrink:0;" onclick="toggleMenuAllOnlyChecked()" title="Chỉ hiện các mục đang tick chọn">Đã chọn</span>
    </div>
    <div class="sheet-body" id="menuAllBody" style="flex:1;min-height:0;"></div>
    <div class="sheet-foot">
      <span style="margin-right:auto;font-family:var(--font-mono);font-size:11px;color:var(--text-muted)" id="menuAllSummary"></span>
      <button class="btn" onclick="closeModal('modalMenuAll')">Hủy</button>
      <button class="btn" id="btnExportDeclSql" style="display:none" onclick="exportDeclareSql()" title="Xuất INSERT của các bảng khai báo đang tick ra 1 file .sql temp">Export .sql</button>
      <button class="btn btn-primary" id="btnApplyMenuAll" onclick="applyMenuAllToCart()">+ Thêm vào gói</button>
    </div>
  </div>
</div>

<!-- CONTEXT MENU -->
<div class="ctx-menu" id="moreMenu">
  <div class="ctx-item" onclick="copyHandoverList();hideCtxMenus()"><span>Copy danh sách gửi bàn giao</span></div>
  <div class="ctx-item danger" onclick="clearCart();hideCtxMenus()"><span>Xóa sạch danh sách</span></div>
</div>

<div class="toast" id="toast"></div>

<script>
const vscode = acquireVsCodeApi();
const ICO_CHEV = '<svg class="ico ico-xs" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>';
const ICO_FOLDER = '<svg class="ico ico-xs" viewBox="0 0 24 24"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>';
const ICO_LOAD = '<svg class="ico ico-xs" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
const ICO_KEY = '<svg class="ico ico-xs" style="color:#FBBF24" viewBox="0 0 24 24"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5 19 11"/></svg>';
const ICO_MENU_V = '<svg class="ico ico-xs" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>';
const ICO_MENU_D = '<svg class="ico ico-xs" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="9" y1="10" x2="9" y2="20"/></svg>';
const ICO_MENU_R = '<svg class="ico ico-xs" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>';
const ICO_BOLT = '<svg class="ico ico-xs" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>';
const ICO_CHK_ON = '<svg class="ico ico-xs" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><polyline points="8 12 11 15 16 9"/></svg>';
const ICO_CHK_OFF = '<svg class="ico ico-xs" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/></svg>';

// Sync initial light/dark with VS Code theme
if (document.body.classList.contains('vscode-light')) {
  document.documentElement.setAttribute('data-theme', 'light');
}

let projectInfo = null;
let defaultSourceRoot = '';
let lastAppliedSourceRoot = '';
let sourceRootDebounce = null;
let recentSourcePaths = [];
let settingUser = '';
let historyItems = [];
let outputFolderItems = [];
let selectedOutputFolders = [];
let selectedUpdFiles = []; // [{ name, fullPath }]
let loadedUpdCache = new Map(); // fullPath -> { name, yc, items, appSql, sysSql }
let updateFileGroups = [];
let updateSqlGroups = [];
let menuItems = [];
let menuById = new Map();
let menuTreeRoots = [];
let menuTreeOpen = {};
let menuViewMode = 'flat'; // 'flat' | 'tree'
let menuFlatLimit = 250;
let menuAllState = null;
let menuAllShowStdFiles = false;
let menuAllShowStdSql = false;
let menuAllOnlyChecked = false;
let menuAllTab = 'main'; // 'main' | 'declare'
let filesLoaded = false;
let sqlLoaded = false;
let menusLoaded = false;
let filesLoading = false;
let sqlLoading = false;
let menusLoading = false;
let cart = [];
let customSql = { App: '', Sys: '' };
let manualCustomSql = { App: '', Sys: '' };
let activeCustomSqlRole = 'App';
let historyKind = 'upd';
let omniScope = 'all';
let lastFilesSqlScope = 'all';
let sectionOpen = { files: true, app: true, sys: true };
let dragIdx = null;
let dataQueryRole = 'App';
let editingCartIdx = null;
let ddlMode = 'add';
let ddlStyle = 'exec';
let ddlTableColumns = [];
let lastOutputFolder = '';
let searchDebounce = null;

function escapeHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function badgeClass(ext) {
  const e = String(ext || '').toUpperCase();
  if (e === 'XML') return 'b-xml';
  if (e === 'XLSX') return 'b-xlsx';
  if (e === 'PROC') return 'b-proc';
  if (e === 'F') return 'b-f';
  if (e === 'UPD') return 'b-upd';
  if (e === 'DIR') return 'b-dir';
  if (e === 'DATA') return 'b-data';
  if (e === 'TBL') return 'b-tbl';
  return 'b-func';
}
function toggleTheme() {
  const h = document.documentElement;
  h.setAttribute('data-theme', h.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
}
function toggleHistoryPanel() {
  const c = document.getElementById('historyPanel').classList.toggle('collapsed');
  document.getElementById('btnToggleHistory').classList.toggle('active', !c);
}

// === MESSAGES FROM EXTENSION ===
window.addEventListener('message', event => {
  const msg = event.data;
  if (!msg || !msg.type) return;

  if (msg.type === 'init') {
    const p = msg.payload;
    projectInfo = p.project;
    settingUser = p.updateUser || '';
    defaultSourceRoot = p.sourceRoot || projectInfo.webProgramDir || '';
    lastAppliedSourceRoot = defaultSourceRoot;
    recentSourcePaths = p.recentSourcePaths || [];

    document.getElementById('activeProjectCode').textContent = projectInfo.maDa || 'PROJECT';
    document.getElementById('projPill').title = projectInfo.tenDa || projectInfo.maDa;
    document.getElementById('inpSourceRoot').value = defaultSourceRoot;
    document.getElementById('inpProgramDir').value = defaultSourceRoot;
    document.getElementById('inpSaveToDir').value = projectInfo.updateDir || '';
    onSourceRootChanged();

    updateUserPill();
    historyItems = p.history || [];
    outputFolderItems = p.outputFolders || [];
    filesLoaded = false;
    sqlLoaded = false;
    menusLoaded = false;
    updateFileGroups = [];
    updateSqlGroups = [];
    menuItems = [];
    menuById = new Map();
    menuTreeRoots = [];
    menuTreeOpen = {};
    renderHistoryList();
    renderOmniUpdateTree();
    updateOutputPreview();
    renderCart();
    if (projectInfo.warning) showToast(projectInfo.warning);
  } else if (msg.type === 'loadingState') {
    if (typeof msg.payload.filesLoading === 'boolean') filesLoading = msg.payload.filesLoading;
    if (typeof msg.payload.sqlLoading === 'boolean') sqlLoading = msg.payload.sqlLoading;
    if (typeof msg.payload.menusLoading === 'boolean') menusLoading = msg.payload.menusLoading;
    renderOmniUpdateTree();
  } else if (msg.type === 'historyLoaded') {
    settingUser = msg.payload.updateUser || '';
    updateUserPill();
    historyItems = msg.payload.history || [];
    outputFolderItems = msg.payload.outputFolders || [];
    renderHistoryList();
    updateOutputPreview();
  } else if (msg.type === 'filesLoaded') {
    filesLoaded = true;
    filesLoading = false;
    updateFileGroups = (msg.payload.groups || []).map((g, i) => ({
      folder: g.folder,
      open: i < 4,
      files: g.files.map(f => ({ ...f, checked: false }))
    }));
    renderOmniUpdateTree();
  } else if (msg.type === 'fileGroupsUpdated') {
    filesLoaded = true;
    filesLoading = false;
    updateFileGroups = (msg.payload.groups || []).map(g => ({
      folder: g.folder,
      open: true,
      files: g.files.map(f => ({ ...f, checked: false }))
    }));
    renderOmniUpdateTree();
  } else if (msg.type === 'dbStatus') {
    const dot = document.getElementById('dbDot');
    const lbl = document.getElementById('dbLabel');
    if (msg.payload.appDb || msg.payload.sysDb) {
      dot.className = 'dot-ok';
      lbl.textContent = [msg.payload.appDb, msg.payload.sysDb ? '_S' : ''].filter(Boolean).join(' · ');
      document.getElementById('dbPill').title = 'App: ' + (msg.payload.appDb || '-') + '\\nSys: ' + (msg.payload.sysDb || '-');
    } else {
      dot.className = 'dot-warn';
      lbl.textContent = 'Chưa có kết nối SQL';
      document.getElementById('dbPill').title = msg.payload.error || 'Không tìm thấy Web.config';
    }
  } else if (msg.type === 'sqlLoaded') {
    sqlLoaded = true;
    sqlLoading = false;
    updateSqlGroups = (msg.payload.groups || []).map(g => ({
      group: g.group,
      kind: g.kind,
      db: g.db,
      open: g.kind === 'PROC',
      items: g.items.map(it => ({ ...it, checked: false }))
    }));
    renderOmniUpdateTree();
  } else if (msg.type === 'menusLoaded') {
    menusLoaded = true;
    menusLoading = false;
    menuFlatLimit = 250;
    menuItems = (msg.payload.items || []).map(it => ({ ...it, checked: false }));
    rebuildMenuIndexAndTree();
    renderOmniUpdateTree();
  } else if (msg.type === 'menuAnalyzed') {
    const p = msg.payload;
    if (!p.ok) {
      document.getElementById('menuAllBody').innerHTML = '<div class="empty-state">Lỗi phân tích: ' + escapeHtml(p.error || '') + '</div>';
      return;
    }
    menuAllState = p.result;
    menuAllShowStdFiles = false;
    menuAllShowStdSql = false;
    renderMenuAllModal();
  } else if (msg.type === 'menusResolvedFromFile') {
    const p = msg.payload || {};
    const ids = p.wmenuIds || [];
    if (omniScope !== 'menu') setCenterMode('menu');
    const searchEl = document.getElementById('updOmniSearch');
    if (ids.length === 0) {
      showToast('Không tìm thấy menu nào khớp với ' + (p.fileName || 'file này'));
      return;
    }
    if (searchEl) searchEl.value = ids.join(', ');
    menuFlatLimit = 250;
    renderOmniUpdateTree();
    if (ids.length === 1) {
      const m = menuById.get(ids[0]);
      showToast('Tìm thấy menu: ' + (m ? (m.bar + ' (' + m.wmenuId + ')') : ids[0]));
    } else {
      showToast('Tìm thấy ' + ids.length + ' menu khớp với ' + (p.fileName || 'file'));
    }
  } else if (msg.type === 'updFilesLoaded') {
    const pkgs = msg.payload.packages || [];
    pkgs.forEach(pkg => {
      loadedUpdCache.set(pkg.fullPath, pkg);
      if (msg.payload.replaceSelected === false && !selectedUpdFiles.some(x => x.fullPath === pkg.fullPath)) {
        selectedUpdFiles.push({ name: pkg.name, fullPath: pkg.fullPath });
      }
    });
    rebuildFromSelectedUpds(true);
  } else if (msg.type === 'bulkPasteResolved') {
    resetBulkPasteBtn();
    const { matched, notFound, timedOut, error } = msg.payload || {};
    let added = 0;
    (matched || []).forEach(it => {
      if (!cart.some(c => c.kind === it.kind && c.label.toLowerCase() === it.label.toLowerCase())) {
        cart.push({ ...it, sourceUpd: '' });
        added++;
      }
    });
    renderCart();
    const bpInput = document.getElementById('bulkPasteInput');
    if (bpInput) bpInput.value = '';
    closeModal('modalBulkPaste');
    if (error) {
      showToast('Lỗi xử lý danh sách dán: ' + error);
    } else {
      let warn = '';
      if (notFound && notFound.length) {
        const preview = notFound.length <= 3 ? ': ' + notFound.join(', ') : '';
        warn = ' (' + notFound.length + ' mục không tìm thấy' + preview + ')';
      }
      if (timedOut) warn += ' [quá thời gian quét]';
      showToast('Đã thêm ' + added + ' mục từ danh sách dán' + warn);
    }
  } else if (msg.type === 'dataQueryResult') {
    const p = msg.payload;
    if (!p.ok) {
      showToast('Lỗi SQL: ' + p.error);
      return;
    }
    document.getElementById('dqPreviewSql').textContent = buildDataQuerySql();
    document.getElementById('dqPreviewMeta').textContent = p.rowCount + ' rows · ' + p.elapsedMs + ' ms · ' + p.role;
    if (p.columns.length === 0) {
      document.getElementById('dqPreviewGrid').innerHTML = '<div class="empty-state">Không có dữ liệu trả về.</div>';
    } else {
      const ths = '<th>#</th>' + p.columns.map(c => '<th>' + escapeHtml(c) + '</th>').join('');
      const trs = p.rows.map((r, i) => '<tr><td>' + (i + 1) + '</td>' + p.columns.map(c => '<td>' + escapeHtml(r[c]) + '</td>').join('') + '</tr>').join('');
      document.getElementById('dqPreviewGrid').innerHTML = '<table class="mini-grid"><thead><tr>' + ths + '</tr></thead><tbody>' + trs + '</tbody></table>';
    }
    document.getElementById('dqPreviewWrap').style.display = 'flex';
  } else if (msg.type === 'tableColumnsLoaded') {
    const p = msg.payload;
    if (!p.ok) {
      showToast('Lỗi tải cột: ' + p.error);
      return;
    }
    ddlTableColumns = (p.columns || []).map(c => ({ ...c, checked: false }));
    renderDdlColList();
    renderDdlPreview();
    showToast('Đã tải ' + ddlTableColumns.length + ' cột của bảng ' + p.tableName);
  } else if (msg.type === 'updSaved') {
    const savedPath = msg.payload.updFilePath || '';
    document.getElementById('inpUpdFile').value = savedPath;
    if (msg.payload.renamedFrom) {
      applyUpdRename(msg.payload.renamedFrom, savedPath);
    } else if (savedPath) {
      const memo = document.getElementById('updMemo').value.trim();
      const name = savedPath.slice(Math.max(savedPath.lastIndexOf('/'), savedPath.lastIndexOf(String.fromCharCode(92))) + 1);
      const yc = memo || name.replace(/\\.upd$/i, '');
      cart = cart.map(c => ({ ...c, sourceUpd: yc }));
      manualCustomSql = { App: '', Sys: '' };
      loadedUpdCache.set(savedPath, { name, fullPath: savedPath, yc, items: cart, appSql: customSql.App, sysSql: customSql.Sys });
      selectedUpdFiles = [{ name, fullPath: savedPath }];
      const badge = document.getElementById('activeUpdBadge');
      if (badge) { badge.textContent = yc; badge.title = name; }
      renderHistoryList();
      renderCart();
    }
    showToast('Đã lưu .upd: ' + savedPath.split('\\\\').pop());
  } else if (msg.type === 'outputFolderState') {
    // bỏ câu trả lời cũ khi ô yêu cầu đã đổi
    if (msg.payload.memo === document.getElementById('updMemo').value.trim()) document.getElementById('updOutputActions').hidden = !msg.payload.exists;
  } else if (msg.type === 'zipDone') {
    document.getElementById('btnZipUpdate').disabled = false;
    showToast(msg.payload.message);
  } else if (msg.type === 'createUpdateDone') {
    const btn = document.getElementById('btnCreateUpdate');
    btn.disabled = false;
    btn.textContent = 'Create Update';
    if (msg.payload.ok) {
      lastOutputFolder = msg.payload.outputFolder || '';
      checkOutputFolder();
      showToast('Đã tạo Update & copy đường dẫn: ' + lastOutputFolder.split('\\\\').pop());
    } else {
      showToast('Lỗi Create Update: ' + msg.payload.error);
    }
  } else if (msg.type === 'recentSourcePathsUpdated') {
    recentSourcePaths = msg.payload.recentSourcePaths || [];
    renderSourcePathDropdown();
  } else if (msg.type === 'sourceRootPicked') {
    recentSourcePaths = msg.payload.recentSourcePaths || [];
    lastAppliedSourceRoot = msg.payload.sourceRoot || '';
    document.getElementById('inpSourceRoot').value = lastAppliedSourceRoot;
    onSourceRootChanged();
    closeSourcePathDropdown();
  } else if (msg.type === 'outputFolderDeleted') {
    lastOutputFolder = '';
    checkOutputFolder();
    showToast('Đã xóa thư mục: ' + (msg.payload.folderName || ''));
  } else if (msg.type === 'updsDeleted') {
    const delSet = new Set((msg.payload.deletedPaths || []).map(p => p.toLowerCase()));
    selectedUpdFiles = selectedUpdFiles.filter(f => !delSet.has(f.fullPath.toLowerCase()));
    (msg.payload.deletedPaths || []).forEach(p => loadedUpdCache.delete(p));
    rebuildFromSelectedUpds(false);
    const errCnt = (msg.payload.errors || []).length;
    showToast('Đã xóa ' + delSet.size + ' file .upd' + (errCnt ? ' (' + errCnt + ' lỗi)' : ''));
  } else if (msg.type === 'outputFoldersDeleted') {
    const delSet = new Set((msg.payload.deletedPaths || []).map(p => p.toLowerCase()));
    selectedOutputFolders = selectedOutputFolders.filter(p => !delSet.has(p.toLowerCase()));
    renderHistoryList();
    const errCnt = (msg.payload.errors || []).length;
    showToast('Đã xóa ' + delSet.size + ' thư mục' + (errCnt ? ' (' + errCnt + ' lỗi)' : ''));
  } else if (msg.type === 'toast') {
    showToast(msg.payload.message);
  }
});

function updateUserPill() {
  const btn = document.getElementById('btnUserSetting');
  const lbl = document.getElementById('userSettingLabel');
  if (settingUser) {
    btn.classList.add('filtered');
    lbl.textContent = 'User: ' + settingUser;
  } else {
    btn.classList.remove('filtered');
    lbl.textContent = 'User: Tất cả';
  }
}

// === HISTORY (.upd & Output Folder trong Save To Dir) ===
function setHistoryTab(tab) {
  historyKind = tab === 'folder' ? 'folder' : 'upd';
  document.getElementById('tabHistUpd')?.classList.toggle('active', historyKind === 'upd');
  document.getElementById('tabHistFolder')?.classList.toggle('active', historyKind === 'folder');
  const inp = document.getElementById('historySearch');
  if (inp) inp.placeholder = historyKind === 'folder' ? 'Lọc thư mục update (cách dấu ,)...' : 'Lọc .upd (cách dấu ,)...';
  renderHistoryList();
}
function renderHistoryList() {
  const q = (document.getElementById('historySearch')?.value || '').trim().toLowerCase();
  const qTerms = q.split(',').map(s => s.trim()).filter(Boolean);
  const isFolderTab = historyKind === 'folder';
  const sourceList = isFolderTab ? outputFolderItems : historyItems;
  const filtered = sourceList.filter(it => {
    if (!isFolderTab && it.kind !== 'upd') return false;
    if (qTerms.length > 0) {
      const nameLower = it.name.toLowerCase();
      const ycLower = (it.yc || '').toLowerCase();
      const hit = qTerms.some(t => nameLower.includes(t) || ycLower.includes(t));
      if (!hit) return false;
    }
    return true;
  });
  const container = document.getElementById('historyList');
  if (filtered.length === 0) {
    container.innerHTML = '<div class="empty-state">Không có ' + (isFolderTab ? 'thư mục update' : 'file .upd') + ' nào khớp' + (settingUser ? ' với user "' + escapeHtml(settingUser) + '"' : '') + '.</div>';
    const selCount = isFolderTab ? selectedOutputFolders.length : selectedUpdFiles.length;
    document.getElementById('btnDeleteUpdSel').style.display = selCount > 0 ? 'inline-flex' : 'none';
    document.getElementById('btnClearUpdSel').style.display = (isFolderTab ? selCount > 0 : selCount > 1) ? 'inline-flex' : 'none';
    return;
  }
  if (isFolderTab) {
    container.innerHTML = filtered.map((it, idx) => {
      const isSel = selectedOutputFolders.some(p => p.toLowerCase() === it.fullPath.toLowerCase());
      const userSpan = it.user ? '<span class="meta-user">' + escapeHtml(it.user) + '</span>' : '';
      return '<div class="upd-item ' + (isSel ? 'active' : '') + '" data-hidx="' + idx + '" onclick="onOutputFolderClick(this)" title="Click để chọn/bỏ chọn và tự động copy các đường dẫn đang chọn gửi BA:\\n' + escapeHtml(it.fullPath) + '">' +
        '<span class="badge b-dir">DIR</span>' +
        '<div class="upd-item-main">' +
          '<div class="upd-item-yc">' + escapeHtml(it.yc || it.name) + '</div>' +
          '<div class="upd-item-meta"><span>' + escapeHtml(it.date || '') + '</span>' + userSpan + '</div>' +
        '</div>' +
        '<button class="upd-item-act" title="Mở thư mục trong Explorer" onclick="event.stopPropagation();openOutputFolderByIdx(' + idx + ')">' + ICO_FOLDER + '</button>' +
      '</div>';
    }).join('');
    container._filtered = filtered;
    const delBtn = document.getElementById('btnDeleteUpdSel');
    if (delBtn) {
      delBtn.style.display = selectedOutputFolders.length > 0 ? 'inline-flex' : 'none';
      delBtn.title = 'Xóa các thư mục đang chọn';
    }
    document.getElementById('btnClearUpdSel').style.display = selectedOutputFolders.length > 0 ? 'inline-flex' : 'none';
    return;
  }
  container.innerHTML = filtered.map((it, idx) => {
    const isSel = selectedUpdFiles.some(x => x.fullPath === it.fullPath);
    const userSpan = it.user ? '<span class="meta-user">' + escapeHtml(it.user) + '</span>' : '';
    return '<div class="upd-item ' + (isSel ? 'active' : '') + '" data-hidx="' + idx + '" onclick="onHistoryItemClick(this)" title="' + escapeHtml(it.name) + '">' +
      '<span class="badge b-upd">UPD</span>' +
      '<div class="upd-item-main">' +
        '<div class="upd-item-yc">' + escapeHtml(it.yc || it.name) + '</div>' +
        '<div class="upd-item-meta"><span>' + escapeHtml(it.date || '') + '</span>' + userSpan + '</div>' +
      '</div>' +
    '</div>';
  }).join('');
  container._filtered = filtered;
  const delBtn = document.getElementById('btnDeleteUpdSel');
  if (delBtn) {
    delBtn.style.display = selectedUpdFiles.length > 0 ? 'inline-flex' : 'none';
    delBtn.title = 'Xóa các file .upd đang chọn';
  }
  document.getElementById('btnClearUpdSel').style.display = selectedUpdFiles.length > 1 ? 'inline-flex' : 'none';
}

function onOutputFolderClick(el) {
  const idx = Number(el.getAttribute('data-hidx'));
  const filtered = document.getElementById('historyList')._filtered || [];
  const it = filtered[idx];
  if (!it || !it.fullPath) return;
  const existIdx = selectedOutputFolders.findIndex(p => p.toLowerCase() === it.fullPath.toLowerCase());
  if (existIdx >= 0) selectedOutputFolders.splice(existIdx, 1);
  else selectedOutputFolders.push(it.fullPath);
  renderHistoryList();
  if (selectedOutputFolders.length > 0) {
    vscode.postMessage({ type: 'copyText', text: selectedOutputFolders.join('\\n') });
    showToast(selectedOutputFolders.length === 1
      ? 'Đã copy đường dẫn: ' + selectedOutputFolders[0]
      : 'Đã copy ' + selectedOutputFolders.length + ' đường dẫn thư mục');
  } else {
    showToast('Đã bỏ chọn thư mục');
  }
}

function openOutputFolderByIdx(idx) {
  const filtered = document.getElementById('historyList')._filtered || [];
  const it = filtered[idx];
  if (!it || !it.fullPath) return;
  vscode.postMessage({ type: 'openFolder', path: it.fullPath });
}

function deleteSelectedUpdsNow() {
  if (historyKind === 'folder') {
    if (selectedOutputFolders.length === 0) return;
    const folders = selectedOutputFolders.map(fp => {
      const found = outputFolderItems.find(x => x.fullPath.toLowerCase() === fp.toLowerCase());
      return { name: found ? found.name : fp.split('\\\\').pop(), fullPath: fp };
    });
    vscode.postMessage({ type: 'deleteSelectedOutputFolders', folders });
    return;
  }
  if (selectedUpdFiles.length === 0) return;
  vscode.postMessage({ type: 'deleteSelectedUpds', files: selectedUpdFiles });
}

function onHistoryItemClick(el) {
  const idx = Number(el.getAttribute('data-hidx'));
  const filtered = document.getElementById('historyList')._filtered || [];
  const it = filtered[idx];
  if (!it) return;
  const existingIdx = selectedUpdFiles.findIndex(x => x.fullPath === it.fullPath);
  if (existingIdx >= 0) {
    selectedUpdFiles.splice(existingIdx, 1);
    rebuildFromSelectedUpds(true);
  } else {
    selectedUpdFiles.push({ name: it.name, fullPath: it.fullPath });
    if (loadedUpdCache.has(it.fullPath)) {
      rebuildFromSelectedUpds(true);
    } else {
      vscode.postMessage({ type: 'loadUpdFiles', files: [{ name: it.name, fullPath: it.fullPath }] });
    }
  }
}

function applyUpdRename(oldPath, newPath) {
  const memo = document.getElementById('updMemo').value.trim();
  const name = newPath.slice(Math.max(newPath.lastIndexOf('/'), newPath.lastIndexOf(String.fromCharCode(92))) + 1);
  const pkg = loadedUpdCache.get(oldPath) || {};
  loadedUpdCache.delete(oldPath);
  cart = cart.map(c => c.sourceUpd === pkg.yc ? { ...c, sourceUpd: memo } : c);
  loadedUpdCache.set(newPath, { ...pkg, name, fullPath: newPath, yc: memo, items: cart, appSql: customSql.App, sysSql: customSql.Sys });
  selectedUpdFiles = [{ name, fullPath: newPath }];
  const badge = document.getElementById('activeUpdBadge');
  badge.textContent = memo;
  badge.title = name;
  renderHistoryList();
  renderCart();
}
function rebuildFromSelectedUpds(showNotice) {
  const manualItems = cart.filter(c => !c.sourceUpd);
  const merged = [];
  const seen = new Set();
  const appSqlParts = [];
  const sysSqlParts = [];
  const ycs = [];

  selectedUpdFiles.forEach(f => {
    const pkg = loadedUpdCache.get(f.fullPath);
    if (!pkg) return;
    ycs.push(pkg.yc);
    (pkg.items || []).forEach(it => {
      const key = it.kind + '|' + it.badge + '|' + it.label.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push({ ...it, sourceUpd: pkg.yc });
      }
    });
    if (pkg.appSql && pkg.appSql.trim()) {
      appSqlParts.push('-- === [' + pkg.yc + '] ===\\n' + pkg.appSql.trim() + '\\nGO');
    }
    if (pkg.sysSql && pkg.sysSql.trim()) {
      sysSqlParts.push('-- === [' + pkg.yc + '] ===\\n' + pkg.sysSql.trim() + '\\nGO');
    }
  });

  manualItems.forEach(it => {
    const key = it.kind + '|' + it.badge + '|' + it.label.toLowerCase();
    if (!seen.has(key)) { seen.add(key); merged.push(it); }
  });

  if (manualCustomSql.App.trim()) appSqlParts.push(manualCustomSql.App.trim());
  if (manualCustomSql.Sys.trim()) sysSqlParts.push(manualCustomSql.Sys.trim());

  cart = merged;
  customSql.App = appSqlParts.join('\\n\\n');
  customSql.Sys = sysSqlParts.join('\\n\\n');
  document.getElementById('dotAppSql').style.display = customSql.App.trim() ? 'inline-block' : 'none';
  document.getElementById('dotSysSql').style.display = customSql.Sys.trim() ? 'inline-block' : 'none';

  const badgeEl = document.getElementById('activeUpdBadge');
  badgeEl.textContent = ycs.length === 0 ? '' : (ycs.length === 1 ? ycs[0] : ycs.join(' + ') + ' (' + ycs.length + ')');
  badgeEl.title = selectedUpdFiles.map(f => f.name).join('\\n');

  if (ycs.length > 0) {
    document.getElementById('updMemo').value = ycs.join('_');
    updateOutputPreview();
  }
  if (selectedUpdFiles.length === 1) {
    document.getElementById('inpUpdFile').value = selectedUpdFiles[0].fullPath;
  }

  renderHistoryList();
  renderCart();
  if (showNotice) {
    if (ycs.length > 1) showToast('Đã gom ' + ycs.length + ' .upd (' + ycs.join(' + ') + ') — script ngăn cách bằng GO');
    else if (ycs.length === 1) showToast('Đã nạp ' + ycs[0]);
  }
}

function clearSelectedUpds() {
  if (historyKind === 'folder') {
    selectedOutputFolders = [];
    renderHistoryList();
    showToast('Đã bỏ chọn tất cả thư mục');
    return;
  }
  selectedUpdFiles = [];
  rebuildFromSelectedUpds(false);
  showToast('Đã bỏ chọn tất cả .upd');
}

// === SOURCE ROOT OVERRIDE (Mặc định ẩn, có browse folder + dropdown cache lịch sử) ===
function toggleSourcePathBar() {
  const wrap = document.getElementById('sourcePathWrap');
  const open = wrap.classList.toggle('open');
  document.getElementById('btnToggleSourcePath').classList.toggle('active', open);
  if (open) {
    document.getElementById('inpSourceRoot').focus();
    openSourcePathDropdown();
  } else {
    closeSourcePathDropdown();
  }
}
function onSourceRootChanged() {
  const val = (document.getElementById('inpSourceRoot')?.value || '').trim();
  const normVal = val.replace(/\\/+$/, '').replace(/\\\\+$/, '').toLowerCase();
  const normDef = defaultSourceRoot.replace(/\\/+$/, '').replace(/\\\\+$/, '').toLowerCase();
  const isCustom = Boolean(normVal) && normVal !== normDef;
  document.getElementById('sourcePathBar').classList.toggle('custom', isCustom);
  document.getElementById('btnToggleSourcePath').title = isCustom
    ? 'Thư mục nguồn: ' + val
    : 'Đổi thư mục nguồn quét file (mặc định: ' + defaultSourceRoot + ')';
  document.getElementById('inpProgramDir').value = val || defaultSourceRoot;
}
function onSourceRootInput() {
  onSourceRootChanged();
  clearTimeout(sourceRootDebounce);
  sourceRootDebounce = setTimeout(applySourceRootIfChanged, 500);
}
function applySourceRootIfChanged() {
  const val = (document.getElementById('inpSourceRoot')?.value || '').trim();
  if (!val) return;
  if (val.toLowerCase() !== lastAppliedSourceRoot.toLowerCase()) {
    applySourceRoot();
  }
}
function onSourceRootKeyDown(e) {
  if (e.key === 'Enter') { e.preventDefault(); applySourceRoot(); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); openSourcePathDropdown(); }
  else if (e.key === 'Escape') { closeSourcePathDropdown(); }
}
function renderSourcePathDropdown() {
  const dd = document.getElementById('sourcePathDropdown');
  if (!dd) return;
  const rows = [];
  if (defaultSourceRoot) {
    rows.push(
      '<div class="sp-opt" onclick="selectCachedSourcePath(-1)">' +
        '<span class="sp-path" title="' + escapeHtml(defaultSourceRoot) + '">' + escapeHtml(defaultSourceRoot) + '</span>' +
        '<span class="sp-tag">Mặc định</span>' +
      '</div>'
    );
  }
  recentSourcePaths.forEach((p, idx) => {
    rows.push(
      '<div class="sp-opt" onclick="selectCachedSourcePath(' + idx + ')">' +
        '<span class="sp-path" title="' + escapeHtml(p) + '">' + escapeHtml(p) + '</span>' +
        '<button class="sp-del" title="Xóa khỏi lịch sử" onclick="event.stopPropagation();removeCachedSourcePath(' + idx + ')">✕</button>' +
      '</div>'
    );
  });
  dd.innerHTML = rows.join('') || '<div class="sp-opt" style="color:var(--text-dim);cursor:default">Chưa có đường dẫn đã lưu</div>';
}
function openSourcePathDropdown() {
  renderSourcePathDropdown();
  document.getElementById('sourcePathDropdown').classList.add('open');
}
function closeSourcePathDropdown() {
  document.getElementById('sourcePathDropdown')?.classList.remove('open');
}
function toggleSourcePathDropdown(e) {
  e.stopPropagation();
  const dd = document.getElementById('sourcePathDropdown');
  if (dd.classList.contains('open')) dd.classList.remove('open');
  else openSourcePathDropdown();
}
function selectCachedSourcePath(idx) {
  const target = idx < 0 ? defaultSourceRoot : recentSourcePaths[idx];
  if (!target) return;
  document.getElementById('inpSourceRoot').value = target;
  onSourceRootChanged();
  closeSourcePathDropdown();
  applySourceRoot();
}
function removeCachedSourcePath(idx) {
  const target = recentSourcePaths[idx];
  if (!target) return;
  vscode.postMessage({ type: 'removeRecentSourcePath', path: target });
}
function browseSourceFolder() {
  const p = getCurrentFilterParams();
  vscode.postMessage({ type: 'browseSourceRoot', ...p });
}
function applySourceRoot() {
  clearTimeout(sourceRootDebounce);
  onSourceRootChanged();
  closeSourcePathDropdown();
  const val = (document.getElementById('inpSourceRoot')?.value || '').trim();
  if (!val) return;
  lastAppliedSourceRoot = val;
  const p = getCurrentFilterParams();
  vscode.postMessage({ type: 'changeSourceRoot', sourceRoot: val, ...p });
}
function resetSourceRoot() {
  document.getElementById('inpSourceRoot').value = defaultSourceRoot;
  lastAppliedSourceRoot = defaultSourceRoot;
  onSourceRootChanged();
  closeSourcePathDropdown();
  const p = getCurrentFilterParams();
  vscode.postMessage({ type: 'changeSourceRoot', sourceRoot: defaultSourceRoot, ...p });
}

// === OMNI-SEARCH TREE ===
function toggleFileFilterChips() { document.getElementById('fileFilterChips').classList.toggle('open'); }
function toggleChip(el) { el.classList.toggle('active'); triggerServerFileFilter(); }
function getCurrentFilterParams() {
  return {
    sourceRoot: (document.getElementById('inpSourceRoot')?.value || '').trim(),
    query: (document.getElementById('updOmniSearch')?.value || '').trim(),
    chips: Array.from(document.querySelectorAll('#fileFilterChips .chip.active')).map(c => c.textContent.trim()),
    maxDays: document.getElementById('sqlDaysFilter')?.value || '1'
  };
}
function refreshAllNow() {
  const p = getCurrentFilterParams();
  vscode.postMessage({ type: 'refreshAll', includeMenus: omniScope === 'menu' || menusLoaded, ...p });
}
function clearForNewRequest() {
  vscode.postMessage({ type: 'resetPanel' });
}
function loadSourcesNow(wantFiles, wantSql, force = false) {
  const p = getCurrentFilterParams();
  vscode.postMessage({ type: 'loadSources', files: wantFiles, sql: wantSql, force, ...p });
}
function loadMenusNow(force = false) {
  vscode.postMessage({ type: 'loadMenus', force });
}
function setMenuViewMode(mode) {
  menuViewMode = mode === 'tree' ? 'tree' : 'flat';
  document.getElementById('btnMenuFlat')?.classList.toggle('active', menuViewMode === 'flat');
  document.getElementById('btnMenuTree')?.classList.toggle('active', menuViewMode === 'tree');
  renderOmniUpdateTree();
}
function setCenterMode(mode) {
  const isMenu = mode === 'menu';
  document.getElementById('tabModeFilesSql')?.classList.toggle('active', !isMenu);
  document.getElementById('tabModeMenu')?.classList.toggle('active', isMenu);

  const scopeTabsEl = document.getElementById('filesSqlScopeTabs');
  const daysEl = document.getElementById('sqlDaysFilter');
  const toggleEl = document.getElementById('menuViewToggle');
  const btnSrc = document.getElementById('btnToggleSourcePath');
  const btnChips = document.getElementById('btnToggleFileChips');
  const btnActiveMenu = document.getElementById('btnFindMenuFromActive');
  const searchEl = document.getElementById('updOmniSearch');

  if (scopeTabsEl) scopeTabsEl.style.display = isMenu ? 'none' : 'inline-flex';
  if (daysEl) daysEl.style.display = isMenu ? 'none' : '';
  if (toggleEl) toggleEl.style.display = isMenu ? 'inline-flex' : 'none';
  if (btnSrc) btnSrc.style.display = isMenu ? 'none' : '';
  if (btnChips) btnChips.style.display = isMenu ? 'none' : '';
  if (btnActiveMenu) btnActiveMenu.style.display = isMenu ? 'inline-flex' : 'none';
  if (isMenu) {
    document.getElementById('sourcePathWrap')?.classList.remove('open');
    document.getElementById('fileFilterChips')?.classList.remove('open');
    btnSrc?.classList.remove('active');
    closeSourcePathDropdown();
  }
  if (searchEl) {
    searchEl.placeholder = isMenu
      ? 'Tìm tên menu, wmenu_id, menu_id, sysid, syscode, link (cách dấu ,)...'
      : 'Tìm file, proc, view, trigger (cách dấu ,)...';
  }

  if (isMenu) {
    omniScope = 'menu';
    if (!menusLoaded && !menusLoading) loadMenusNow(false);
    renderOmniUpdateTree();
  } else {
    const targetScope = lastFilesSqlScope || 'all';
    const targetBtn = document.querySelector('#filesSqlScopeTabs [data-scope="' + targetScope + '"]');
    setOmniScope(targetScope, targetBtn);
  }
}
function setOmniScope(scope, el) {
  omniScope = scope;
  if (scope !== 'menu') lastFilesSqlScope = scope;
  document.querySelectorAll('#filesSqlScopeTabs [data-scope]').forEach(c => {
    c.classList.toggle('active', el ? c === el : c.getAttribute('data-scope') === scope);
  });
  const q = (document.getElementById('updOmniSearch')?.value || '').trim();
  if (scope === 'files' && !filesLoaded && !filesLoading) {
    loadSourcesNow(true, false);
  } else if ((scope === 'app' || scope === 'sys') && !sqlLoaded && !sqlLoading) {
    loadSourcesNow(false, true);
  } else if ((scope === 'all' || scope === 'files') && filesLoaded && q) {
    triggerServerFileFilter();
    return;
  }
  renderOmniUpdateTree();
}
function onDaysFilterChanged() {
  if (omniScope === 'all' || omniScope === 'files') triggerServerFileFilter();
  if ((omniScope === 'all' || omniScope === 'app' || omniScope === 'sys') && !sqlLoaded && !sqlLoading) {
    loadSourcesNow(false, true);
  }
  renderOmniUpdateTree();
}
function onOmniSearchInput() {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    const q = (document.getElementById('updOmniSearch')?.value || '').trim();
    if (omniScope === 'menu') {
      menuFlatLimit = 250;
      if (!menusLoaded && !menusLoading) loadMenusNow(false);
      else renderOmniUpdateTree();
      return;
    }
    if (q) {
      // Tự mở các nhóm khi bắt đầu gõ tìm kiếm (sau đó user vẫn có thể bấm thu gọn lại bình thường)
      sectionOpen.files = true;
      sectionOpen.app = true;
      sectionOpen.sys = true;
      updateSqlGroups.forEach(g => g.open = true);
    }
    const needFiles = (omniScope === 'all' || omniScope === 'files');
    const needSql = (omniScope === 'all' || omniScope === 'app' || omniScope === 'sys');
    if (q) {
      if (needFiles && !filesLoaded && !filesLoading && needSql && !sqlLoaded && !sqlLoading) {
        loadSourcesNow(true, true);
        return;
      }
      if (needSql && !sqlLoaded && !sqlLoading) loadSourcesNow(false, true);
    }
    if (needFiles && (filesLoaded || q)) triggerServerFileFilter();
    else renderOmniUpdateTree();
  }, 150);
}
function triggerServerFileFilter() {
  const p = getCurrentFilterParams();
  vscode.postMessage({ type: 'filterFiles', ...p });
}
function omniMatches(text, rawQuery) {
  if (!rawQuery) return true;
  const orGroups = rawQuery.split(',').map(s => s.trim()).filter(Boolean);
  const target = String(text || '').toLowerCase();
  return orGroups.some(grp => grp.split(/\\s+/).filter(Boolean).every(t => target.includes(t.toLowerCase())));
}
function toggleUpdFileGroup(i) { updateFileGroups[i].open = !updateFileGroups[i].open; renderOmniUpdateTree(); }
function toggleUpdSqlGroup(i) { updateSqlGroups[i].open = !updateSqlGroups[i].open; renderOmniUpdateTree(); }
function toggleSection(key) { sectionOpen[key] = !sectionOpen[key]; renderOmniUpdateTree(); }
function stageWholeFileGroup(gi) {
  let added = 0;
  (updateFileGroups[gi]?.files || []).forEach(f => {
    if (!cart.some(c => c.kind === 'FILE' && c.label.toLowerCase() === f.rel.toLowerCase())) {
      cart.push({ kind: 'FILE', badge: f.ext, label: f.rel, fullPath: f.full, sourceUpd: '' });
      added++;
    }
  });
  renderCart();
  showToast(added > 0 ? 'Đã thêm ' + added + ' file từ ' + updateFileGroups[gi].folder : 'Các file trong thư mục đã có trong gói');
}
function stageAllFilteredFiles() {
  let added = 0;
  let total = 0;
  updateFileGroups.forEach(g => {
    (g.files || []).forEach(f => {
      total++;
      if (!cart.some(c => c.kind === 'FILE' && c.label.toLowerCase() === f.rel.toLowerCase())) {
        cart.push({ kind: 'FILE', badge: f.ext, label: f.rel, fullPath: f.full, sourceUpd: '' });
        added++;
      }
    });
  });
  renderCart();
  if (added > 0) showToast('Đã thêm ' + added + ' file đang lọc vào gói');
  else if (total > 0) showToast('Tất cả file đang lọc đã có trong gói');
  else showToast('Không có file nào để thêm');
}

function renderOmniUpdateTree() {
  if (omniScope === 'menu') {
    renderMenuCommandPane();
    return;
  }
  const t0 = performance.now();
  const q = (document.getElementById('updOmniSearch')?.value || '').trim();
  let html = '';
  let totalHits = 0;

  // 1. WEB FILES
  if (omniScope === 'all' || omniScope === 'files') {
    let filesHtml = '';
    let fileCount = 0;
    const secOpen = Boolean(sectionOpen.files);
    updateFileGroups.forEach((g, gi) => {
      const files = g.files || [];
      if (files.length === 0) return;
      fileCount += files.length;
      if (!secOpen) return;
      const isOpen = Boolean(g.open);
      filesHtml += '<div class="tree-node is-parent ' + (isOpen ? 'open' : '') + '" onclick="toggleUpdFileGroup(' + gi + ')">' +
        '<span class="chev">' + ICO_CHEV + '</span>' +
        '<span class="label" style="font-weight:500">' + escapeHtml(g.folder) + '</span>' +
        '<button class="quick-stage" title="Thêm nhanh cả thư mục" onclick="event.stopPropagation();stageWholeFileGroup(' + gi + ')">+</button>' +
      '</div>';
      if (isOpen) {
        filesHtml += '<div class="tree-children">';
        files.forEach((f, fi) => {
          filesHtml += '<div class="tree-node ' + (f.checked ? 'selected' : '') + '" onclick="toggleFileCheck(' + gi + ',' + fi + ')" ondblclick="event.stopPropagation();quickStageFile(' + gi + ',' + fi + ')">' +
            '<span class="badge ' + badgeClass(f.ext) + '">' + escapeHtml(f.ext) + '</span>' +
            '<span class="label" style="font-family:var(--font-mono);font-size:12px" title="' + escapeHtml(f.rel) + '">' + escapeHtml(f.name) + '</span>' +
            '<button class="quick-stage" title="Thêm nhanh vào gói" onclick="event.stopPropagation();quickStageFile(' + gi + ',' + fi + ')">+</button>' +
          '</div>';
        });
        filesHtml += '</div>';
      }
    });
    if (fileCount > 0) {
      totalHits += fileCount;
      html += '<div style="margin-bottom:10px;">' +
        '<div class="sec-head ' + (secOpen ? 'open' : '') + '" onclick="toggleSection(\\'files\\')">' +
          '<span class="chev">' + ICO_CHEV + '</span><span>WEB FILES</span>' +
          '<button class="quick-stage" title="Thêm toàn bộ file đang lọc vào gói" onclick="event.stopPropagation();stageAllFilteredFiles()">+</button>' +
        '</div>' + (secOpen ? filesHtml : '') + '</div>';
    }
  }

  // 2. SQL APP & SYS (khi user chủ ý gõ từ khóa tìm kiếm -> bỏ qua lọc ngày; ô tìm kiếm trống -> áp dụng combobox ngày)
  const daysRaw = document.getElementById('sqlDaysFilter')?.value || '1';
  const maxDays = (!q && daysRaw !== '*') ? parseInt(daysRaw, 10) : null;

  const renderSqlSection = (dbRole, secKey, title) => {
    let secHtml = '';
    let secCount = 0;
    const secOpen = Boolean(sectionOpen[secKey]);
    updateSqlGroups.forEach((g, gi) => {
      if (g.db !== dbRole) return;
      const items = (g.items || []).filter(it =>
        omniMatches(g.kind + ' ' + g.group + ' ' + it.name, q) &&
        (maxDays === null || (it.daysAgo ?? 1) <= maxDays)
      );
      if (items.length === 0) return;
      secCount += items.length;
      if (!secOpen) return;
      const isOpen = Boolean(g.open);
      const shown = items.slice(0, 150);
      secHtml += '<div class="tree-node is-parent ' + (isOpen ? 'open' : '') + '" onclick="toggleUpdSqlGroup(' + gi + ')">' +
        '<span class="chev">' + ICO_CHEV + '</span>' +
        '<span class="label" style="font-weight:500">' + escapeHtml(g.group) + '</span>' +
      '</div>';
      if (isOpen) {
        secHtml += '<div class="tree-children">';
        shown.forEach(it => {
          const ii = g.items.indexOf(it);
          secHtml += '<div class="tree-node ' + (it.checked ? 'selected' : '') + '" onclick="toggleSqlCheck(' + gi + ',' + ii + ')" ondblclick="event.stopPropagation();quickStageSql(' + gi + ',' + ii + ')">' +
            '<span class="badge ' + badgeClass(g.kind) + '">' + escapeHtml(g.kind) + '</span>' +
            '<span class="label" style="font-family:var(--font-mono);font-size:12px" title="' + escapeHtml(it.name) + '">' + escapeHtml(it.name) + '</span>' +
            '<button class="quick-stage" title="Thêm nhanh vào gói" onclick="event.stopPropagation();quickStageSql(' + gi + ',' + ii + ')">+</button>' +
          '</div>';
        });
        if (items.length > shown.length) {
          secHtml += '<div style="padding:4px 8px;font-size:11px;color:var(--text-dim)">... còn ' + (items.length - shown.length) + ' mục (gõ từ khóa để thu hẹp)</div>';
        }
        secHtml += '</div>';
      }
    });
    if (secCount > 0) {
      totalHits += secCount;
      html += '<div style="margin-bottom:10px;">' +
        '<div class="sec-head ' + (secOpen ? 'open' : '') + '" onclick="toggleSection(\\'' + secKey + '\\')">' +
          '<span class="chev">' + ICO_CHEV + '</span><span>' + title + '</span>' +
        '</div>' + (secOpen ? secHtml : '') + '</div>';
    }
  };

  if (omniScope === 'all' || omniScope === 'app') renderSqlSection('App', 'app', 'SQL · APP');
  if (omniScope === 'all' || omniScope === 'sys') renderSqlSection('Sys', 'sys', 'SQL · SYS');

  const needFiles = (omniScope === 'all' || omniScope === 'files');
  const needSql = (omniScope === 'all' || omniScope === 'app' || omniScope === 'sys');
  const anyLoading = (needFiles && filesLoading) || (needSql && sqlLoading);
  const nothingLoaded = (!needFiles || !filesLoaded) && (!needSql || !sqlLoaded);

  if (anyLoading && !html) {
    document.getElementById('updOmniTree').innerHTML = '<div class="empty-state"><span class="spinner" style="width:16px;height:16px;border-color:var(--border-strong);border-top-color:var(--accent)"></span><div>Đang tải ' + (filesLoading && sqlLoading ? 'Files &amp; SQL' : filesLoading ? 'Files' : 'SQL') + '...</div></div>';
    updatePushCount();
    return;
  }

  if (nothingLoaded && !html) {
    document.getElementById('updOmniTree').innerHTML =
      '<div class="empty-state">' +
        '<div>Nhập từ khóa tìm kiếm hoặc bấm tải khi cần.</div>' +
        '<div style="display:flex;gap:6px;margin-top:8px;">' +
          '<button class="btn btn-sm btn-primary" onclick="loadSourcesNow(true, true)">Tải Files &amp; SQL</button>' +
          '<button class="btn btn-sm" onclick="loadSourcesNow(true, false)">Chỉ Files</button>' +
          '<button class="btn btn-sm" onclick="loadSourcesNow(false, true)">Chỉ SQL</button>' +
        '</div>' +
      '</div>';
    updatePushCount();
    return;
  }

  document.getElementById('updOmniTree').innerHTML = html || '<div class="empty-state">Không tìm thấy file hoặc SQL object khớp.</div>';
  updatePushCount();
}

function toggleFileCheck(gi, fi) { updateFileGroups[gi].files[fi].checked = !updateFileGroups[gi].files[fi].checked; renderOmniUpdateTree(); }
function toggleSqlCheck(gi, ii) { updateSqlGroups[gi].items[ii].checked = !updateSqlGroups[gi].items[ii].checked; renderOmniUpdateTree(); }
function quickStageFile(gi, fi) {
  const f = updateFileGroups[gi]?.files[fi];
  if (!f) return;
  if (!cart.some(c => c.kind === 'FILE' && c.label.toLowerCase() === f.rel.toLowerCase())) {
    cart.push({ kind: 'FILE', badge: f.ext, label: f.rel, fullPath: f.full, sourceUpd: '' });
    renderCart();
    showToast('Đã thêm ' + f.name);
  } else showToast('Mục này đã có trong gói');
}
function quickStageSql(gi, ii) {
  const g = updateSqlGroups[gi];
  const it = g?.items[ii];
  if (!g || !it) return;
  const kind = g.db === 'Sys' ? 'SQL_SYS' : 'SQL_APP';
  if (!cart.some(c => c.kind === kind && c.label.toLowerCase() === it.name.toLowerCase())) {
    cart.push({ kind, badge: g.kind, label: it.name, sourceUpd: '' });
    renderCart();
    showToast('Đã thêm ' + it.name);
  } else showToast('Mục này đã có trong gói');
}
function updatePushCount() {
  let cnt = 0;
  updateFileGroups.forEach(g => cnt += (g.files || []).filter(f => f.checked).length);
  updateSqlGroups.forEach(g => cnt += (g.items || []).filter(i => i.checked).length);
  cnt += menuItems.filter(m => m.checked).length;
  document.getElementById('btnPushToCart').textContent = '+ Thêm ' + cnt + ' mục vào gói →';
}
function clearAllTreeChecks() {
  updateFileGroups.forEach(g => (g.files || []).forEach(f => f.checked = false));
  updateSqlGroups.forEach(g => (g.items || []).forEach(i => i.checked = false));
  menuItems.forEach(m => m.checked = false);
  renderOmniUpdateTree();
}

// === MENU / COMMAND (wcommand & command) ===
function rebuildMenuIndexAndTree() {
  menuById = new Map();
  const nodeMap = new Map();
  menuItems.forEach(it => {
    menuById.set(it.wmenuId, it);
    nodeMap.set(it.wmenuId, { item: it, children: [] });
  });
  const roots = [];
  menuItems.forEach(it => {
    const node = nodeMap.get(it.wmenuId);
    const parentNode = it.wmenuId0 && it.wmenuId0 !== it.wmenuId ? nodeMap.get(it.wmenuId0) : null;
    if (parentNode) parentNode.children.push(node);
    else roots.push(node);
  });
  menuTreeRoots = roots;
}

function getMenuTypeIconHtml(it, isParentFolder) {
  if (isParentFolder) {
    return '<span class="menu-type-ico mt-p" title="Menu cha">' + ICO_FOLDER + '</span>';
  }
  const t = String(it.type || '').toUpperCase();
  if (t === 'V') {
    return '<span class="menu-type-ico mt-v" title="Chứng từ (V)">' + ICO_MENU_V + '</span>';
  }
  if (t === 'D') {
    return '<span class="menu-type-ico mt-d" title="Danh mục (D)">' + ICO_MENU_D + '</span>';
  }
  return '<span class="menu-type-ico mt-r" title="Báo cáo / Chức năng khác">' + ICO_MENU_R + '</span>';
}

function buildMenuTooltip(it) {
  const typeLbl = it.type === 'V' ? 'V (Chứng từ)' : it.type === 'D' ? 'D (Danh mục)' : '(Báo cáo / Khác)';
  const parts = [
    (it.bar || it.wmenuId) + (it.bar2 ? ' — ' + it.bar2 : ''),
    'Wmenu: ' + it.wmenuId + (it.menuId ? '  |  Menu: ' + it.menuId : ''),
    'Type: ' + typeLbl + '  |  Sysid: ' + (it.sysid || '-') + '  |  Syscode: ' + (it.syscode || '-'),
    'Link: ' + (it.link || '-')
  ];
  if (it.parentPath) parts.push('Thuộc: ' + it.parentPath);
  return parts.join('\\n');
}

function buildMenuDataAttrs(it) {
  return ' data-wmenu-id="' + escapeHtml(it.wmenuId) + '"' +
    ' data-menu-id="' + escapeHtml(it.menuId) + '"' +
    ' data-link="' + escapeHtml(it.link) + '"' +
    ' data-sysid="' + escapeHtml(it.sysid) + '"' +
    ' data-syscode="' + escapeHtml(it.syscode) + '"' +
    ' data-type="' + escapeHtml(it.type) + '"';
}

function menuItemMatches(it, q) {
  if (!q) return true;
  const hay = [it.bar, it.bar2, it.wmenuId, it.menuId, it.sysid, it.syscode, it.link, it.parentPath].join(' ');
  return omniMatches(hay, q);
}

function getMenuMatchRank(it, q) {
  if (!q) return 0;
  const qLower = q.toLowerCase();
  const barLower = String(it.bar || '').toLowerCase();
  const bar2Lower = String(it.bar2 || '').toLowerCase();
  // 0: tên menu khớp chính xác hoặc bắt đầu bằng từ khóa
  if (barLower === qLower || bar2Lower === qLower || barLower.startsWith(qLower) || bar2Lower.startsWith(qLower)) return 0;
  // 1: tên menu chứa từ khóa
  if (omniMatches(it.bar, q) || omniMatches(it.bar2, q)) return 1;
  // 2: khớp mã / sysid / syscode / link của chính menu đó
  if (omniMatches([it.wmenuId, it.menuId, it.sysid, it.syscode, it.link].join(' '), q)) return 2;
  // 3: chỉ khớp theo tên menu cha (parentPath) -> đẩy xuống cuối cùng
  return 3;
}

function toggleMenuCheck(wmenuId) {
  const it = menuById.get(wmenuId);
  if (!it) return;
  it.checked = !it.checked;
  renderOmniUpdateTree();
}

function toggleMenuTreeNode(wmenuId) {
  menuTreeOpen[wmenuId] = !menuTreeOpen[wmenuId];
  renderOmniUpdateTree();
}

function showMoreFlatMenus() {
  menuFlatLimit += 250;
  renderOmniUpdateTree();
}

function stageMenuToCartCore(it) {
  if (!it || !it.wmenuId) return 0;
  const esc = s => String(s || '').replace(/'/g, "''");
  const scripts = [
    { kind: 'SQL_SYS', badge: 'DATA', label: "SELECT * FROM wcommand WHERE wmenu_id = '" + esc(it.wmenuId) + "'", sourceUpd: '' }
  ];
  if (it.menuId && it.hasCommand) {
    scripts.push({ kind: 'SQL_SYS', badge: 'DATA', label: "SELECT * FROM command WHERE menu_id = '" + esc(it.menuId) + "'", sourceUpd: '' });
  }
  let added = 0;
  scripts.forEach(sc => {
    if (!cart.some(c => c.kind === sc.kind && c.badge === sc.badge && c.label.toLowerCase() === sc.label.toLowerCase())) {
      cart.push(sc);
      added++;
    }
  });
  return added;
}

function quickStageMenu(wmenuId) {
  const it = menuById.get(wmenuId);
  if (!it) return;
  const added = stageMenuToCartCore(it);
  renderCart();
  if (added > 0) showToast('Đã thêm script cập nhật menu ' + (it.bar || it.wmenuId) + ' (' + added + ' lệnh)');
  else showToast('Script của menu ' + it.wmenuId + ' đã có trong gói');
}

function openMenuAllModal(wmenuId) {
  const it = menuById.get(wmenuId);
  if (!it) return;
  menuAllState = null;
  menuAllOnlyChecked = false;
  menuAllTab = 'main';
  document.getElementById('tabMenuAllMain')?.classList.add('active');
  document.getElementById('tabMenuAllDeclare')?.classList.remove('active');
  const dotDecl = document.getElementById('dotMenuAllDeclare');
  if (dotDecl) dotDecl.style.display = 'none';
  const searchEl = document.getElementById('menuAllSearch');
  const daysEl = document.getElementById('menuAllDays');
  if (searchEl) { searchEl.value = ''; searchEl.placeholder = 'Lọc nhanh file, proc, bảng (cách dấu ,)...'; }
  if (daysEl) { daysEl.value = '*'; daysEl.style.display = ''; }
  document.getElementById('btnMenuAllOnlyChecked')?.classList.remove('active');
  document.getElementById('menuAllTitle').textContent = 'Update All · ' + (it.bar || it.wmenuId) + ' (' + it.wmenuId + ')';
  document.getElementById('menuAllSummary').textContent = '';
  document.getElementById('btnApplyMenuAll').disabled = true;
  document.getElementById('menuAllBody').innerHTML =
    '<div class="empty-state"><span class="spinner" style="width:18px;height:18px;border-color:var(--border-strong);border-top-color:var(--accent)"></span><div>Đang phân tích Command, Web Files, SQL &amp; Khai báo...</div></div>';
  document.getElementById('modalMenuAll').classList.add('open');
  vscode.postMessage({ type: 'analyzeMenuAll', menuItem: it });
}

function setMenuAllTab(tab) {
  menuAllTab = tab === 'declare' ? 'declare' : 'main';
  const isDecl = menuAllTab === 'declare';
  document.getElementById('tabMenuAllMain')?.classList.toggle('active', !isDecl);
  document.getElementById('tabMenuAllDeclare')?.classList.toggle('active', isDecl);
  const daysEl = document.getElementById('menuAllDays');
  const searchEl = document.getElementById('menuAllSearch');
  if (daysEl) daysEl.style.display = isDecl ? 'none' : '';
  if (searchEl) {
    searchEl.placeholder = isDecl
      ? 'Lọc nhanh bảng khai báo (dmct, free, sysgen...)'
      : 'Lọc nhanh file, proc, bảng (cách dấu ,)...';
  }
  renderMenuAllModal();
}

function toggleMenuAllOnlyChecked() {
  menuAllOnlyChecked = !menuAllOnlyChecked;
  document.getElementById('btnMenuAllOnlyChecked')?.classList.toggle('active', menuAllOnlyChecked);
  renderMenuAllModal();
}

function getMenuAllFilter() {
  const q = (document.getElementById('menuAllSearch')?.value || '').trim();
  const daysRaw = document.getElementById('menuAllDays')?.value || '*';
  const maxDays = daysRaw === '*' ? null : parseInt(daysRaw, 10);
  return { q, maxDays, onlyChecked: menuAllOnlyChecked };
}

function menuAllItemVisible(group, item, filter) {
  if (filter.onlyChecked && !item.checked) return false;
  if (group !== 'commands' && group !== 'declares' && filter.maxDays !== null) {
    if ((item.daysAgo ?? 9999) > filter.maxDays) return false;
  }
  if (filter.q) {
    const text = group === 'files'
      ? [item.rel, item.ext, item.reason].join(' ')
      : group === 'declares'
        ? [item.table, item.where, item.db, item.label].join(' ')
        : [item.label, item.badge, item.db, item.reason].join(' ');
    if (!omniMatches(text, filter.q)) return false;
  }
  return true;
}

function findMenuFromActiveFile() {
  vscode.postMessage({ type: 'resolveMenusFromActiveEditor' });
}

function onCenterDragOver(e) {
  e.preventDefault();
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  document.getElementById('centerPanel')?.classList.add('drop-active');
}

function onCenterDragLeave(e) {
  const panel = document.getElementById('centerPanel');
  if (!panel) return;
  if (!e.relatedTarget || !panel.contains(e.relatedTarget)) {
    panel.classList.remove('drop-active');
  }
}

function onCenterDrop(e) {
  e.preventDefault();
  document.getElementById('centerPanel')?.classList.remove('drop-active');
  if (!e.dataTransfer) return;
  const rawUri = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain') || '';
  if (rawUri && rawUri.trim()) {
    vscode.postMessage({ type: 'resolveMenusFromFile', rawDrop: rawUri });
    return;
  }
  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
    const f = e.dataTransfer.files[0];
    const p = f.path || f.name || '';
    if (p) vscode.postMessage({ type: 'resolveMenusFromFile', rawDrop: p });
  }
}

function renderMaGroupToggleIcon(list, group, includeStd) {
  if (!list || list.length === 0) return '';
  const allOn = list.every(x => x.checked);
  return '<button class="ma-act ' + (allOn ? 'all-on' : '') + '" title="' + (allOn ? 'Bỏ chọn tất cả' : 'Chọn tất cả') + '" onclick="toggleMenuAllGroup(\\'' + group + '\\', ' + (includeStd ? 'true' : 'false') + ')">' +
    (allOn ? ICO_CHK_ON : ICO_CHK_OFF) +
  '</button>';
}

function toggleMenuAllItem(group, idx) {
  if (!menuAllState || !menuAllState[group] || !menuAllState[group][idx]) return;
  menuAllState[group][idx].checked = !menuAllState[group][idx].checked;
  renderMenuAllModal();
}

function toggleMenuAllGroup(group, includeStd) {
  if (!menuAllState || !menuAllState[group]) return;
  const filter = getMenuAllFilter();
  const list = menuAllState[group].filter(x =>
    (includeStd ? true : !x.isStandard) && menuAllItemVisible(group, x, filter)
  );
  const allChecked = list.length > 0 && list.every(x => x.checked);
  list.forEach(x => { x.checked = !allChecked; });
  renderMenuAllModal();
}

function toggleMenuAllDeclareDb(dbRole) {
  if (!menuAllState || !menuAllState.declares) return;
  const filter = getMenuAllFilter();
  const list = menuAllState.declares.filter(x => x.db === dbRole && menuAllItemVisible('declares', x, filter));
  const allChecked = list.length > 0 && list.every(x => x.checked);
  list.forEach(x => { x.checked = !allChecked; });
  renderMenuAllModal();
}

function renderMenuAllModal() {
  if (!menuAllState) return;
  const body = document.getElementById('menuAllBody');
  const filter = getMenuAllFilter();
  const hasFilter = Boolean(filter.q || filter.maxDays !== null || filter.onlyChecked);
  const cmds = menuAllState.commands || [];
  const files = menuAllState.files || [];
  const sqls = menuAllState.sql || [];
  const declares = menuAllState.declares || [];
  let html = '';

  if (menuAllTab === 'declare') {
    const renderDeclSection = (dbRole, title) => {
      const items = declares
        .map((d, i) => ({ d, i }))
        .filter(x => x.d.db === dbRole && menuAllItemVisible('declares', x.d, filter));
      if (items.length === 0) return '';
      const allOn = items.every(x => x.d.checked);
      const toggleBtn = '<button class="ma-act ' + (allOn ? 'all-on' : '') + '" title="' + (allOn ? 'Bỏ chọn tất cả' : 'Chọn tất cả') + '" onclick="toggleMenuAllDeclareDb(\\'' + dbRole + '\\')">' +
        (allOn ? ICO_CHK_ON : ICO_CHK_OFF) +
      '</button>';
      let sec = '<div class="ma-section"><div class="ma-sec-head"><span>' + title + '</span>' + toggleBtn + '</div>';
      items.forEach(({ d, i }) => {
        sec += '<div class="ma-row ' + (d.checked ? 'checked' : '') + '" title="' + escapeHtml(d.label) + '" onclick="toggleMenuAllItem(\\'declares\\',' + i + ')">' +
          '<input type="checkbox" ' + (d.checked ? 'checked' : '') + ' onclick="event.stopPropagation();toggleMenuAllItem(\\'declares\\',' + i + ')" />' +
          '<span class="badge b-data">DATA</span>' +
          '<span style="font-weight:600;color:var(--text-bright);flex-shrink:0;">' + escapeHtml(d.table) + '</span>' +
          '<span class="ma-lbl" style="color:var(--text-dim)">' + escapeHtml(d.where) + '</span>' +
          '<span class="ma-day">' + d.rowCount + ' rows</span>' +
        '</div>';
      });
      sec += '</div>';
      return sec;
    };
    html = renderDeclSection('App', 'Khai báo · App') + renderDeclSection('Sys', 'Khai báo · Sys');
    body.innerHTML = html || '<div class="empty-state">' + (declares.length === 0 ? 'Không tìm thấy bảng khai báo liên quan.' : 'Không có bảng khai báo nào khớp bộ lọc.') + '</div>';
  } else {
    // 1. COMMAND
    const visCmds = cmds.map((c, i) => ({ c, i })).filter(x => menuAllItemVisible('commands', x.c, filter));
    if (!hasFilter || visCmds.length > 0) {
      html += '<div class="ma-section"><div class="ma-sec-head"><span>Command (SQL · Sys)</span>' +
        renderMaGroupToggleIcon(visCmds.map(x => x.c), 'commands', true) +
      '</div>';
      visCmds.forEach(({ c, i }) => {
        html += '<div class="ma-row ' + (c.checked ? 'checked' : '') + '" onclick="toggleMenuAllItem(\\'commands\\',' + i + ')">' +
          '<input type="checkbox" ' + (c.checked ? 'checked' : '') + ' onclick="event.stopPropagation();toggleMenuAllItem(\\'commands\\',' + i + ')" />' +
          '<span class="badge b-data">DATA</span>' +
          '<span class="ma-lbl" title="' + escapeHtml(c.label) + '">' + escapeHtml(c.label) + '</span>' +
        '</div>';
      });
      html += '</div>';
    }

    // 2. WEB FILES
    const mainFiles = files.map((f, i) => ({ f, i })).filter(x => !x.f.isStandard && menuAllItemVisible('files', x.f, filter));
    const stdFiles = files.map((f, i) => ({ f, i })).filter(x => x.f.isStandard && menuAllItemVisible('files', x.f, filter));
    if (!hasFilter || mainFiles.length > 0 || stdFiles.length > 0) {
      html += '<div class="ma-section"><div class="ma-sec-head"><span>Web Files</span>' +
        renderMaGroupToggleIcon(mainFiles.map(x => x.f), 'files', false) +
      '</div>';
      if (mainFiles.length === 0 && stdFiles.length === 0) {
        html += '<div style="padding:4px 8px;font-size:11.5px;color:var(--text-dim)">Không tìm thấy file Web liên kết.</div>';
      } else {
        mainFiles.forEach(({ f, i }) => {
          const dayHtml = f.daysAgo <= 7 ? '<span class="ma-day">' + f.daysAgo + 'd</span>' : '';
          html += '<div class="ma-row ' + (f.checked ? 'checked' : '') + '" onclick="toggleMenuAllItem(\\'files\\',' + i + ')">' +
            '<input type="checkbox" ' + (f.checked ? 'checked' : '') + ' onclick="event.stopPropagation();toggleMenuAllItem(\\'files\\',' + i + ')" />' +
            '<span class="badge ' + badgeClass(f.ext) + '">' + escapeHtml(f.ext) + '</span>' +
            '<span class="ma-lbl" title="' + escapeHtml(f.rel) + '">' + escapeHtml(f.rel) + '</span>' +
            dayHtml +
            '<span class="ma-tag">' + escapeHtml(f.reason || '') + '</span>' +
          '</div>';
        });
        if (stdFiles.length > 0) {
          const showStd = menuAllShowStdFiles || Boolean(filter.q) || filter.onlyChecked;
          html += '<div class="ma-std-toggle" onclick="menuAllShowStdFiles=!menuAllShowStdFiles;renderMenuAllModal()">' +
            (showStd ? '▾' : '▸') + ' File dùng chung / chuẩn (' + stdFiles.length + ')' +
          '</div>';
          if (showStd) {
            stdFiles.forEach(({ f, i }) => {
              html += '<div class="ma-row is-std ' + (f.checked ? 'checked' : '') + '" onclick="toggleMenuAllItem(\\'files\\',' + i + ')">' +
                '<input type="checkbox" ' + (f.checked ? 'checked' : '') + ' onclick="event.stopPropagation();toggleMenuAllItem(\\'files\\',' + i + ')" />' +
                '<span class="badge ' + badgeClass(f.ext) + '">' + escapeHtml(f.ext) + '</span>' +
                '<span class="ma-lbl" title="' + escapeHtml(f.rel) + '">' + escapeHtml(f.rel) + '</span>' +
                '<span class="ma-tag">' + escapeHtml(f.reason || '') + '</span>' +
              '</div>';
            });
          }
        }
      }
      html += '</div>';
    }

    // 3. SQL OBJECTS
    const mainSql = sqls.map((s, i) => ({ s, i })).filter(x => !x.s.isStandard && menuAllItemVisible('sql', x.s, filter));
    const stdSql = sqls.map((s, i) => ({ s, i })).filter(x => x.s.isStandard && menuAllItemVisible('sql', x.s, filter));
    if (!hasFilter || mainSql.length > 0 || stdSql.length > 0) {
      html += '<div class="ma-section"><div class="ma-sec-head"><span>SQL Objects (Custom / Mới sửa)</span>' +
        renderMaGroupToggleIcon(mainSql.map(x => x.s), 'sql', false) +
      '</div>';
      if (mainSql.length === 0 && stdSql.length === 0) {
        html += '<div style="padding:4px 8px;font-size:11.5px;color:var(--text-dim)">Không tìm thấy SQL object liên quan.</div>';
      } else {
        if (mainSql.length === 0 && !hasFilter) {
          html += '<div style="padding:4px 8px;font-size:11.5px;color:var(--text-dim)">Không có object custom / mới sửa (xem mục chuẩn bên dưới nếu cần).</div>';
        }
        mainSql.forEach(({ s, i }) => {
          const dayHtml = s.daysAgo <= 7 ? '<span class="ma-day">' + s.daysAgo + 'd</span>' : '';
          html += '<div class="ma-row ' + (s.checked ? 'checked' : '') + '" onclick="toggleMenuAllItem(\\'sql\\',' + i + ')">' +
            '<input type="checkbox" ' + (s.checked ? 'checked' : '') + ' onclick="event.stopPropagation();toggleMenuAllItem(\\'sql\\',' + i + ')" />' +
            '<span class="badge ' + badgeClass(s.badge) + '">' + escapeHtml(s.badge) + '</span>' +
            '<span class="ma-lbl" title="' + escapeHtml(s.label) + '">' + escapeHtml(s.label) + '</span>' +
            dayHtml +
            '<span class="ma-tag">' + escapeHtml(s.db) + (s.reason ? ' · ' + escapeHtml(s.reason) : '') + '</span>' +
          '</div>';
        });
        if (stdSql.length > 0) {
          const showStd = menuAllShowStdSql || Boolean(filter.q) || filter.onlyChecked;
          html += '<div class="ma-std-toggle" onclick="menuAllShowStdSql=!menuAllShowStdSql;renderMenuAllModal()">' +
            (showStd ? '▾' : '▸') + ' Object chuẩn / hệ thống (' + stdSql.length + ')' +
          '</div>';
          if (showStd) {
            stdSql.forEach(({ s, i }) => {
              html += '<div class="ma-row is-std ' + (s.checked ? 'checked' : '') + '" onclick="toggleMenuAllItem(\\'sql\\',' + i + ')">' +
                '<input type="checkbox" ' + (s.checked ? 'checked' : '') + ' onclick="event.stopPropagation();toggleMenuAllItem(\\'sql\\',' + i + ')" />' +
                '<span class="badge ' + badgeClass(s.badge) + '">' + escapeHtml(s.badge) + '</span>' +
                '<span class="ma-lbl" title="' + escapeHtml(s.label) + '">' + escapeHtml(s.label) + '</span>' +
                '<span class="ma-tag">' + escapeHtml(s.db) + '</span>' +
              '</div>';
            });
          }
        }
      }
      html += '</div>';
    }

    body.innerHTML = html || '<div class="empty-state">Không có mục nào khớp bộ lọc.</div>';
  }

  const selCmd = cmds.filter(x => x.checked).length;
  const selFile = files.filter(x => x.checked).length;
  const selSql = sqls.filter(x => x.checked).length;
  const selDecl = declares.filter(x => x.checked).length;
  const totalSel = selCmd + selFile + selSql + selDecl;
  const dotDecl = document.getElementById('dotMenuAllDeclare');
  if (dotDecl) dotDecl.style.display = selDecl > 0 ? 'inline-block' : 'none';
  document.getElementById('menuAllSummary').textContent =
    selCmd + ' Command · ' + selFile + ' Files · ' + selSql + ' SQL' + (selDecl > 0 ? ' · ' + selDecl + ' Khai báo' : '');
  const btnSql = document.getElementById('btnExportDeclSql');
  btnSql.style.display = menuAllTab === 'declare' ? '' : 'none';
  btnSql.disabled = selDecl === 0;
  const btn = document.getElementById('btnApplyMenuAll');
  btn.disabled = totalSel === 0;
  btn.textContent = '+ Thêm ' + totalSel + ' mục vào gói';
}

function exportDeclareSql() {
  const items = (menuAllState?.declares || []).filter(x => x.checked).map(d => ({ db: d.db, label: d.label }));
  if (items.length) vscode.postMessage({ type: 'exportDeclareSql', items });
}

function applyMenuAllToCart() {
  if (!menuAllState) return;
  let added = 0;
  const pushUnique = (item) => {
    if (!cart.some(c => c.kind === item.kind && c.badge === item.badge && c.label.toLowerCase() === item.label.toLowerCase())) {
      cart.push({ ...item, sourceUpd: '' });
      added++;
    }
  };
  (menuAllState.commands || []).filter(x => x.checked).forEach(c => {
    pushUnique({ kind: c.kind, badge: c.badge, label: c.label });
  });
  (menuAllState.files || []).filter(x => x.checked).forEach(f => {
    pushUnique({ kind: 'FILE', badge: f.ext, label: f.rel, fullPath: f.full });
  });
  (menuAllState.sql || []).filter(x => x.checked).forEach(s => {
    pushUnique({ kind: s.kind, badge: s.badge, label: s.label });
  });
  (menuAllState.declares || []).filter(x => x.checked).forEach(d => {
    pushUnique({ kind: d.kind, badge: 'DATA', label: d.label });
  });
  renderCart();
  closeModal('modalMenuAll');
  showToast(added > 0 ? 'Đã thêm ' + added + ' mục từ Menu vào gói' : 'Các mục đã chọn đều đã có trong gói');
}

function renderMenuCommandPane() {
  const t0 = performance.now();
  const container = document.getElementById('updOmniTree');
  if (menusLoading && !menusLoaded) {
    container.innerHTML = '<div class="empty-state"><span class="spinner" style="width:16px;height:16px;border-color:var(--border-strong);border-top-color:var(--accent)"></span><div>Đang tải Menu (wcommand / command)...</div></div>';
    updatePushCount();
    return;
  }
  if (!menusLoaded) {
    container.innerHTML = '<div class="empty-state"><div>Chưa tải danh sách Menu.</div><div style="margin-top:8px;"><button class="btn btn-sm btn-primary" onclick="loadMenusNow(true)">Tải Menu</button></div></div>';
    updatePushCount();
    return;
  }

  const q = (document.getElementById('updOmniSearch')?.value || '').trim();
  let html = '';
  let totalHits = 0;

  if (menuViewMode === 'flat') {
    const matched = menuItems.filter(it => it.isChild && menuItemMatches(it, q));
    if (q) {
      matched.sort((a, b) => getMenuMatchRank(a, q) - getMenuMatchRank(b, q));
    }
    totalHits = matched.length;
    const shown = matched.slice(0, menuFlatLimit);
    shown.forEach(it => {
      const safeId = escapeHtml(it.wmenuId).replace(/'/g, '&#39;');
      const hintHtml = it.parentPath
        ? '<span class="menu-hint">· ' + escapeHtml(it.parentPath) + '</span>'
        : '';
      html += '<div class="tree-node ' + (it.checked ? 'selected' : '') + '"' +
        buildMenuDataAttrs(it) +
        ' title="' + escapeHtml(buildMenuTooltip(it)) + '"' +
        ' onclick="toggleMenuCheck(\\'' + safeId + '\\')"' +
        ' ondblclick="event.stopPropagation();quickStageMenu(\\'' + safeId + '\\')">' +
        getMenuTypeIconHtml(it, false) +
        '<div class="menu-row-main">' +
          '<span class="menu-bar' + (hintHtml ? '' : ' full') + '">' + escapeHtml(it.bar || it.wmenuId) + '</span>' +
          hintHtml +
        '</div>' +
        '<span class="menu-id-tag">' + escapeHtml(it.wmenuId) + '</span>' +
        '<div class="row-actions">' +
          '<button class="quick-stage btn-all" title="Update All: tự dò Command + Web Files + SQL Objects" onclick="event.stopPropagation();openMenuAllModal(\\'' + safeId + '\\')">' + ICO_BOLT + '</button>' +
          '<button class="quick-stage" title="Thêm script update command vào gói" onclick="event.stopPropagation();quickStageMenu(\\'' + safeId + '\\')">+</button>' +
        '</div>' +
      '</div>';
    });
    if (matched.length > shown.length) {
      html += '<div style="padding:8px;text-align:center;">' +
        '<button class="btn btn-sm" onclick="showMoreFlatMenus()">Hiện thêm (' + (matched.length - shown.length) + ' menu còn lại)</button>' +
      '</div>';
    }
  } else {
    // TREE MODE: cây đầy đủ gồm cả menu cha và menu con
    const filterTree = (nodes) => {
      const res = [];
      for (const n of nodes) {
        const selfMatch = menuItemMatches(n.item, q);
        const childMatches = filterTree(n.children);
        if (!q || selfMatch || childMatches.length > 0) {
          res.push({ item: n.item, children: q ? (selfMatch && childMatches.length === 0 ? n.children : childMatches) : n.children, forceOpen: Boolean(q && childMatches.length > 0) });
        }
      }
      return res;
    };
    const filteredRoots = filterTree(menuTreeRoots);

    const renderNodes = (nodes) => {
      let out = '';
      for (const n of nodes) {
        const it = n.item;
        totalHits++;
        const hasKids = n.children.length > 0;
        const isOpen = n.forceOpen || Boolean(menuTreeOpen[it.wmenuId]);
        const safeId = escapeHtml(it.wmenuId).replace(/'/g, '&#39;');
        const isParentIcon = !it.isChild && !it.isSeparator;
        const chevHtml = hasKids
          ? '<span class="chev" onclick="event.stopPropagation();toggleMenuTreeNode(\\'' + safeId + '\\')">' + ICO_CHEV + '</span>'
          : '<span class="chev"></span>';
        const rowCls = 'tree-node' +
          (hasKids ? ' is-parent' : '') +
          (isOpen ? ' open' : '') +
          (it.isSeparator ? ' is-sep' : '') +
          (it.checked ? ' selected' : '');
        const displayBar = it.isSeparator ? '──' : (it.bar || it.wmenuId);
        out += '<div class="' + rowCls + '"' +
          buildMenuDataAttrs(it) +
          ' title="' + escapeHtml(buildMenuTooltip(it)) + '"' +
          ' onclick="toggleMenuCheck(\\'' + safeId + '\\')"' +
          ' ondblclick="event.stopPropagation();quickStageMenu(\\'' + safeId + '\\')">' +
          chevHtml +
          (it.isSeparator ? '' : getMenuTypeIconHtml(it, isParentIcon)) +
          '<div class="menu-row-main"><span class="menu-bar full">' + escapeHtml(displayBar) + '</span></div>' +
          '<span class="menu-id-tag">' + escapeHtml(it.wmenuId) + '</span>' +
          '<div class="row-actions">' +
            (it.isChild ? '<button class="quick-stage btn-all" title="Update All: tự dò Command + Web Files + SQL Objects" onclick="event.stopPropagation();openMenuAllModal(\\'' + safeId + '\\')">' + ICO_BOLT + '</button>' : '') +
            '<button class="quick-stage" title="Thêm script update command vào gói" onclick="event.stopPropagation();quickStageMenu(\\'' + safeId + '\\')">+</button>' +
          '</div>' +
        '</div>';
        if (hasKids && isOpen) {
          out += '<div class="tree-children">' + renderNodes(n.children) + '</div>';
        }
      }
      return out;
    };
    html = renderNodes(filteredRoots);
  }

  container.innerHTML = html || '<div class="empty-state">Không tìm thấy menu nào khớp.</div>';
  updatePushCount();
}

function pushCheckedToCart() {
  let added = 0;
  let checkedTotal = 0;
  updateFileGroups.forEach(g => (g.files || []).filter(f => f.checked).forEach(f => {
    checkedTotal++;
    if (!cart.some(c => c.kind === 'FILE' && c.label.toLowerCase() === f.rel.toLowerCase())) {
      cart.push({ kind: 'FILE', badge: f.ext, label: f.rel, fullPath: f.full, sourceUpd: '' });
      added++;
    }
  }));
  updateSqlGroups.forEach(g => (g.items || []).filter(i => i.checked).forEach(i => {
    checkedTotal++;
    const kind = g.db === 'Sys' ? 'SQL_SYS' : 'SQL_APP';
    if (!cart.some(c => c.kind === kind && c.label.toLowerCase() === i.name.toLowerCase())) {
      cart.push({ kind, badge: g.kind, label: i.name, sourceUpd: '' });
      added++;
    }
  }));
  menuItems.filter(m => m.checked).forEach(m => {
    checkedTotal++;
    added += stageMenuToCartCore(m);
  });
  updateFileGroups.forEach(g => (g.files || []).forEach(f => f.checked = false));
  updateSqlGroups.forEach(g => (g.items || []).forEach(i => i.checked = false));
  menuItems.forEach(m => m.checked = false);
  renderOmniUpdateTree();
  renderCart();
  if (added > 0) showToast('Đã thêm ' + added + ' mục vào gói');
  else if (checkedTotal > 0) showToast('Các mục đã chọn đều đã có trong gói');
  else showToast('Chưa chọn mục nào');
}

// === CART ===
function renderCart() {
  const files = cart.filter(c => c.kind === 'FILE');
  const sqlApp = cart.filter(c => c.kind === 'SQL_APP');
  const sqlSys = cart.filter(c => c.kind === 'SQL_SYS');

  if (cart.length === 0) {
    document.getElementById('cartList').innerHTML = '<div class="empty-state">Danh sách đang trống.<br/>Chọn file / SQL ở cột giữa hoặc chọn .upd ở cột trái.</div>';
    return;
  }

  const renderGroup = (title, items) => {
    if (!items.length) return '';
    const distinctSources = new Set(items.map(it => it.sourceUpd || ''));
    const showDividers = selectedUpdFiles.length > 1 || distinctSources.size > 1;
    let lastSrc = null;
    const rowsHtml = items.map(it => {
      const idx = cart.indexOf(it);
      const src = it.sourceUpd || '';
      let sepHtml = '';
      if (showDividers && src !== lastSrc) {
        sepHtml = '<div class="cart-source-sep"><span>' + escapeHtml(src || 'Thêm tay') + '</span></div>';
        lastSrc = src;
      }
      const dbl = it.badge === 'DATA' ? 'ondblclick="editDataQueryCartItem(' + idx + ')" style="cursor:pointer"' : '';
      return sepHtml + '<div class="cart-row" draggable="true" ' + dbl + ' ondragstart="dragIdx=' + idx + ';this.classList.add(\\'dragging\\')" ondragend="this.classList.remove(\\'dragging\\')" ondragover="event.preventDefault()" ondrop="dropCart(' + idx + ')">' +
        '<span class="drag-handle" title="Kéo để sắp xếp">⋮⋮</span>' +
        '<span class="badge ' + badgeClass(it.badge) + '">' + escapeHtml(it.badge) + '</span>' +
        '<span class="path" title="' + escapeHtml(it.label) + '">' + escapeHtml(it.label) + '</span>' +
        '<button class="rm" title="Xóa" onclick="removeCartItem(' + idx + ')">✕</button>' +
      '</div>';
    }).join('');
    return '<div><div class="cart-group-title">' + title + ' (' + items.length + ')</div>' + rowsHtml + '</div>';
  };

  document.getElementById('cartList').innerHTML =
    renderGroup('WEB FILES', files) +
    renderGroup('SQL · APP', sqlApp) +
    renderGroup('SQL · SYS', sqlSys);
}
function dropCart(targetIdx) {
  if (dragIdx === null || dragIdx === targetIdx) return;
  const [moved] = cart.splice(dragIdx, 1);
  cart.splice(targetIdx, 0, moved);
  dragIdx = null;
  renderCart();
}
function removeCartItem(idx) { cart.splice(idx, 1); renderCart(); }
function clearCart() {
  cart = [];
  selectedUpdFiles = [];
  customSql = { App: '', Sys: '' };
  manualCustomSql = { App: '', Sys: '' };
  document.getElementById('dotAppSql').style.display = 'none';
  document.getElementById('dotSysSql').style.display = 'none';
  document.getElementById('activeUpdBadge').textContent = '';
  renderCart();
  renderHistoryList();
  showToast('Đã xóa sạch danh sách');
}
function copyHandoverList() {
  const text = cart.map(c => c.label).join('\\n');
  vscode.postMessage({ type: 'copyText', text });
  showToast('Đã copy ' + cart.length + ' mục gửi bàn giao');
}

function getTodayYmd() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
}
// nút Zip / Xóa chỉ hiện khi thư mục update của yêu cầu đang nhập đã tồn tại
let outputCheckTimer = null;
function checkOutputFolder() {
  clearTimeout(outputCheckTimer);
  outputCheckTimer = setTimeout(() => vscode.postMessage({
    type: 'checkOutputFolder',
    saveToDir: document.getElementById('inpSaveToDir').value.trim(),
    memo: document.getElementById('updMemo').value.trim()
  }), 300);
}
function updateOutputPreview() {
  document.getElementById('updOutputActions').hidden = true;
  checkOutputFolder();
  const memo = (document.getElementById('updMemo')?.value || '').trim();
  const code = (projectInfo && projectInfo.maDaUpdate) || document.getElementById('activeProjectCode').textContent || 'UPDATE';
  const dept = (projectInfo && projectInfo.currDept) || 'FSD';
  const usr = settingUser || (projectInfo && projectInfo.currUser) || '';
  const userTag = [dept, usr].filter(Boolean).join('.');
  const ymd = getTodayYmd();
  const folder = [code, userTag, ymd, memo].filter(Boolean).join('_');
  document.getElementById('updFolderPreview').textContent = '…\\\\' + folder;

  // Đang mở đúng 1 file .upd mà sửa yêu cầu thì tên file đổi theo, giữ nguyên thư mục, user và ngày
  if (selectedUpdFiles.length === 1) document.getElementById('inpUpdFile').value = renamedUpdPath(selectedUpdFiles[0].fullPath, memo);

  // Khi chưa chọn .upd cố định thì tự gợi ý path lưu .upd theo chuẩn UpdateFiles/{MA_DA}/01.00.00_{User}_{yyyyMMdd}_{Memo}.upd
  if (selectedUpdFiles.length === 0 && projectInfo && projectInfo.updateFilesDir) {
    const updParts = ['01.00.00'];
    if (usr) updParts.push(usr);
    updParts.push(ymd);
    if (memo) updParts.push(memo);
    const baseDir = projectInfo.updateFilesDir.replace(/\\\\+$/, '');
    document.getElementById('inpUpdFile').value = baseDir + '\\\\' + updParts.join('_') + '.upd';
  }
}
function openCurrentOutputFolder() {
  const saveTo = (document.getElementById('inpSaveToDir')?.value || '').trim();
  vscode.postMessage({ type: 'openFolder', path: lastOutputFolder || saveTo });
}

function zipOutputFolderNow() {
  document.getElementById('btnZipUpdate').disabled = true;
  showToast('Đang nén...');
  vscode.postMessage({
    type: 'zipOutputFolder',
    saveToDir: document.getElementById('inpSaveToDir').value.trim(),
    memo: document.getElementById('updMemo').value.trim()
  });
}

function deleteOutputFolderNow() {
  const saveToDir = (document.getElementById('inpSaveToDir')?.value || '').trim();
  const memo = (document.getElementById('updMemo')?.value || '').trim();
  vscode.postMessage({ type: 'deleteOutputFolder', saveToDir, memo });
}

function renamedUpdPath(fullPath, memo) {
  const pkg = loadedUpdCache.get(fullPath);
  const clean = Array.from(memo).map(c => '<>:"/|?*'.includes(c) || c.charCodeAt(0) === 92 ? '_' : c).join('');
  if (!clean || (pkg && clean === pkg.yc)) return fullPath;
  const cut = Math.max(fullPath.lastIndexOf('/'), fullPath.lastIndexOf(String.fromCharCode(92))) + 1;
  const base = fullPath.slice(cut, -4);
  const dated = base.match(/^(.*?_[0-9]{8})(_.*)?$/);
  return fullPath.slice(0, cut) + (dated ? dated[1] + '_' + clean : clean) + '.upd';
}
function saveUpdNow() {
  const opened = selectedUpdFiles.length === 1 ? selectedUpdFiles[0].fullPath : '';
  const target = document.getElementById('inpUpdFile').value.trim();
  // chỉ đổi tên khi đường dẫn mới sinh từ ô yêu cầu; sửa tay đường dẫn thì lưu thành file khác
  const renamed = opened && target !== opened && target === renamedUpdPath(opened, document.getElementById('updMemo').value.trim());
  vscode.postMessage({
    type: 'saveUpd',
    renameFrom: renamed ? opened : '',
    memo: document.getElementById('updMemo').value.trim(),
    updFilePath: document.getElementById('inpUpdFile').value.trim(),
    programDir: document.getElementById('inpProgramDir').value.trim(),
    saveToDir: document.getElementById('inpSaveToDir').value.trim(),
    items: cart,
    appSql: customSql.App,
    sysSql: customSql.Sys
  });
}
function createUpdateNow() {
  const saveToDir = document.getElementById('inpSaveToDir').value.trim();
  if (!saveToDir) { showToast('Vui lòng nhập Save To Dir trong Đường dẫn ▾'); return; }
  if (cart.length === 0 && !customSql.App.trim() && !customSql.Sys.trim()) {
    showToast('Chưa có file hoặc SQL nào để tạo Update');
    return;
  }
  const btn = document.getElementById('btnCreateUpdate');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span><span>Đang tạo...</span>';
  vscode.postMessage({
    type: 'createUpdate',
    memo: document.getElementById('updMemo').value.trim(),
    programDir: document.getElementById('inpProgramDir').value.trim(),
    saveToDir,
    updFilePath: document.getElementById('inpUpdFile').value.trim(),
    saveUpdWithCreate: false,
    items: cart,
    appSql: customSql.App,
    sysSql: customSql.Sys
  });
}

// === MODALS ===
let bulkPasteTimer = null;
function resetBulkPasteBtn() {
  if (bulkPasteTimer) { clearTimeout(bulkPasteTimer); bulkPasteTimer = null; }
  const bpBtn = document.getElementById('btnApplyBulkPaste');
  if (bpBtn) { bpBtn.disabled = false; bpBtn.textContent = 'Thêm vào gói'; }
}
function openBulkPasteModal() {
  resetBulkPasteBtn();
  document.getElementById('modalBulkPaste').classList.add('open');
  document.getElementById('bulkPasteInput').focus();
}
function applyBulkPaste() {
  const bpInput = document.getElementById('bulkPasteInput');
  const rawText = bpInput ? bpInput.value : '';
  if (!rawText.trim()) { if (bpInput) bpInput.value = ''; closeModal('modalBulkPaste'); return; }
  const bpBtn = document.getElementById('btnApplyBulkPaste');
  if (bpBtn) { bpBtn.disabled = true; bpBtn.innerHTML = '<span class="spinner"></span><span>Đang tìm...</span>'; }
  if (bulkPasteTimer) clearTimeout(bulkPasteTimer);
  bulkPasteTimer = setTimeout(() => {
    resetBulkPasteBtn();
    showToast('Quá thời gian tìm kiếm danh sách dán, vui lòng thử lại.');
  }, 20000);
  vscode.postMessage({ type: 'resolveBulkPaste', rawText });
}
function openCustomSqlModal(role) {
  activeCustomSqlRole = role;
  document.getElementById('customSqlTitle').textContent = role === 'App' ? 'App SQL (00.OtherSQL_app.sql)' : 'Sys SQL (00.OtherSQL_sys.sql)';
  document.getElementById('customSqlEditor').value = customSql[role] || '';
  document.getElementById('modalCustomSql').classList.add('open');
  document.getElementById('customSqlEditor').focus();
}
function saveCustomSql() {
  customSql[activeCustomSqlRole] = document.getElementById('customSqlEditor').value;
  manualCustomSql[activeCustomSqlRole] = customSql[activeCustomSqlRole];
  document.getElementById('dotAppSql').style.display = customSql.App.trim() ? 'inline-block' : 'none';
  document.getElementById('dotSysSql').style.display = customSql.Sys.trim() ? 'inline-block' : 'none';
  closeModal('modalCustomSql');
  showToast('Đã lưu ' + activeCustomSqlRole + ' SQL');
}

// === TABLE TOOLS ===
function switchTableToolTab(tab) {
  const isData = tab === 'data';
  document.getElementById('tabToolData').classList.toggle('active', isData);
  document.getElementById('tabToolColumn').classList.toggle('active', !isData);
  document.getElementById('toolPaneData').style.display = isData ? 'flex' : 'none';
  document.getElementById('toolFootData').style.display = isData ? 'flex' : 'none';
  document.getElementById('toolPaneColumn').style.display = isData ? 'none' : 'flex';
  document.getElementById('toolFootColumn').style.display = isData ? 'none' : 'flex';
  if (!isData) { renderDdlColList(); renderDdlPreview(); }
}
function setDataQueryRole(role) {
  dataQueryRole = role;
  document.getElementById('dqRoleApp').classList.toggle('active', role === 'App');
  document.getElementById('dqRoleSys').classList.toggle('active', role === 'Sys');
  document.getElementById('btnAddDdlToSql').textContent = '+ Vào ' + role + ' SQL';
}
function openDataQueryModal(role, initialTab) {
  editingCartIdx = null;
  setDataQueryRole(role || 'App');
  switchTableToolTab(initialTab || 'data');
  document.getElementById('dqPreviewWrap').style.display = 'none';
  document.getElementById('modalDataQuery').classList.add('open');
  if ((initialTab || 'data') === 'data') document.getElementById('dqFrom').focus();
  else document.getElementById('ddlTable').focus();
}
function editDataQueryCartItem(idx) {
  const it = cart[idx];
  if (!it) return;
  editingCartIdx = idx;
  setDataQueryRole(it.kind === 'SQL_SYS' ? 'Sys' : 'App');
  switchTableToolTab('data');
  const m = it.label.match(/^SELECT\\s+(.+?)\\s+FROM\\s+(\\S+)(?:\\s+WHERE\\s+([\\s\\S]+))?$/i);
  if (m) {
    document.getElementById('dqSelect').value = m[1].trim();
    document.getElementById('dqFrom').value = m[2].trim();
    document.getElementById('dqWhere').value = (m[3] || '').trim();
  }
  document.getElementById('dqPreviewWrap').style.display = 'none';
  document.getElementById('modalDataQuery').classList.add('open');
}
function buildDataQuerySql() {
  const sel = (document.getElementById('dqSelect').value || '*').trim() || '*';
  const tbl = (document.getElementById('dqFrom').value || '').trim();
  const whr = (document.getElementById('dqWhere').value || '').trim().replace(/\\s+/g, ' ');
  if (!tbl) return '';
  return 'SELECT ' + sel + ' FROM ' + tbl + (whr ? ' WHERE ' + whr : '');
}
function runDataQueryPreview() {
  const tbl = (document.getElementById('dqFrom').value || '').trim();
  if (!tbl) { showToast('Vui lòng nhập tên bảng (FROM)'); return; }
  vscode.postMessage({
    type: 'runDataQuery',
    role: dataQueryRole,
    select: document.getElementById('dqSelect').value,
    from: tbl,
    where: document.getElementById('dqWhere').value
  });
}
function applyDataQueryToCart() {
  const sql = buildDataQuerySql();
  if (!sql) { showToast('Vui lòng nhập tên bảng (FROM)'); return; }
  const kind = dataQueryRole === 'Sys' ? 'SQL_SYS' : 'SQL_APP';
  if (editingCartIdx !== null && cart[editingCartIdx]) {
    cart[editingCartIdx] = { kind, badge: 'DATA', label: sql, sourceUpd: '' };
  } else if (!cart.some(c => c.kind === kind && c.badge === 'DATA' && c.label.toLowerCase() === sql.toLowerCase())) {
    cart.push({ kind, badge: 'DATA', label: sql, sourceUpd: '' });
  }
  editingCartIdx = null;
  renderCart();
  closeModal('modalDataQuery');
  showToast('Đã gắn Data Script vào SQL · ' + dataQueryRole.toUpperCase());
}

// === COLUMN DDL ===
function setDdlMode(mode, el) {
  ddlMode = mode;
  el.parentElement.querySelectorAll('.chip[data-ddl]').forEach(c => c.classList.toggle('active', c === el));
  renderDdlPreview();
}
function setDdlStyle(style) {
  ddlStyle = style;
  document.getElementById('ddlStyleExec').classList.toggle('active', style === 'exec');
  document.getElementById('ddlStyleRaw').classList.toggle('active', style === 'raw');
  renderDdlPreview();
}
function loadDdlTableColumns() {
  const tbl = (document.getElementById('ddlTable')?.value || '').trim();
  if (!tbl) { showToast('Vui lòng nhập tên bảng'); return; }
  vscode.postMessage({ type: 'loadTableColumns', role: dataQueryRole, tableName: tbl });
}
function toggleDdlCol(idx) {
  ddlTableColumns[idx].checked = !ddlTableColumns[idx].checked;
  renderDdlColList();
  renderDdlPreview();
}
function clearDdlColChecks() {
  ddlTableColumns.forEach(c => c.checked = false);
  renderDdlColList();
  renderDdlPreview();
}
function renderDdlColList() {
  const q = (document.getElementById('ddlColSearch')?.value || '').trim().toLowerCase();
  const list = ddlTableColumns.map((c, idx) => ({ ...c, idx })).filter(c => !q || c.name.toLowerCase().includes(q) || c.type.toLowerCase().includes(q));
  const box = document.getElementById('ddlColList');
  if (ddlTableColumns.length === 0) {
    box.innerHTML = '<div class="empty-state">Nhập tên bảng và bấm Tải cột</div>';
  } else {
    box.innerHTML = list.map(c =>
      '<div class="ddl-col-row ' + (c.checked ? 'checked' : '') + '" onclick="toggleDdlCol(' + c.idx + ')">' +
        (c.pk ? ICO_KEY : '') +
        '<span class="cname">' + escapeHtml(c.name) + '</span>' +
        '<span class="ctype">[' + escapeHtml(c.type) + ']</span>' +
      '</div>'
    ).join('');
  }
  const cnt = ddlTableColumns.filter(c => c.checked).length;
  document.getElementById('ddlSelectedCount').textContent = 'Đã chọn ' + cnt + ' cột';
}
function normalizeFsdTableName(rawTbl) { return rawTbl.replace(/\\$0+$/i, '$'); }
function buildOneColDdl(tbl, col, typ) {
  const isPart = tbl.endsWith('$');
  if (ddlStyle === 'exec') {
    if (ddlMode === 'add') return "EXEC fsd_addFields '" + tbl + "', '" + col + "', '" + typ + "'\\nGO";
    if (ddlMode === 'alter') return "EXEC fsd_alterFields '" + tbl + "', '" + col + "', '" + typ + "'\\nGO";
    return "EXEC fsd_dropFields '" + tbl + "', '" + col + "'\\nGO";
  }
  if (isPart) {
    if (ddlMode === 'add') {
      return "DECLARE @ngay_ct1 SMALLDATETIME, @ngay_ct2 SMALLDATETIME\\nSELECT @ngay_ct1 = ngay_gh1, @ngay_ct2 = ngay_gh2 FROM dmstt\\nIF NOT EXISTS(SELECT 1 FROM syscolumns WHERE id IN (SELECT id FROM sysobjects WHERE name = '" + tbl + "000000') AND name = '" + col + "')\\nBEGIN\\n    ALTER TABLE " + tbl + "000000 ADD " + col + " " + typ + "\\n    DECLARE @strsql NVARCHAR(4000)\\n    SET @strsql = 'ALTER TABLE " + tbl + "%Partition ADD " + col + " " + typ + "'\\n    EXEC FastBusiness$Partition$Execute @strsql, '', 'ngay_ct', @ngay_ct1, @ngay_ct2, 1, 1\\nEND\\nGO";
    }
    if (ddlMode === 'alter') {
      return "DECLARE @ngay_ct1 SMALLDATETIME, @ngay_ct2 SMALLDATETIME\\nSELECT @ngay_ct1 = ngay_gh1, @ngay_ct2 = ngay_gh2 FROM dmstt\\nIF EXISTS(SELECT 1 FROM syscolumns WHERE id IN (SELECT id FROM sysobjects WHERE name = '" + tbl + "000000') AND name = '" + col + "')\\nBEGIN\\n    ALTER TABLE " + tbl + "000000 ALTER COLUMN " + col + " " + typ + "\\n    DECLARE @strsql NVARCHAR(4000)\\n    SET @strsql = 'ALTER TABLE " + tbl + "%Partition ALTER COLUMN " + col + " " + typ + "'\\n    EXEC FastBusiness$Partition$Execute @strsql, '', 'ngay_ct', @ngay_ct1, @ngay_ct2, 1, 1\\nEND\\nGO";
    }
    return "DECLARE @ngay_ct1 SMALLDATETIME, @ngay_ct2 SMALLDATETIME\\nSELECT @ngay_ct1 = ngay_gh1, @ngay_ct2 = ngay_gh2 FROM dmstt\\nIF EXISTS(SELECT 1 FROM syscolumns WHERE id IN (SELECT id FROM sysobjects WHERE name = '" + tbl + "000000') AND name = '" + col + "')\\nBEGIN\\n    ALTER TABLE " + tbl + "000000 DROP COLUMN " + col + "\\n    DECLARE @strsql NVARCHAR(4000)\\n    SET @strsql = 'ALTER TABLE " + tbl + "%Partition DROP COLUMN " + col + "'\\n    EXEC FastBusiness$Partition$Execute @strsql, '', 'ngay_ct', @ngay_ct1, @ngay_ct2, 1, 1\\nEND\\nGO";
  }
  if (ddlMode === 'add') return "IF NOT EXISTS(SELECT 1 FROM syscolumns WHERE id IN (SELECT id FROM sysobjects WHERE name = '" + tbl + "') AND name = '" + col + "')\\nBEGIN\\n    ALTER TABLE " + tbl + " ADD " + col + " " + typ + "\\nEND\\nGO";
  if (ddlMode === 'alter') return "IF EXISTS(SELECT 1 FROM syscolumns WHERE id IN (SELECT id FROM sysobjects WHERE name = '" + tbl + "') AND name = '" + col + "')\\nBEGIN\\n    ALTER TABLE " + tbl + " ALTER COLUMN " + col + " " + typ + "\\nEND\\nGO";
  return "IF EXISTS(SELECT 1 FROM syscolumns WHERE id IN (SELECT id FROM sysobjects WHERE name = '" + tbl + "') AND name = '" + col + "')\\nBEGIN\\n    ALTER TABLE " + tbl + " DROP COLUMN " + col + "\\nEND\\nGO";
}
function buildDdlScript() {
  const rawTbl = (document.getElementById('ddlTable')?.value || '').trim();
  const checked = ddlTableColumns.filter(c => c.checked);
  if (!rawTbl) return '-- Nhập tên bảng...';
  if (checked.length === 0) return '-- Chọn 1 hoặc nhiều cột bên trái để sinh script...';
  const tbl = normalizeFsdTableName(rawTbl);
  return checked.map(c => buildOneColDdl(tbl, c.name, c.type)).join('\\n\\n');
}
function renderDdlPreview() {
  const el = document.getElementById('ddlPreview');
  if (el) el.textContent = buildDdlScript();
}
function appendDdlToCustomSql() {
  const checked = ddlTableColumns.filter(c => c.checked);
  if (checked.length === 0) { showToast('Vui lòng chọn ít nhất 1 cột'); return; }
  const script = buildDdlScript();
  const cur = (customSql[dataQueryRole] || '').trim();
  customSql[dataQueryRole] = cur ? cur + '\\n\\n' + script : script;
  manualCustomSql[dataQueryRole] = customSql[dataQueryRole];
  document.getElementById('dotAppSql').style.display = customSql.App.trim() ? 'inline-block' : 'none';
  document.getElementById('dotSysSql').style.display = customSql.Sys.trim() ? 'inline-block' : 'none';
  clearDdlColChecks();
  closeModal('modalDataQuery');
  showToast('Đã thêm script ' + ddlMode.toUpperCase() + ' (' + checked.length + ' cột) vào ' + dataQueryRole + ' SQL');
}

// === UTILS ===
function openMoreMenu(e) {
  e.stopPropagation();
  const r = e.currentTarget.getBoundingClientRect();
  const m = document.getElementById('moreMenu');
  m.style.left = Math.min(r.right - 200, window.innerWidth - 210) + 'px';
  m.style.top = (r.bottom + 4) + 'px';
  m.classList.add('open');
}
function hideCtxMenus() { document.querySelectorAll('.ctx-menu').forEach(m => m.classList.remove('open')); }
function closeModal(id) {
  if (id === 'modalBulkPaste') resetBulkPasteBtn();
  document.getElementById(id).classList.remove('open');
}
let toastTimer;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
document.addEventListener('click', () => { hideCtxMenus(); closeSourcePathDropdown(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.backdrop.open').forEach(b => b.classList.remove('open'));
    hideCtxMenus();
  }
});
</script>
</body>
</html>`;
}

module.exports = { getUpdateWebviewHtml };
