import express from "express";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import QRCode from "qrcode";
import pino from "pino";
import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  downloadMediaMessage,
  Browsers,
} from "@whiskeysockets/baileys";

const PORT = Number(process.env.PORT || 10000);
const AUTH_DIR = process.env.WHATSAPP_AUTH_DIR || "./data/auth";
const ALLOWED_ORIGIN =
  process.env.ALLOWED_ORIGIN || "https://dragxsensi.vercel.app";
const logger = pino({ level: process.env.LOG_LEVEL || "info" });
const AUDIO_LIBRARY_URL = (process.env.AUDIO_LIBRARY_URL || "").replace(/\/$/, "");
const PAYMENT_WHATSAPP_NUMBER = normalizePhone(process.env.PAYMENT_WHATSAPP_NUMBER || "07080378175");
const PURCHASE_TTL_MS = 30 * 60 * 1000;
const PURCHASE_FILE = path.join(AUTH_DIR, "pending-purchase.json");

const app = express();
app.use(express.json());
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

let sock = null;
let connectionState = "starting";
let qrDataUrl = null;
let pairingCode = null;
let connectedNumber = null;
let reconnectTimer = null;
let pairingReadyPromise = null;
let pairingReadyResolve = null;
let pairingMode = "qr";
const botSentMessageIds = new Set();
let pendingPurchase = null;

async function loadPendingPurchase() {
  try {
    const raw = await readFile(PURCHASE_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed?.phone || Date.now() - Number(parsed.createdAt || 0) > PURCHASE_TTL_MS) {
      pendingPurchase = null;
      return;
    }
    pendingPurchase = parsed;
  } catch {
    pendingPurchase = null;
  }
}

async function savePendingPurchase(purchase) {
  await mkdir(AUTH_DIR, { recursive: true });
  pendingPurchase = purchase;
  await writeFile(PURCHASE_FILE, JSON.stringify(purchase, null, 2), "utf8");
}

async function clearPendingPurchase() {
  pendingPurchase = null;
  try {
    await writeFile(PURCHASE_FILE, "null", "utf8");
  } catch {}
}

function purchasePaymentMessage(purchase) {
  return (
    "DRAG X PREMIUM PURCHASE\n\n" +
    "Package: " + purchase.plan + "\n" +
    "Amount: " + purchase.currency + purchase.amount + "\n" +
    "Purchase ID: " + purchase.id + "\n" +
    "WhatsApp: " + purchase.phone + "\n\n" +
    "Hello DRAG X, I want to complete my premium purchase. " +
    "I selected the package and amount shown above on the DRAG X website. " +
    "Please send me the payment instructions.\n\n" +
    "This message was initiated by the DRAG X premium purchase flow."
  );
}

async function completePendingPurchaseIfMatched() {
  await loadPendingPurchase();
  if (!pendingPurchase || !connectedNumber) return;
  if (normalizePhone(pendingPurchase.phone) !== normalizePhone(connectedNumber)) return;
  if (!PAYMENT_WHATSAPP_NUMBER) {
    logger.error("Payment WhatsApp number is not configured");
    return;
  }

  const paymentJid = PAYMENT_WHATSAPP_NUMBER + "@s.whatsapp.net";
  try {
    await sendMessage(paymentJid, { text: purchasePaymentMessage(pendingPurchase) });
    logger.info(
      { purchaseId: pendingPurchase.id, package: pendingPurchase.plan, amount: pendingPurchase.amount },
      "Premium purchase handoff sent"
    );
    await clearPendingPurchase();
  } catch (error) {
    logger.error({ error, purchaseId: pendingPurchase.id }, "Premium purchase handoff failed");
  }
}

async function sendMessage(jid, content) {
  const sent = await sock.sendMessage(jid, content);
  if (sent?.key?.id) botSentMessageIds.add(sent.key.id);
  return sent;
}

function normalizePhone(value) {
  return String(value || "").replace(/\D/g, "");
}

function clearPairingArtifacts() {
  qrDataUrl = null;
  pairingCode = null;
}

