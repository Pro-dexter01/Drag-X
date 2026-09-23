import express from "express";
import QRCode from "qrcode";
import pino from "pino";
import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
} from "@whiskeysockets/baileys";

const PORT = Number(process.env.PORT || 10000);
const AUTH_DIR = process.env.WHATSAPP_AUTH_DIR || "./data/auth";
const ALLOWED_ORIGIN =
  process.env.ALLOWED_ORIGIN || "https://dragxsensi.vercel.app";
const logger = pino({ level: process.env.LOG_LEVEL || "info" });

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

function normalizePhone(value) {
  return String(value || "").replace(/\D/g, "");
}

function clearPairingArtifacts() {
  qrDataUrl = null;
  pairingCode = null;
}

async function startWhatsApp() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);

  sock = makeWASocket({
    auth: state,
    logger,
    browser: ["DRAG X", "Chrome", "1.0.0"],
    printQRInTerminal: false,
    markOnlineOnConnect: false,
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      connectionState = "qr_ready";
      qrDataUrl = await QRCode.toDataURL(qr, { margin: 1, width: 360 });
      pairingCode = null;
    }

    if (connection === "open") {
      connectionState = "connected";
      connectedNumber = sock.user?.id?.split(":")[0] || null;
      clearPairingArtifacts();
      logger.info({ connectedNumber }, "DRAG X WhatsApp connected");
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
    const message = messages?.[0];
    if (!message?.message || message.key.fromMe) return;

    const jid = message.key.remoteJid;
    if (!jid || jid.endsWith("@g.us")) return;

    const text =
      message.message.conversation ||
      message.message.extendedTextMessage?.text ||
      "";

    const command = text.trim().toLowerCase();

    // Safety-first: the bot never broadcasts and never sends unsolicited
    // group messages. It only replies to a direct command from a user.
    if (command === "?help") {
      await sock.sendMessage(jid, {
        text:
          "DRAG X BOT\n\n" +
          "?sensitivity — create a sensitivity\n" +
          "?status — check your DRAG X access\n" +
          "?plans — view premium plans\n" +
          "?profile — view your linked profile\n" +
          "?history — view recent generations\n" +
          "?support — contact DRAG X support",
      });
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
  });
}

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    service: "drag-x-whatsapp-bot",
    connection: connectionState,
    connectedNumber,
  });
});

app.get("/connection", (_req, res) => {
  res.json({
    state: connectionState,
    connectedNumber,
    qr: qrDataUrl,
    pairingCode,
  });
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

    pairingCode = await sock.requestPairingCode(phone);
    qrDataUrl = null;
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
  void startWhatsApp();
});
