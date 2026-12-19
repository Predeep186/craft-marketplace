import crypto from "crypto";
import { Router, Request, Response } from "express";

const router = Router();

interface OtpRecord {
  otp: string;
  role: "BUYER" | "SELLER" | "ADMIN";
  name?: string;
  expiresAt: number;
}

const otpStore = new Map<string, OtpRecord>();
const SESSION_SECRET = process.env.JWT_SECRET || "craftfully_yours_pilot_secret_2026";
const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function normalizePhone(raw: unknown): string {
  const digits = String(raw || "").replace(/[^0-9]/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  return digits;
}

function normalizeRole(raw: unknown): "BUYER" | "SELLER" | "ADMIN" {
  const r = String(raw || "BUYER").toUpperCase();
  if (r === "SELLER" || r === "ADMIN") return r;
  return "BUYER";
}

function resolveUserId(phone: string, role: "BUYER" | "SELLER" | "ADMIN"): string {
  // Map pilot quick-test numbers to seeded IDs so existing orders/listings show up
  if (phone === "9876543210" && role === "BUYER") return "buyer_test_01";
  if (phone === "9876543211" && role === "SELLER") return "seller_test_01";
  if (phone === "9876543212" && role === "ADMIN") return "admin_test_01";
  return `${role.toLowerCase()}_${phone}`;
}

function signToken(payload: Record<string, unknown>): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (typeof parsed.exp === "number" && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

router.post("/request-otp", (req: Request, res: Response) => {
  const phone = normalizePhone(req.body?.phone);
  if (phone.length !== 10) {
    return res.status(400).json({ error: "Please enter a valid 10-digit Indian mobile number." });
  }

  const role = normalizeRole(req.body?.role);
  const name = req.body?.name ? String(req.body.name).trim() : undefined;
  const otp = String(Math.floor(100000 + Math.random() * 900000));

  otpStore.set(phone, {
    otp,
    role,
    name,
    expiresAt: Date.now() + OTP_TTL_MS,
  });

  console.log(`📱 [Craftfully Yours OTP] +91 ${phone} (${role}) -> ${otp} (valid 5m)`);

  const showDevOtp = process.env.NODE_ENV !== "production" || process.env.OTP_DEMO_MODE === "true";

  return res.json({
    ok: true,
    phone,
    expiresInSeconds: 300,
    message: `OTP sent to +91 ${phone}`,
    ...(showDevOtp ? { devOtp: otp } : {}),
  });
});

router.post("/verify-otp", (req: Request, res: Response) => {
  const phone = normalizePhone(req.body?.phone);
  const otp = String(req.body?.otp || "").trim();

  if (phone.length !== 10 || otp.length !== 6) {
    return res.status(400).json({ error: "Enter a 10-digit mobile number and 6-digit OTP." });
  }

  const record = otpStore.get(phone);
  if (!record) {
    return res.status(400).json({ error: "No active OTP found. Please request a new code." });
  }
  if (Date.now() > record.expiresAt) {
    otpStore.delete(phone);
    return res.status(400).json({ error: "OTP has expired. Please request a new code." });
  }
  if (record.otp !== otp) {
    return res.status(401).json({ error: "Incorrect OTP. Please double-check and try again." });
  }

  otpStore.delete(phone);

  const role = normalizeRole(req.body?.role || record.role);
  const name =
    String(req.body?.name || record.name || "").trim() ||
    (role === "SELLER"
      ? "Verified Artisan Studio"
      : role === "ADMIN"
      ? "Platform Admin"
      : `Shopper ${phone.slice(-4)}`);

  const user = {
    id: resolveUserId(phone, role),
    phone,
    name,
    role,
  };

  const token = signToken({
    ...user,
    iat: Date.now(),
    exp: Date.now() + TOKEN_TTL_MS,
  });

  return res.json({
    ok: true,
    token,
    user,
  });
});

router.get("/me", (req: Request, res: Response) => {
  const auth = String(req.headers.authorization || "");
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) {
    return res.status(401).json({ error: "Missing session token." });
  }
  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: "Session expired or invalid." });
  }
  return res.json({
    ok: true,
    user: {
      id: payload.id,
      phone: payload.phone,
      name: payload.name,
      role: payload.role,
    },
  });
});

export default router;