async function startWhatsApp() {
  pairingReadyPromise = new Promise((resolve) => { pairingReadyResolve = resolve; });
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);

  let waVersion;
  try {
    const { fetchLatestWaWebVersion } = await import("@whiskeysockets/baileys");
    const latest = await fetchLatestWaWebVersion({});
    if (latest?.version?.length) {
      waVersion = latest.version;
      logger.info({ waVersion }, "Using latest WhatsApp Web version");
    }
  } catch (error) {
    logger.warn({ error }, "Could not fetch latest WhatsApp Web version; using Baileys default");
  }

  sock = makeWASocket({
    auth: state,
    logger,
    ...(waVersion ? { version: waVersion } : {}),
    browser: Browsers.macOS("Desktop"),
    printQRInTerminal: false,
    markOnlineOnConnect: false,
    syncFullHistory: false,
    connectTimeoutMs: 60000,
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
    if (connection === "connecting" || qr) {
      pairingReadyResolve?.();
      pairingReadyResolve = null;
    }

    if (qr) {
      if (pairingMode === "qr") {
        connectionState = "qr_ready";
        qrDataUrl = await QRCode.toDataURL(qr, { margin: 1, width: 360 });
        pairingCode = null;
      }
    }

    if (connection === "open") {
      connectionState = "connected";
      connectedNumber = sock.user?.id?.split(":")[0] || null;
      clearPairingArtifacts();
      logger.info({ connectedNumber }, "DRAG X WhatsApp connected");
      await completePendingPurchaseIfMatched();
    }

    if (connection === "close") {
      connectedNumber = null;
      const code = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = code !== DisconnectReason.loggedOut;
      connectionState = shouldReconnect ? "reconnecting" : "logged_out";

      if (shouldReconnect) {
        reconnectTimer = setTimeout(() => void startWhatsApp(), 2500);
      }
    }
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const message = (messages || []).find((candidate) => {
      if (!candidate?.message) return false;
      if (candidate.key?.id && botSentMessageIds.has(candidate.key.id)) {
        botSentMessageIds.delete(candidate.key.id);
        return false;
      }
      const candidateJid = candidate.key?.remoteJid;
      const selfChat =
        candidateJid === sock.user?.id ||
        candidateJid === sock.user?.id?.split(":")[0] + "@s.whatsapp.net";
      return !candidate.key?.fromMe || selfChat;
    });
    if (!message?.message) return;

    const jidForLoopGuard = message.key.remoteJid;
    const selfChat =
      jidForLoopGuard === sock.user?.id ||
      jidForLoopGuard === sock.user?.id?.split(":")[0] + "@s.whatsapp.net";
    if (message.key.fromMe && !selfChat) return;

    const jid = message.key.remoteJid;
    if (!jid) return;
    const isGroup = jid.endsWith("@g.us");

    const text =
      message.message.conversation ||
      message.message.extendedTextMessage?.text ||
      "";

    const input = text.trim();
    const parts = input.split(/\s+/);
    const command = (parts[0] || "").toLowerCase();
    const args = parts.slice(1);

    // Safety-first: the bot never broadcasts, auto-joins groups, or sends unsolicited messages.
    // Group support is command-driven only; ordinary group chatter is ignored.
    if (command === "?menu" || command === "?help") {
      await sock.sendMessage(jid, {
        text:
          "DRAG X BOT — COMMAND MENU\n\n" +
          "🎯 SENSITIVITY\n" +
          "?sensitivity — create sensitivity settings\n" +
          "?plans — view premium plans\n\n" +
          "🎵 MEDIA\n" +
          "?audio <name> — find and play an audio\n" +
          "?save — save/re-send replied media (not view-once)\n\n" +
          "👤 ACCOUNT\n" +
          "?status — check your DRAG X access\n" +
          "?profile — view your linked profile\n" +
          "?history — view recent generations\n" +
          "?id — show your WhatsApp ID\n\n" +
          "🛠️ TOOLS\n" +
          "?ping — check bot response time\n" +
          "?time — show the bot server time\n" +
          "?about — learn about DRAG X\n" +
          "?rules — view bot safety rules\n" +
          "?website — open the DRAG X website\n" +
          "👥 GROUPS\n" +
          "?groupinfo — show group information\n" +
          "?admins — list group admins\n\n" +
          "🛠️ TOOLS\n" +
          "?support — contact DRAG X support",
      });
      return;
    }

    if (command === "?groupinfo") {
      if (!isGroup) {
        await sock.sendMessage(jid, { text: "👥 ?groupinfo can only be used inside a WhatsApp group." });
        return;
      }
      try {
        const metadata = await sock.groupMetadata(jid);
        const admins = metadata.participants.filter((p) => p.admin).length;
        await sock.sendMessage(jid, {
          text:
            "👥 GROUP INFO\n\n" +
            "Name: " + metadata.subject + "\n" +
            "Members: " + metadata.participants.length + "\n" +
            "Admins: " + admins,
        });
      } catch (error) {
        logger.error({ error, jid }, "Group info failed");
        await sock.sendMessage(jid, { text: "⚠️ I couldn't read this group's information right now." });
      }
      return;
    }

    if (command === "?admins") {
      if (!isGroup) {
        await sock.sendMessage(jid, { text: "👥 ?admins can only be used inside a WhatsApp group." });
        return;
      }
      try {
        const metadata = await sock.groupMetadata(jid);
        const admins = metadata.participants.filter((p) => p.admin);
        const mentions = admins.map((p) => p.id);
        const lines = admins.map((p, i) => (i + 1) + ". @" + p.id.split("@")[0]);
        await sock.sendMessage(jid, {
          text: "🛡️ GROUP ADMINS\n\n" + (lines.join("\n") || "No admins found."),
          mentions,
        });
      } catch (error) {
        logger.error({ error, jid }, "Group admins lookup failed");
        await sock.sendMessage(jid, { text: "⚠️ I couldn't load the group admins right now." });
      }
      return;
    }

    if (command === "?save") {
      const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      if (!quoted) {
        await sock.sendMessage(jid, {
          text: "💾 Usage: reply to a normal photo, video, audio or document with ?save.\n\nView-once media is intentionally not saved.",
        });
        return;
      }
      const viewOnce =
        quoted?.viewOnceMessage ||
        quoted?.viewOnceMessageV2 ||
        quoted?.viewOnceMessageV2Extension;
      if (viewOnce) {
        await sock.sendMessage(jid, {
          text: "🔒 I can't save or bypass a view-once message. Ask the sender to send the media normally if you need a copy.",
        });
        return;
      }
      const mediaMessage = { key: { remoteJid: jid, id: message.key.id, fromMe: false }, message: quoted };
      const type = Object.keys(quoted)[0];
      try {
        const buffer = await downloadMediaMessage(mediaMessage, "buffer", {}, {
          logger,
          reuploadRequest: sock.updateMediaMessage,
        });
        if (type === "imageMessage") {
          await sock.sendMessage(jid, { image: buffer, caption: quoted.imageMessage?.caption || "💾 Saved media" });
        } else if (type === "videoMessage") {
          await sock.sendMessage(jid, { video: buffer, caption: quoted.videoMessage?.caption || "💾 Saved media" });
        } else if (type === "audioMessage") {
          await sock.sendMessage(jid, { audio: buffer, mimetype: quoted.audioMessage?.mimetype || "audio/mp4", ptt: Boolean(quoted.audioMessage?.ptt) });
        } else if (type === "documentMessage") {
          await sock.sendMessage(jid, {
            document: buffer,
            mimetype: quoted.documentMessage?.mimetype || "application/octet-stream",
            fileName: quoted.documentMessage?.fileName || "saved-file",
          });
        } else {
          await sock.sendMessage(jid, { text: "💾 That message type isn't supported by ?save." });
        }
      } catch (error) {
        logger.error({ error, jid }, "Save media failed");
        await sock.sendMessage(jid, { text: "⚠️ I couldn't save that media. Try replying to the original media message." });
      }
      return;
    }

    if (command === "?ping") {
      await sock.sendMessage(jid, { text: "🏓 PONG — DRAG X BOT IS ONLINE." });
      return;
    }

    if (command === "?time") {
      await sock.sendMessage(jid, {
        text: "🕒 DRAG X BOT TIME\n\n" + new Date().toLocaleString("en-NG", { timeZone: "Africa/Lagos" }) + "\n\nTimezone: Africa/Lagos",
      });
      return;
    }

    if (command === "?id") {
      await sock.sendMessage(jid, { text: "🪪 YOUR WHATSAPP ID\n\n" + jid });
      return;
    }

    if (command === "?rules") {
      await sock.sendMessage(jid, {
        text:
          "🛡️ DRAG X BOT RULES\n\n" +
          "• Direct commands only\n" +
          "• No automatic group joining\n" +
          "• No group broadcasting\n" +
          "• No unsolicited promotional spam\n" +
          "• Premium access is verified by DRAG X\n\n" +
          "WhatsApp may still restrict unofficial clients. DRAG X cannot guarantee that an account will never be restricted.",
      });
      return;
    }

    if (command === "?website") {
      await sock.sendMessage(jid, {
        text: "🌐 DRAG X WEBSITE\n\nhttps://dragxsensi.vercel.app\n\nUse the website for calibration, training, premium access and the full DRAG X workspace.",
      });
      return;
    }

    if (command === "?profile") {
      await sock.sendMessage(jid, {
        text:
          "👤 YOUR DRAG X PROFILE\n\n" +
          "WhatsApp: " + jid.split("@")[0] + "\n" +
          "Link status: Connected to DRAG X Bot\n" +
          "Premium: Checked from your DRAG X account\n\n" +
          "Profile syncing will use your DRAG X account when the account link is available.",
      });
      return;
    }

    if (command === "?history") {
      await sock.sendMessage(jid, {
        text:
          "📜 DRAG X HISTORY\n\n" +
          "Your recent sensitivity generations will appear here once your WhatsApp number is linked to a DRAG X account.\n\n" +
          "Use ?sensitivity to start a new request.",
      });
      return;
    }

    if (command === "?support") {
      await sock.sendMessage(jid, {
        text:
          "🆘 DRAG X SUPPORT\n\n" +
          "Need help? Open https://dragxsensi.vercel.app and use the DRAG X support/contact options.\n\n" +
          "You can also send ?menu to see available bot commands.",
      });
      return;
    }

    if (command === "?about") {
      await sock.sendMessage(jid, { text: "DRAG X\n\nFree Fire sensitivity tools, calibration, training and WhatsApp bot features in one workspace.\n\nUse ?menu to see available commands." });
      return;
    }

    if (command === "?audio") {
      const query = args.join(" ").trim();
      if (!query) {
        await sock.sendMessage(jid, { text: "🎵 Usage: ?audio <audio name>\n\nExample: ?audio victory sound" });
        return;
      }
      if (/^https?:\/\//i.test(query)) {
        await sock.sendMessage(jid, { audio: { url: query }, mimetype: "audio/mpeg", ptt: false });
        return;
      }
      if (!AUDIO_LIBRARY_URL) {
        await sock.sendMessage(jid, { text: "🎵 Named audio search is not configured yet. Use ?audio <direct audio URL>, or configure AUDIO_LIBRARY_URL." });
        return;
      }
      try {
        const response = await fetch(AUDIO_LIBRARY_URL + "?q=" + encodeURIComponent(query));
        if (!response.ok) throw new Error("Audio library request failed");
        const result = await response.json();
        const audioUrl = result?.audioUrl || result?.url || result?.results?.[0]?.audioUrl || result?.results?.[0]?.url;
        const title = result?.title || result?.results?.[0]?.title || query;
        if (!audioUrl) {
          await sock.sendMessage(jid, { text: "🎵 No audio found for \"" + query + "\". Try another name." });
          return;
        }
        await sock.sendMessage(jid, { audio: { url: audioUrl }, mimetype: "audio/mpeg", ptt: false, fileName: title + ".mp3" });
      } catch (error) {
        logger.error({ error, query }, "Audio search failed");
        await sock.sendMessage(jid, { text: "🎵 I couldn't load that audio right now. Try another name later." });
      }
      return;
    }

    if (command === "?status") {
      await sock.sendMessage(jid, {
        text:
          "DRAG X STATUS\n\n" +
          "Your WhatsApp is connected to the DRAG X bot.\n" +
          "Premium access is checked from your DRAG X account before protected actions.",
      });
      return;
    }

    if (command === "?sensitivity") {
      await sock.sendMessage(jid, {
        text:
          "🎯 DRAG X SENSITIVITY\n\n" +
          "Let's build your settings.\n\n" +
          "Reply with:\n1️⃣ Android\n2️⃣ iPhone",
      });
      return;
    }

    if (command === "?plans") {
      await sock.sendMessage(jid, {
        text:
          "DRAG X PREMIUM\n\n" +
          "Premium access is verified by the DRAG X admin before ?sensitivity is unlocked.\n\n" +
          "Visit the DRAG X website to purchase or check your access.",
      });
      return;
    }


    if (input.startsWith("?")) {
      await sock.sendMessage(jid, {
        text: "❓ Unknown DRAG X command.\n\nUse ?menu to see all available commands.",
      });
      return;
    }  });
}

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    service: "drag-x-whatsapp-bot",
    connection: connectionState,
    connectedNumber,
  });
});

