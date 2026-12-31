const fs = require("fs");
const os = require("os");
const path = require("path");
const tls = require("tls");
const { execFile } = require("child_process");
const nodemailer = require("nodemailer");
const MailComposer = require("nodemailer/lib/mail-composer");
const { simpleParser } = require("mailparser");
const { readSettings, saveSetting } = require("../Utils/userSettings");

const SECRET_KEY = "fbo-autocomplete.mailPassword";
const DEFAULT_DOWNLOAD_DIR = path.join(os.homedir(), "Downloads");

const DEFAULT_WATCH_RULES = [
    {
        id: "xin-source",
        name: "Xin source",
        enabled: true,
        keyword: "XIN SOURCE FBO",
        from: "",
        hasAttachment: false
    }
];

const DEFAULT_CONFIG = {
    host: "mail.fast.com.vn",
    port: 465,
    secure: true,
    imapHost: "mail.fast.com.vn",
    imapPort: 993,
    saveToSent: true,
    user: "",
    fromName: "",
    defaultTo: "",
    defaultCc: "",
    defaultBcc: "",
    watchEnabled: true,
    watchRules: DEFAULT_WATCH_RULES,
    watchIntervalSec: 45,
    downloadDir: DEFAULT_DOWNLOAD_DIR
};

const ARCHIVE_EXT = /\.(7z|zip|rar|tar|gz|tgz)$/i;

function normalizeWatchRules(rules, legacySaved = {}) {
    if (Array.isArray(rules)) {
        return rules
            .filter(r => r && typeof r === "object")
            .map((r, i) => ({
                id: String(r.id || `rule_${i + 1}`).trim(),
                name: String(r.name || `Bộ lọc ${i + 1}`).trim(),
                enabled: r.enabled !== false,
                keyword: String(r.keyword || "").trim(),
                from: String(r.from || "").trim(),
                hasAttachment: !!r.hasAttachment
            }));
    }
    // Tự chuyển cấu hình cũ (watchMode / watchKeywords) sang danh sách bộ lọc mới
    if (legacySaved.watchMode === "all") {
        return [{ id: "all", name: "Tất cả mail", enabled: true, keyword: "", from: "", hasAttachment: false }];
    }
    if (legacySaved.watchMode === "attachment") {
        return [{ id: "att", name: "Có đính kèm", enabled: true, keyword: "", from: "", hasAttachment: true }];
    }
    const kw = legacySaved.watchKeywords !== undefined ? String(legacySaved.watchKeywords).trim() : "XIN SOURCE FBO";
    return [{ id: "xin-source", name: "Xin source", enabled: true, keyword: kw, from: "", hasAttachment: false }];
}

