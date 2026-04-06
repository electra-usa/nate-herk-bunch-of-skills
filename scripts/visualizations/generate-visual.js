#!/usr/bin/env node
/**
 * Generate a visualization using KIE AI's Nano Banana Pro model.
 *
 * Usage:
 *   node generate-visual.js "<prompt>" "<output_path>" "<aspect_ratio>" [--input <file1> <file2> ...]
 *
 * Environment:
 *   KIE_API_KEY in .env (project root)
 */

const fs = require("fs");
const path = require("path");
const https = require("https");

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------
const API_BASE = "https://api.kie.ai/api/v1";
const MODEL = "nano-banana-pro";
const POLL_INTERVAL_MS = 5000;
const MAX_POLLS = 120; // 10 minutes max

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function loadEnv() {
  const envPath = path.resolve(__dirname, "../../.env");
  if (!fs.existsSync(envPath)) {
    console.error("ERROR: .env file not found at", envPath);
    process.exit(1);
  }
  const content = fs.readFileSync(envPath, "utf-8");
  const vars = {};
  for (const line of content.split("\n")) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)\s*=\s*"?([^"\s\n]+)"?/);
    if (m) vars[m[1]] = m[2];
  }
  return vars;
}

function loadApiKey(envVars) {
  const key = envVars.KIE_API_KEY || envVars.KIE_AI_API_KEY;
  if (!key) {
    console.error("ERROR: KIE_API_KEY not found in .env");
    process.exit(1);
  }
  return key;
}

function resolveInputUrl(filePath, envVars) {
  // Map local file path to a URL via .env convention:
  // assets/Claude.png → CLAUDE_URL
  const base = path.basename(filePath, path.extname(filePath));
  const envKey = base.toUpperCase().replace(/[^A-Z0-9]/g, "_") + "_URL";
  return { envKey, url: envVars[envKey] || null };
}

function httpsRequest(url, options, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, data });
        }
      });
    });
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const protocol = url.startsWith("https") ? https : require("http");
    protocol.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        file.close();
        fs.unlinkSync(dest);
        return downloadFile(res.headers.location, dest).then(resolve).catch(reject);
      }
      res.pipe(file);
      file.on("finish", () => { file.close(); resolve(); });
    }).on("error", (err) => { fs.unlinkSync(dest); reject(err); });
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ---------------------------------------------------------------------------
// API calls
// ---------------------------------------------------------------------------

async function createTask(apiKey, prompt, aspectRatio, imageUrls) {
  const payload = JSON.stringify({
    model: MODEL,
    input: {
      prompt,
      aspect_ratio: aspectRatio || "16:9",
      resolution: "1K",
      output_format: "png",
      ...(imageUrls && imageUrls.length ? { image_input: imageUrls } : {}),
    },
  });

  const url = new URL(`${API_BASE}/jobs/createTask`);
  const res = await httpsRequest(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
  }, payload);

  if (res.data?.code !== 200) {
    console.error("Task creation failed:", JSON.stringify(res.data, null, 2));
    process.exit(1);
  }
  return res.data.data.taskId;
}

async function pollTask(apiKey, taskId) {
  for (let i = 0; i < MAX_POLLS; i++) {
    const url = new URL(`${API_BASE}/jobs/recordInfo?taskId=${taskId}`);
    const res = await httpsRequest(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${apiKey}` },
    });

    const record = res.data?.data;
    if (!record) {
      console.log(`  Poll ${i + 1}: waiting...`);
      await sleep(POLL_INTERVAL_MS);
      continue;
    }

    const state = record.state || record.status || record.taskStatus;

    if (state === "success" || state === "completed") {
      // Image URL lives in resultJson.resultUrls[]
      let imageUrl;
      if (record.resultJson) {
        try {
          const result = typeof record.resultJson === "string"
            ? JSON.parse(record.resultJson)
            : record.resultJson;
          imageUrl = result.resultUrls?.[0] || result.url;
        } catch { /* fall through */ }
      }
      imageUrl = imageUrl || record.output?.image_url || record.imageUrl || record.output?.url;
      if (imageUrl) return imageUrl;
    }

    if (state === "failed" || state === "error") {
      console.error("Task failed:", JSON.stringify(record, null, 2));
      process.exit(1);
    }

    console.log(`  Poll ${i + 1}: state=${state || "processing"}...`);
    await sleep(POLL_INTERVAL_MS);
  }
  console.error("Timed out waiting for task completion");
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const args = process.argv.slice(2);

  if (args.length < 2) {
    console.error("Usage: node generate-visual.js <prompt> <output_path> [aspect_ratio] [--input file1 file2 ...]");
    process.exit(1);
  }

  const prompt = args[0];
  const outputPath = args[1];
  const aspectRatio = args[2] && !args[2].startsWith("--") ? args[2] : "16:9";

  // Ensure output directory exists
  const outDir = path.dirname(outputPath);
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const envVars = loadEnv();
  const apiKey = loadApiKey(envVars);

  // Parse --input files and resolve to URLs via .env mappings
  const imageUrls = [];
  const inputIdx = args.indexOf("--input");
  if (inputIdx !== -1) {
    const inputFiles = args.slice(inputIdx + 1);
    for (const f of inputFiles) {
      if (f.startsWith("http")) {
        imageUrls.push(f);
      } else {
        const { envKey, url } = resolveInputUrl(f, envVars);
        if (url) {
          imageUrls.push(url);
          console.log(`  Input: ${f} → ${url}`);
        } else {
          console.warn(`WARNING: No URL mapping for "${f}" in .env (need ${envKey}). Skipping.`);
        }
      }
    }
  }

  console.log("Creating image generation task...");
  console.log(`  Model: ${MODEL}`);
  console.log(`  Aspect ratio: ${aspectRatio}`);
  console.log(`  Output: ${outputPath}`);

  if (imageUrls.length) {
    console.log(`  Reference images: ${imageUrls.length}`);
  }

  const taskId = await createTask(apiKey, prompt, aspectRatio, imageUrls);
  console.log(`  Task ID: ${taskId}`);
  console.log("Polling for completion...");

  const imageUrl = await pollTask(apiKey, taskId);
  console.log(`  Image URL: ${imageUrl}`);
  console.log("Downloading...");

  await downloadFile(imageUrl, outputPath);
  console.log(`Done! Saved to: ${outputPath}`);
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