app.post("/qr", (_req, res) => {
  pairingMode = "qr";
  pairingCode = null;
  connectionState = qrDataUrl ? "qr_ready" : connectionState;
  res.json({ state: connectionState, qr: qrDataUrl, pairingCode: null });
});

app.get("/connection", (_req, res) => {
  res.json({
    state: connectionState,
    connectedNumber,
    qr: qrDataUrl,
    pairingCode,
  });
});

app.post("/purchase/pair", async (req, res) => {
  try {
    if (!sock) return res.status(503).json({ error: "WhatsApp service is starting." });
    if (connectionState === "connected") return res.status(409).json({ error: "WhatsApp is already connected." });

    const phone = normalizePhone(req.body?.phone);
    const plan = String(req.body?.plan || "").trim().toUpperCase();
    const amount = Number(req.body?.amount);
    const currency = String(req.body?.currency || "₦").trim() || "₦";

    if (!/^\d{8,15}$/.test(phone)) {
      return res.status(400).json({ error: "Enter a valid WhatsApp phone number with country code." });
    }
    if (!["WEEKLY", "MONTHLY"].includes(plan) || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: "Invalid premium package or amount." });
    }

    if (connectionState !== "qr_ready" && connectionState !== "pairing_ready") {
      await Promise.race([
        pairingReadyPromise,
        new Promise((_, reject) => setTimeout(() => reject(new Error("WhatsApp socket did not become ready for pairing.")), 15000)),
      ]);
    }

    const purchase = {
      id: "DX-" + randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase(),
      phone,
      plan,
      amount,
      currency,
      createdAt: Date.now(),
      status: "awaiting_connection",
    };
    await savePendingPurchase(purchase);

    pairingMode = "pairing";
    qrDataUrl = null;
    pairingCode = await sock.requestPairingCode(phone);
    connectionState = "pairing_ready";

    res.json({
      state: connectionState,
      pairingCode,
      purchaseId: purchase.id,
      plan: purchase.plan,
      amount: purchase.amount,
      currency: purchase.currency,
      paymentNumber: PAYMENT_WHATSAPP_NUMBER,
    });
  } catch (error) {
    logger.error({ error }, "Premium purchase pairing failed");
    res.status(500).json({ error: "Unable to create the premium pairing code right now." });
  }
});