/** Kiểm tra 1 mail có khớp với 1 bộ lọc hay không (các điều kiện không trống là AND). */
function matchesMailRule(msg, rule) {
    if (!rule) return false;
    if (rule.hasAttachment && !(msg.attachments && msg.attachments.length > 0)) return false;
    if (rule.from) {
        const senders = rule.from.split(/[,;\n]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
        const fromHay = `${msg.fromName || ""} ${msg.fromEmail || ""}`.toLowerCase();
        if (senders.length && !senders.some(s => fromHay.includes(s))) return false;
    }
    if (rule.keyword) {
        const kws = rule.keyword.split(/[,;\n]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
        const hay = `${msg.subject || ""}\n${msg.fromName || ""}\n${msg.fromEmail || ""}`.toLowerCase();
        if (kws.length && !kws.some(k => hay.includes(k))) return false;
    }
    return true;
}

function normalizePort(value, fallback) {
    const num = Number(value);
    return Number.isInteger(num) && num > 0 && num <= 65535 ? num : fallback;
}

function normalizeInterval(value, fallback) {
    const num = Number(value);
    return Number.isFinite(num) && num >= 15 && num <= 3600 ? Math.round(num) : fallback;
}

function normalizeEmails(value) {
    return String(value || "")
        .split(/[;,\n]+/)
        .map(s => s.trim())
        .filter(Boolean)
        .join(", ");
}

async function getMailConfig(context) {
    const saved = readSettings().mail || {};
    const pass = context?.secrets ? await context.secrets.get(SECRET_KEY) : "";
    const port = normalizePort(saved.port, DEFAULT_CONFIG.port);
    return {
        host: String(saved.host || DEFAULT_CONFIG.host).trim(),
        port,
        secure: typeof saved.secure === "boolean" ? saved.secure : port === 465,
        imapHost: String(saved.imapHost || saved.host || DEFAULT_CONFIG.imapHost).trim(),
        imapPort: normalizePort(saved.imapPort, DEFAULT_CONFIG.imapPort),
        saveToSent: typeof saved.saveToSent === "boolean" ? saved.saveToSent : DEFAULT_CONFIG.saveToSent,
        user: String(saved.user || "").trim(),
        fromName: String(saved.fromName || "").trim(),
        defaultTo: String(saved.defaultTo || "").trim(),
        defaultCc: String(saved.defaultCc || "").trim(),
        defaultBcc: String(saved.defaultBcc || "").trim(),
        watchEnabled: typeof saved.watchEnabled === "boolean" ? saved.watchEnabled : DEFAULT_CONFIG.watchEnabled,
        watchRules: normalizeWatchRules(saved.watchRules, saved),
        watchIntervalSec: normalizeInterval(saved.watchIntervalSec, DEFAULT_CONFIG.watchIntervalSec),
        downloadDir: String(saved.downloadDir || DEFAULT_DOWNLOAD_DIR).trim() || DEFAULT_DOWNLOAD_DIR,
        hasPassword: !!pass
    };
}

async function saveMailConfig(context, input = {}) {
    const current = await getMailConfig(context);
    const port = normalizePort(input.port, current.port);
    const host = String(input.host ?? current.host).trim() || DEFAULT_CONFIG.host;
    const next = {
        host,
        port,
        secure: typeof input.secure === "boolean" ? input.secure : port === 465,
        imapHost: String(input.imapHost ?? current.imapHost ?? host).trim() || host,
        imapPort: normalizePort(input.imapPort, current.imapPort),
        saveToSent: typeof input.saveToSent === "boolean" ? input.saveToSent : current.saveToSent,
        user: String(input.user ?? current.user).trim(),
        fromName: String(input.fromName ?? current.fromName).trim(),
        defaultTo: normalizeEmails(input.defaultTo ?? current.defaultTo),
        defaultCc: normalizeEmails(input.defaultCc ?? current.defaultCc),
        defaultBcc: normalizeEmails(input.defaultBcc ?? current.defaultBcc),
        watchEnabled: typeof input.watchEnabled === "boolean" ? input.watchEnabled : current.watchEnabled,
        watchRules: Array.isArray(input.watchRules) ? normalizeWatchRules(input.watchRules) : current.watchRules,
        watchIntervalSec: normalizeInterval(input.watchIntervalSec, current.watchIntervalSec),
        downloadDir: String(input.downloadDir ?? current.downloadDir).trim() || DEFAULT_DOWNLOAD_DIR
    };
    saveSetting("mail", next);
    if (context?.secrets) {
        if (input.clearPassword) {
            await context.secrets.delete(SECRET_KEY);
        } else if (typeof input.password === "string" && input.password.length > 0) {
            await context.secrets.store(SECRET_KEY, input.password);
        }
    }
    return getMailConfig(context);
}

async function resolveAuthConfig(context, override = {}) {
    const saved = await getMailConfig(context);
    const storedPass = context?.secrets ? await context.secrets.get(SECRET_KEY) : "";
    const port = normalizePort(override.port, saved.port);
    const host = String(override.host ?? saved.host).trim() || DEFAULT_CONFIG.host;
    return {
        ...saved,
        host,
        port,
        secure: typeof override.secure === "boolean" ? override.secure : port === 465,
        imapHost: String(override.imapHost ?? saved.imapHost ?? host).trim() || host,
        imapPort: normalizePort(override.imapPort, saved.imapPort),
        saveToSent: typeof override.saveToSent === "boolean" ? override.saveToSent : saved.saveToSent,
        user: String(override.user ?? saved.user).trim(),
        fromName: String(override.fromName ?? saved.fromName).trim(),
        pass: typeof override.password === "string" && override.password.length > 0 ? override.password : String(storedPass || "")
    };
}

function createTransporter(cfg) {
    return nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        auth: { user: cfg.user, pass: cfg.pass },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 20000
    });
}

