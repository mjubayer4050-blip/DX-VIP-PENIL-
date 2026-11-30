require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const crypto = require("crypto");

const app = express();
app.use(helmet());
app.use(express.json({ limit: "5kb" }));
app.use(rateLimit({ windowMs: 60_000, limit: 30 }));

const ADMIN_KEY = process.env.ADMIN_KEY || "";
const SIGNING_SECRET = process.env.SIGNING_SECRET || "";
const BASE_URL = (process.env.BASE_URL || "").replace(/\/+$/, "");
const ALLOWED_HOSTS = (process.env.ALLOWED_HOSTS || "")
  .split(",").map(s => s.trim().toLowerCase()).filter(Boolean);

if (!ADMIN_KEY || ADMIN_KEY.length < 20 ||
    !SIGNING_SECRET || SIGNING_SECRET.length < 32 ||
    !BASE_URL || ALLOWED_HOSTS.length === 0) {
  throw new Error("Set ADMIN_KEY (20+ chars), SIGNING_SECRET (32+ chars), BASE_URL and ALLOWED_HOSTS in .env");
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
function signature(payload) {
  return crypto.createHmac("sha256", SIGNING_SECRET).update(payload).digest("hex");
}
function allowedUrl(raw) {
  const u = new URL(raw);
  if (u.protocol !== "https:" || !ALLOWED_HOSTS.includes(u.hostname.toLowerCase())) {
    throw new Error("Destination host is not allowed");
  }
  return u;
}

app.get("/", (_req, res) => res.type("text").send("Private link gateway is running."));

app.post("/create", (req, res) => {
  if (!safeEqual(req.get("x-admin-key") || "", ADMIN_KEY)) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  try {
    if (typeof req.body.url !== "string") throw new Error("Provide a URL");
    const target = allowedUrl(req.body.url);
    const payload = Buffer.from(JSON.stringify({
      url: target.href,
      exp: Date.now() + 10 * 60 * 1000
    })).toString("base64url");
    const token = `${payload}.${signature(payload)}`;
    return res.json({ link: `${BASE_URL}/go/${token}`, expires_in_seconds: 600 });
  } catch (e) {
    return res.status(400).json({ error: e.message || "Invalid URL" });
  }
});

app.get("/go/:token", (req, res) => {
  try {
    const parts = req.params.token.split(".");
    if (parts.length !== 2) throw new Error("Invalid link");
    const [payload, supplied] = parts;
    if (!safeEqual(signature(payload), supplied)) throw new Error("Invalid signature");
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!Number.isFinite(data.exp) || Date.now() > data.exp) {
      return res.status(410).type("text").send("This link has expired.");
    }
    const target = allowedUrl(data.url);
    return res.redirect(302, target.href);
  } catch {
    return res.status(400).type("text").send("Invalid or modified link.");
  }
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`Link gateway listening on port ${port}`));