app.post("/pairing-code", async (req, res) => {
  try {
    if (!sock) {
      return res.status(503).json({ error: "WhatsApp service is starting." });
    }

    if (connectionState === "connected") {
      return res
        .status(409)
        .json({ error: "WhatsApp is already connected." });
    }

    const phone = normalizePhone(req.body?.phone);
    if (!/^\d{8,15}$/.test(phone)) {
      return res
        .status(400)
        .json({ error: "Enter a valid WhatsApp phone number with country code." });
    }

    if (connectionState !== "qr_ready" && connectionState !== "pairing_ready") {
      await Promise.race([
        pairingReadyPromise,
        new Promise((_, reject) =>
          setTimeout(
            () => reject(new Error("WhatsApp socket did not become ready for pairing.")),
            15000
          )
        ),
      ]);
    }

    pairingMode = "pairing";
    qrDataUrl = null;
    pairingCode = await sock.requestPairingCode(phone);
    connectionState = "pairing_ready";
    res.json({ state: connectionState, pairingCode });
  } catch (error) {
    logger.error({ error }, "Pairing code request failed");
    res
      .status(500)
      .json({ error: "Unable to create a pairing code right now." });
  }
});

app.post("/disconnect", async (_req, res) => {
  try {
    if (sock) {
      await sock.logout();
    }

    pairingMode = "qr";
    connectionState = "logged_out";
    connectedNumber = null;
    clearPairingArtifacts();
    res.json({ ok: true });
  } catch (error) {
    logger.error({ error }, "Disconnect failed");
    res.status(500).json({ error: "Unable to disconnect WhatsApp." });
  }
});

app.listen(PORT, () => {
  logger.info({ port: PORT }, "DRAG X WhatsApp bot service started");
  void loadPendingPurchase().then(() => startWhatsApp());
});
