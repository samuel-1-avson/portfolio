// Redraws the stills in public/art from the live WebGL scenes, so a poster always
// matches the first frame of the canvas that replaces it.
// usage: npm run dev, then: node scripts/capture-art.mjs [http://localhost:3000]
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const origin = process.argv[2] ?? "http://localhost:3000";
const out = fileURLToPath(new URL("../public/art/", import.meta.url));
const browser = process.env.CHROME_PATH ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const port = 9300 + Math.floor(Math.random() * 400);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// `host` is the box around the canvas. The models are taken at the aspect ratio
// where their camera distance stops depending on the width.
const MODEL = { width: 640, aspect: 1.09, output: 760 };
const jobs = [
  ...["knot", "orbit", "terrain"].map((mode, index) => ({ name: `field-${mode}`, path: "/", host: ".field-hero", button: [".field-mode", index], width: 640, aspect: 1, output: 860 })),
  ...["bitmomo", "proxyhubb", "ciphervault", "creg", "neurobench"].map((slug) => ({ name: slug, path: `/work/${slug}`, host: "figure.inverted .field", ...MODEL })),
  { name: "horizon", path: "/", host: ".field-horizon", width: 1600, aspect: 4, output: 1600 },
];

const child = spawn(browser, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "capture-art-"))}`, "--no-first-run", "--disable-extensions", "--enable-unsafe-swiftshader", "--window-size=1640,1100", "about:blank"], { stdio: "ignore" });

async function connect() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((item) => item.type === "page");
      if (page) return new WebSocket(page.webSocketDebuggerUrl);
    } catch {
      // The browser is still starting.
    }
    await sleep(250);
  }
  throw new Error("The browser did not start; set CHROME_PATH.");
}

try {
  const socket = await connect();
  await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
  let id = 0;
  const waiting = new Map();
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    waiting.get(message.id)?.(message);
    waiting.delete(message.id);
  });
  const send = (method, params = {}) => new Promise((resolve) => {
    id += 1;
    waiting.set(id, resolve);
    socket.send(JSON.stringify({ id, method, params }));
  });
  const run = async (expression) => {
    const { result } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };

  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1640, height: 1100, deviceScaleFactor: 2, mobile: false });
  mkdirSync(out, { recursive: true });

  for (const job of jobs) {
    await send("Page.navigate", { url: origin + job.path });
    let shots = null;
    for (let attempt = 0; attempt < 80 && !shots; attempt += 1) {
      await sleep(500);
      // With no animation frames the scene stays on its opening frame. Changing the
      // theme makes it draw again, and the pixels are read back in the same task.
      shots = await run(`(async () => {
        const host = document.querySelector(${JSON.stringify(job.host)});
        if (document.readyState !== "complete" || !host) return null;
        window.requestAnimationFrame = () => 0;
        host.style.cssText = "width:${job.width}px;height:${Math.round(job.width / job.aspect)}px;aspect-ratio:auto";
        host.scrollIntoView({ block: "center", behavior: "instant" });
        ${job.button ? `document.querySelectorAll("${job.button[0]}")[${job.button[1]}].click();` : ""}
        window.dispatchEvent(new PointerEvent("pointermove"));
        if (host.dataset.ready === undefined) return null;
        await new Promise((resolve) => setTimeout(resolve, 400));
        const canvas = host.querySelector("canvas");
        const read = async (theme) => {
          document.documentElement.dataset.theme = theme === "light" ? "dark" : "light";
          await Promise.resolve();
          document.documentElement.dataset.theme = theme;
          await Promise.resolve();
          await Promise.resolve();
          return canvas.toDataURL("image/png");
        };
        const inverted = Boolean(host.closest(".inverted"));
        const light = await read(inverted ? "dark" : "light");
        const dark = await read(inverted ? "light" : "dark");
        return { light, dark };
      })()`).catch((error) => {
        if (attempt > 70) throw error;
        return null;
      });
    }
    if (!shots) throw new Error(`${job.name}: the scene never became ready`);
    for (const [suffix, url] of [["", shots.light], ["-dark", shots.dark]]) {
      const png = Buffer.from(url.split(",")[1], "base64");
      const image = await sharp(png).resize({ width: job.output }).webp({ quality: 40, alphaQuality: 45, effort: 6 }).toBuffer();
      writeFileSync(join(out, `${job.name}${suffix}.webp`), image);
      console.log(`${job.name}${suffix}.webp`, `${(image.length / 1024).toFixed(1)} KB`);
    }
  }
  await Promise.race([send("Browser.close"), sleep(2000)]);
} finally {
  child.kill();
}
process.exit(0);