function escapeHtml(text) {
    return String(text || "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[ch]));
}

/** Chuyển nội dung text thuần sang HTML gọn đẹp để hiển thị chuẩn trên SOGo / Outlook. */
function textToHtml(text) {
    const lines = String(text || "").replace(/\r\n/g, "\n").split("\n");
    const out = [];
    let inList = false;
    const closeList = () => {
        if (inList) {
            out.push("</ul>");
            inList = false;
        }
    };
    for (const rawLine of lines) {
        const bullet = rawLine.match(/^\s*[•*-]\s+(.*)$/);
        if (bullet) {
            if (!inList) {
                out.push('<ul style="margin:6px 0 6px 20px;padding:0;">');
                inList = true;
            }
            out.push(`<li style="margin:2px 0;">${escapeHtml(bullet[1])}</li>`);
        } else {
            closeList();
            if (!rawLine.trim()) {
                out.push('<div style="height:10px;"></div>');
            } else {
                out.push(`<div style="margin:2px 0;">${escapeHtml(rawLine)}</div>`);
            }
        }
    }
    closeList();
    return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#222;">${out.join("")}</div>`;
}

function imapQuote(str) {
    return `"${String(str || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

/** Kết nối TLS IMAP chuẩn binary-safe O(N) (tránh Buffer.concat lặp lại khi tải file đính kèm lớn). */
function createImapSession(host, port, timeoutMs = 20000) {
    return new Promise((resolve, reject) => {
        const socket = tls.connect({ host, port, servername: host });
        let buf = Buffer.alloc(0);
        let needBytes = 0;
        let litChunks = [];
        let litGot = 0;
        let settled = false;
        let waiter = null;

        const fail = err => {
            if (!settled) {
                settled = true;
                reject(err);
            }
            if (waiter) {
                const w = waiter;
                waiter = null;
                w.reject(err);
            }
        };

        socket.setTimeout(timeoutMs, () => {
            socket.destroy(new Error(`IMAP timeout (${host}:${port})`));
        });

        socket.on("error", fail);
        socket.on("close", () => fail(new Error("Kết nối IMAP đã đóng bất ngờ")));

        const processBuffer = () => {
            while (true) {
                if (needBytes > 0) {
                    if (litGot < needBytes) return;
                    const merged = litChunks.length === 1 ? litChunks[0] : Buffer.concat(litChunks, litGot);
                    const literal = merged.subarray(0, needBytes);
                    const rest = merged.subarray(needBytes);
                    litChunks = [];
                    litGot = 0;
                    needBytes = 0;
                    buf = rest.length ? (buf.length ? Buffer.concat([rest, buf]) : rest) : buf;
                    if (waiter && waiter.onLiteral) waiter.onLiteral(literal);
                    continue;
                }
                const idx = buf.indexOf("\r\n");
                if (idx === -1) return;
                const line = buf.subarray(0, idx).toString("utf8");
                buf = buf.subarray(idx + 2);
                if (!settled) {
                    settled = true;
                    if (line.startsWith("* OK")) {
                        resolve(session);
                    } else {
                        socket.destroy();
                        reject(new Error(`IMAP greeting lỗi: ${line}`));
                    }
                    continue;
                }
                const litMatch = line.match(/\{(\d+)\}$/);
                if (litMatch) {
                    needBytes = Number(litMatch[1]);
                    if (buf.length) {
                        litChunks.push(buf);
                        litGot = buf.length;
                        buf = Buffer.alloc(0);
                    }
                }
                if (waiter) {
                    waiter.onLine(line);
                }
            }
        };

        socket.on("data", chunk => {
            if (needBytes > 0) {
                litChunks.push(chunk);
                litGot += chunk.length;
            } else {
                buf = buf.length ? Buffer.concat([buf, chunk]) : chunk;
            }
            processBuffer();
        });

        let tagSeq = 0;
        const command = cmd => new Promise((res, rej) => {
            const tag = `A${++tagSeq}`;
            const lines = [];
            const literals = [];
            waiter = {
                reject: rej,
                onLiteral: lit => literals.push(lit),
                onLine: line => {
                    if (line.startsWith(`${tag} `)) {
                        waiter = null;
                        if (line.startsWith(`${tag} OK`)) res({ lines, literals });
                        else rej(new Error(line));
                    } else {
                        lines.push(line);
                    }
                }
            };
            socket.write(`${tag} ${cmd}\r\n`);
        });

        const append = (mailbox, rawBuffer) => new Promise((res, rej) => {
            const tag = `A${++tagSeq}`;
            let phase = "waitPlus";
            waiter = {
                reject: rej,
                onLine: line => {
                    if (phase === "waitPlus") {
                        if (line.startsWith("+")) {
                            phase = "waitDone";
                            socket.write(rawBuffer);
                            socket.write("\r\n");
                        } else if (line.startsWith(`${tag} `)) {
                            waiter = null;
                            rej(new Error(line));
                        }
                        return;
                    }
                    if (line.startsWith(`${tag} `)) {
                        waiter = null;
                        if (line.startsWith(`${tag} OK`)) res();
                        else rej(new Error(line));
                    }
                }
            };
            socket.write(`${tag} APPEND ${imapQuote(mailbox)} (\\Seen) {${rawBuffer.length}}\r\n`);
        });

        const close = async () => {
            try {
                await command("LOGOUT");
            } catch {
                // ignore logout errors
            }
            socket.end();
        };

        const session = { command, append, close };
    });
}

function detectSentMailbox(listLines) {
    let fallback = "";
    for (const line of listLines) {
        const m = line.match(/^\* LIST \(([^)]*)\) (?:"[^"]*"|NIL) (?:"([^"]+)"|(\S+))$/i);
        if (!m) continue;
        const attrs = m[1].toLowerCase();
        const name = m[2] || m[3] || "";
        if (attrs.includes("\\sent")) return name;
        if (!fallback && /^(sent|sent items|sent messages|inbox\.sent)$/i.test(name)) {
            fallback = name;
        }
    }
    return fallback || "Sent";
}

function parseSearchUids(lines) {
    const uids = [];
    for (const line of lines) {
        const m = line.match(/^\* SEARCH\s*(.*)$/i);
        if (!m || !m[1].trim()) continue;
        for (const token of m[1].trim().split(/\s+/)) {
            const n = Number(token);
            if (Number.isInteger(n) && n > 0) uids.push(n);
        }
    }
    return uids;
}

async function appendToSentImap(cfg, rawBuffer) {
    const session = await createImapSession(cfg.imapHost, cfg.imapPort);
    try {
        await session.command(`LOGIN ${imapQuote(cfg.user)} ${imapQuote(cfg.pass)}`);
        const { lines } = await session.command('LIST "" "*"');
        const sentBox = detectSentMailbox(lines);
        await session.append(sentBox, rawBuffer);
        await session.close();
        return sentBox;
    } catch (err) {
        await session.close().catch(() => {});
        throw err;
    }
}

async function verifyImap(cfg) {
    const session = await createImapSession(cfg.imapHost, cfg.imapPort);
    try {
        await session.command(`LOGIN ${imapQuote(cfg.user)} ${imapQuote(cfg.pass)}`);
        const { lines } = await session.command('LIST "" "*"');
        const sentBox = detectSentMailbox(lines);
        await session.close();
        return sentBox;
    } catch (err) {
        await session.close().catch(() => {});
        throw err;
    }
}

function sanitizeMailHtml(html) {
    if (!html || typeof html !== "string") return "";
    return html
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
        .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
        .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, "")
        .replace(/<embed\b[^>]*>/gi, "")
        .replace(/<meta[^>]+http-equiv\s*=\s*["']?refresh["']?[^>]*>/gi, "")
        .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
}

function toMessageSummary(uid, parsed, keepContent = false) {
    const firstFrom = parsed.from?.value?.[0] || {};
    const rawHtml = typeof parsed.html === "string" ? parsed.html : "";
    return {
        uid,
        messageId: parsed.messageId || "",
        inReplyTo: parsed.inReplyTo || "",
        subject: String(parsed.subject || "(Không tiêu đề)").trim(),
        fromName: String(firstFrom.name || firstFrom.address || "").trim(),
        fromEmail: String(firstFrom.address || "").trim(),
        date: parsed.date ? parsed.date.toISOString() : "",
        text: String(parsed.text || "").replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim(),
        html: sanitizeMailHtml(rawHtml),
        attachments: (parsed.attachments || []).map((att, index) => ({
            index,
            filename: String(att.filename || `attachment_${index + 1}`),
            size: Number(att.size || att.content?.length || 0),
            contentType: String(att.contentType || ""),
            isArchive: ARCHIVE_EXT.test(String(att.filename || "")),
            ...(keepContent ? { content: att.content } : {})
        }))
    };
}

/** Lấy UID cao nhất hiện có trong INBOX (dùng để khởi tạo mốc lần đầu mà không báo mail cũ). */
async function getLatestInboxUid(context) {
    const cfg = await resolveAuthConfig(context);
    if (!cfg.user || !cfg.pass) return 0;
    const session = await createImapSession(cfg.imapHost, cfg.imapPort);
    try {
        await session.command(`LOGIN ${imapQuote(cfg.user)} ${imapQuote(cfg.pass)}`);
        await session.command('EXAMINE "INBOX"');
        const { lines } = await session.command("UID SEARCH ALL");
        const uids = parseSearchUids(lines);
        await session.close();
        return uids.length ? uids[uids.length - 1] : 0;
    } catch (err) {
        await session.close().catch(() => {});
        throw err;
    }
}

/** Đọc các mail mới (uid > sinceUid) hoặc N mail gần nhất trong INBOX mà không đánh dấu đã đọc. */
async function fetchInboxMessages(context, { sinceUid = 0, limit = 12, keepContent = false } = {}) {
    const cfg = await resolveAuthConfig(context);
    if (!cfg.user || !cfg.pass) return { messages: [], maxUid: sinceUid };
    const session = await createImapSession(cfg.imapHost, cfg.imapPort);
    try {
        await session.command(`LOGIN ${imapQuote(cfg.user)} ${imapQuote(cfg.pass)}`);
        await session.command('EXAMINE "INBOX"');
        const searchCmd = sinceUid > 0 ? `UID SEARCH UID ${sinceUid + 1}:*` : "UID SEARCH ALL";
        const { lines } = await session.command(searchCmd);
        let uids = parseSearchUids(lines);
        if (sinceUid > 0) uids = uids.filter(u => u > sinceUid);
        const maxUid = uids.length ? Math.max(sinceUid, uids[uids.length - 1]) : sinceUid;
        const picked = uids.slice(-limit).reverse(); // mới nhất trước
        const messages = [];
        for (const uid of picked) {
            const { literals } = await session.command(`UID FETCH ${uid} (BODY.PEEK[])`);
            if (!literals.length) continue;
            const parsed = await simpleParser(literals[0]);
            messages.push(toMessageSummary(uid, parsed, keepContent));
        }
        await session.close();
        return { messages, maxUid };
    } catch (err) {
        await session.close().catch(() => {});
        throw err;
    }
}

/** Lấy chi tiết 1 mail kèm nội dung binary file đính kèm theo UID. */
async function fetchMessageByUid(context, uid) {
    const cfg = await resolveAuthConfig(context);
    if (!cfg.user || !cfg.pass) throw new Error("Chưa cấu hình tài khoản mail.");
    const session = await createImapSession(cfg.imapHost, cfg.imapPort);
    try {
        await session.command(`LOGIN ${imapQuote(cfg.user)} ${imapQuote(cfg.pass)}`);
        await session.command('EXAMINE "INBOX"');
        const { literals } = await session.command(`UID FETCH ${uid} (BODY.PEEK[])`);
        void session.close().catch(() => {});
        if (!literals.length) throw new Error(`Không tìm thấy mail UID ${uid}.`);
        const parsed = await simpleParser(literals[0]);
        return toMessageSummary(uid, parsed, true);
    } catch (err) {
        await session.close().catch(() => {});
        throw err;
    }
}

function sanitizeFileName(name) {
    return String(name || "attachment").replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim() || "attachment";
}

function uniquePath(dir, name) {
    const safe = sanitizeFileName(name);
    const ext = path.extname(safe);
    const base = ext ? safe.slice(0, -ext.length) : safe;
    let candidate = path.join(dir, safe);
    let i = 1;
    while (fs.existsSync(candidate)) {
        candidate = path.join(dir, `${base} (${i++})${ext}`);
    }
    return candidate;
}

/** Lưu 1 hoặc nhiều file đính kèm của mail ra thư mục đích. */
function saveAttachmentsToDir(attachments, targetDir) {
    const dir = String(targetDir || DEFAULT_DOWNLOAD_DIR).trim() || DEFAULT_DOWNLOAD_DIR;
    fs.mkdirSync(dir, { recursive: true });
    const saved = [];
    for (const att of attachments) {
        if (!att?.content) continue;
        const filePath = uniquePath(dir, att.filename);
        fs.writeFileSync(filePath, att.content);
        saved.push({ filePath, filename: path.basename(filePath), isArchive: ARCHIVE_EXT.test(filePath) });
    }
    return saved;
}

function execFileAsync(cmd, args) {
    return new Promise((resolve, reject) => {
        execFile(cmd, args, { windowsHide: true, timeout: 30000 }, (err, stdout, stderr) => {
            if (err) reject(new Error(stderr || err.message));
            else resolve(stdout);
        });
    });
}

let cached7zPath;
function find7zExe() {
    if (cached7zPath !== undefined) return cached7zPath;
    const candidates = [
        "C:\\Program Files\\7-Zip\\7z.exe",
        "C:\\Program Files (x86)\\7-Zip\\7z.exe"
    ];
    for (const p of candidates) {
        if (fs.existsSync(p)) {
            cached7zPath = p;
            return p;
        }
    }
    cached7zPath = "";
    return "";
}

/** Giải nén file .7z / .zip / .rar vào thư mục con cùng tên cạnh file nén. */
async function extractArchive(archivePath) {
    const dir = path.dirname(archivePath);
    const base = path.basename(archivePath, path.extname(archivePath));
    let outDir = path.join(dir, base);
    let i = 1;
    while (fs.existsSync(outDir)) {
        outDir = path.join(dir, `${base} (${i++})`);
    }
    fs.mkdirSync(outDir, { recursive: true });

    const errors = [];
    const sevenZip = find7zExe();
    // 1. Ưu tiên 7-Zip nếu có cài (nhanh nhất cho .7z, .zip, .rar)
    if (sevenZip) {
        try {
            await execFileAsync(sevenZip, ["x", archivePath, `-o${outDir}`, "-y"]);
            return { outDir };
        } catch (err) {
            errors.push(`7z: ${err.message}`);
        }
    }
    // 2. Windows tar.exe (Windows 11 hỗ trợ cả .zip, .7z, .rar)
    try {
        await execFileAsync("tar.exe", ["-xf", archivePath, "-C", outDir]);
        return { outDir };
    } catch (err) {
        errors.push(`tar: ${err.message}`);
    }
    // 3. Thử 7z trong PATH nếu không nằm ở thư mục chuẩn
    if (!sevenZip) {
        try {
            await execFileAsync("7z", ["x", archivePath, `-o${outDir}`, "-y"]);
            cached7zPath = "7z";
            return { outDir };
        } catch (err) {
            errors.push(`7z: ${err.message}`);
        }
    }
    // 3. Fallback PowerShell Expand-Archive cho .zip
    if (/\.zip$/i.test(archivePath)) {
        try {
            await execFileAsync("powershell.exe", [
                "-NoProfile", "-Command",
                `Expand-Archive -LiteralPath '${archivePath.replace(/'/g, "''")}' -DestinationPath '${outDir.replace(/'/g, "''")}' -Force`
            ]);
            return { outDir };
        } catch (err) {
            errors.push(`Expand-Archive: ${err.message}`);
        }
    }
    throw new Error(`Không giải nén được ${path.basename(archivePath)} (hãy cài 7-Zip). Chi tiết: ${errors[0] || ""}`);
}

function formatMailError(err) {
    const raw = err instanceof Error ? err.message : String(err || "Lỗi không xác định");
    if (/535|Authentication failed|Invalid login|AUTH/i.test(raw)) {
        return `Sai tài khoản hoặc mật khẩu mail (${raw})`;
    }
    if (/ECONNREFUSED|ETIMEDOUT|ENOTFOUND|timeout/i.test(raw)) {
        return `Không kết nối được mail server (${raw})`;
    }
    return raw;
}

async function testConnection(context, override = {}) {
    const cfg = await resolveAuthConfig(context, override);
    if (!cfg.user) throw new Error("Vui lòng nhập email đăng nhập.");
    if (!cfg.pass) throw new Error("Vui lòng nhập mật khẩu mail.");
    try {
        const transporter = createTransporter(cfg);
        await transporter.verify();
    } catch (err) {
        throw new Error(`SMTP lỗi: ${formatMailError(err)}`);
    }
    let sentFolder = "";
    if (cfg.saveToSent || cfg.watchEnabled) {
        try {
            sentFolder = await verifyImap(cfg);
        } catch (err) {
            throw new Error(`SMTP OK nhưng IMAP lỗi: ${formatMailError(err)}`);
        }
    }
    return { ok: true, sentFolder };
}

function buildRawMime(mailOptions) {
    return new Promise((resolve, reject) => {
        const composer = new MailComposer(mailOptions);
        composer.compile().build((err, message) => {
            if (err) reject(err);
            else resolve(message);
        });
    });
}

async function sendMail(context, payload = {}) {
    const cfg = await resolveAuthConfig(context);
    if (!cfg.user || !cfg.pass) {
        throw new Error("Chưa cấu hình tài khoản/mật khẩu mail. Bấm nút ⚙ Cấu hình để thiết lập.");
    }
    const to = normalizeEmails(payload.to);
    const cc = normalizeEmails(payload.cc);
    const bcc = normalizeEmails(payload.bcc);
    const subject = String(payload.subject || "").trim();
    const text = String(payload.text || "");
    if (!to) throw new Error("Vui lòng nhập ít nhất một địa chỉ người nhận (To).");
    if (!subject) throw new Error("Vui lòng nhập tiêu đề mail (Subject).");

    const from = cfg.fromName ? `"${cfg.fromName.replace(/"/g, "")}" <${cfg.user}>` : cfg.user;
    const mailOptions = {
        from,
        to,
        cc: cc || undefined,
        bcc: bcc || undefined,
        subject,
        text,
        html: payload.html || textToHtml(text),
        date: new Date()
    };

    const transporter = createTransporter(cfg);
    let info;
    try {
        info = await transporter.sendMail(mailOptions);
    } catch (err) {
        throw new Error(formatMailError(err));
    }

    let savedToSent = false;
    let sentFolder = "";
    let sentWarning = "";
    if (cfg.saveToSent) {
        try {
            const raw = await buildRawMime({ ...mailOptions, messageId: info.messageId });
            sentFolder = await appendToSentImap(cfg, raw);
            savedToSent = true;
        } catch (err) {
            sentWarning = formatMailError(err);
        }
    }

    return {
        messageId: info.messageId || "",
        to,
        cc,
        bcc,
        savedToSent,
        sentFolder,
        sentWarning
    };
}

module.exports = {
    DEFAULT_CONFIG,
    DEFAULT_DOWNLOAD_DIR,
    ARCHIVE_EXT,
    getMailConfig,
    saveMailConfig,
    testConnection,
    sendMail,
    textToHtml,
    getLatestInboxUid,
    fetchInboxMessages,
    fetchMessageByUid,
    saveAttachmentsToDir,
    extractArchive,
    matchesMailRule
};
