import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import { generateSystemPrompt } from "@openuidev/lang-core";
import { promptOptions } from "./prompt.mjs";
import fsx from "node:fs";

// tiny .env loader (no dependency)
try {
  const envPath = path.join(path.dirname(fileURLToPath(import.meta.url)), "../.env");
  for (const line of fsx.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
  }
} catch {}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const spec = JSON.parse(fs.readFileSync(path.join(__dirname, "../src/generated/spec.json"), "utf8"));
const { promptOptions: _ignored, ...librarySpec } = spec;
const SYSTEM = generateSystemPrompt({ library: librarySpec, promptOptions });

const MODEL_BASE_URL = process.env.MODEL_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const MODEL_NAME = process.env.MODEL_NAME || "gemini-3.5-flash-lite";
const MODEL_API_KEY = process.env.MODEL_API_KEY || "";

const app = express();
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true, promptChars: SYSTEM.length, model: MODEL_NAME }));

app.post("/api/split", async (req, res) => {
  const bill = String(req.body?.bill ?? "").slice(0, 4000);
  if (!bill.trim()) return res.status(400).json({ error: "Paste the bill first." });

  const messages = [
    { role: "system", content: SYSTEM },
    { role: "user", content: bill },
  ];

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  try {
    const upstream = await fetch(MODEL_BASE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(MODEL_API_KEY ? { Authorization: `Bearer ${MODEL_API_KEY}` } : {}),
      },
      body: JSON.stringify({ model: MODEL_NAME, messages, stream: true, temperature: 0.2 }),
    });

    if (!upstream.ok || !upstream.body) {
      const text = await upstream.text().catch(() => "");
      res.write(`\n# upstream ${upstream.status}: ${text.slice(0, 300)}\n`);
      return res.end();
    }

    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const data = trimmed.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        try {
          const json = JSON.parse(data);
          const delta = json.choices?.[0]?.delta?.content ?? json.choices?.[0]?.message?.content ?? "";
          if (delta) res.write(delta);
        } catch {
          /* keep-alive or partial frame */
        }
      }
    }
    res.end();
  } catch (err) {
    res.write(`\n# error: ${err?.message ?? err}\n`);
    res.end();
  }
});

const dist = path.join(__dirname, "../dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

const port = process.env.PORT || 8787;
app.listen(port, () => console.log(`Split Karo server on http://localhost:${port} (prompt ${SYSTEM.length} chars)`));
