import { Buffer } from "node:buffer";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const iconDir = resolve(rootDir, "assets/extension/icons");
const storeDir = resolve(rootDir, "assets/store");
const screenshotDir = resolve(storeDir, "screenshots");

await mkdir(iconDir, { recursive: true });
await mkdir(screenshotDir, { recursive: true });

await writeFile(resolve(iconDir, "icon-16.png"), createIcon(16));
await writeFile(resolve(iconDir, "icon-48.png"), createIcon(48));
await writeFile(resolve(iconDir, "icon-128.png"), createIcon(128));

await writeFile(resolve(storeDir, "small-promo-440x280.png"), createPromo(440, 280));
await writeFile(resolve(storeDir, "marquee-1400x560.png"), createPromo(1400, 560));
await writeFile(
  resolve(screenshotDir, "popup-1280x800.png"),
  createScreenshot(1280, 800, "popup")
);
await writeFile(
  resolve(screenshotDir, "options-1280x800.png"),
  createScreenshot(1280, 800, "options")
);
await writeFile(
  resolve(screenshotDir, "diagnostics-1280x800.png"),
  createScreenshot(1280, 800, "diagnostics")
);

console.log("Generated extension icons and Chrome Web Store listing assets.");

function createIcon(size) {
  const canvas = makeCanvas(size, size, [0, 0, 0, 0]);
  const inset = Math.round(size * 0.08);
  fillRoundedRect(canvas, inset, inset, size - inset * 2, size - inset * 2, Math.max(3, Math.round(size * 0.18)), [14, 94, 201, 255]);
  fillCircle(canvas, Math.round(size * 0.76), Math.round(size * 0.24), Math.max(2, Math.round(size * 0.12)), [255, 151, 59, 255]);
  fillRoundedRect(canvas, Math.round(size * 0.24), Math.round(size * 0.21), Math.round(size * 0.5), Math.round(size * 0.58), Math.max(2, Math.round(size * 0.07)), [250, 252, 255, 255]);
  fillRect(canvas, Math.round(size * 0.32), Math.round(size * 0.38), Math.round(size * 0.34), Math.max(1, Math.round(size * 0.06)), [14, 94, 201, 255]);
  fillRect(canvas, Math.round(size * 0.32), Math.round(size * 0.5), Math.round(size * 0.3), Math.max(1, Math.round(size * 0.06)), [255, 151, 59, 255]);
  fillRect(canvas, Math.round(size * 0.29), Math.round(size * 0.7), Math.round(size * 0.42), Math.max(1, Math.round(size * 0.08)), [11, 46, 102, 255]);
  return encodePng(canvas.width, canvas.height, canvas.data);
}

function createPromo(width, height) {
  const canvas = makeCanvas(width, height, [244, 248, 255, 255]);
  fillVerticalGradient(canvas, [244, 248, 255, 255], [223, 235, 255, 255]);
  fillCircle(canvas, Math.round(width * 0.17), Math.round(height * 0.22), Math.round(Math.min(width, height) * 0.18), [255, 224, 195, 255]);
  fillCircle(canvas, Math.round(width * 0.85), Math.round(height * 0.15), Math.round(Math.min(width, height) * 0.12), [210, 226, 255, 255]);
  fillRoundedRect(canvas, Math.round(width * 0.08), Math.round(height * 0.14), Math.round(width * 0.84), Math.round(height * 0.72), Math.round(Math.min(width, height) * 0.07), [255, 255, 255, 235]);
  fillRoundedRect(canvas, Math.round(width * 0.12), Math.round(height * 0.21), Math.round(width * 0.3), Math.round(height * 0.45), Math.round(Math.min(width, height) * 0.04), [14, 94, 201, 255]);
  fillRoundedRect(canvas, Math.round(width * 0.47), Math.round(height * 0.21), Math.round(width * 0.38), Math.round(height * 0.14), Math.round(Math.min(width, height) * 0.03), [226, 236, 255, 255]);
  fillRoundedRect(canvas, Math.round(width * 0.47), Math.round(height * 0.4), Math.round(width * 0.38), Math.round(height * 0.14), Math.round(Math.min(width, height) * 0.03), [255, 236, 219, 255]);
  fillRoundedRect(canvas, Math.round(width * 0.47), Math.round(height * 0.59), Math.round(width * 0.24), Math.round(height * 0.12), Math.round(Math.min(width, height) * 0.03), [226, 236, 255, 255]);
  fillRoundedRect(canvas, Math.round(width * 0.74), Math.round(height * 0.59), Math.round(width * 0.11), Math.round(height * 0.12), Math.round(Math.min(width, height) * 0.03), [255, 151, 59, 255]);
  return encodePng(canvas.width, canvas.height, canvas.data);
}

function createScreenshot(width, height, variant) {
  const canvas = makeCanvas(width, height, [248, 245, 239, 255]);
  const top = variant === "popup" ? [240, 247, 255, 255] : variant === "options" ? [255, 246, 235, 255] : [242, 247, 243, 255];
  const bottom = variant === "popup" ? [219, 233, 255, 255] : variant === "options" ? [255, 228, 205, 255] : [223, 235, 228, 255];
  fillVerticalGradient(canvas, top, bottom);

  const shellX = Math.round(width * 0.08);
  const shellY = Math.round(height * 0.08);
  const shellW = Math.round(width * 0.84);
  const shellH = Math.round(height * 0.84);
  fillRoundedRect(canvas, shellX, shellY, shellW, shellH, 28, [255, 255, 255, 235]);

  fillRoundedRect(canvas, shellX + 32, shellY + 28, shellW - 64, 120, 24, [255, 255, 255, 245]);
  fillRoundedRect(canvas, shellX + 32, shellY + 176, shellW - 64, variant === "diagnostics" ? 420 : 300, 24, [255, 255, 255, 245]);
  fillRoundedRect(canvas, shellX + 32, shellY + shellH - 180, shellW - 64, 120, 24, [17, 26, 46, 255]);

  if (variant === "popup") {
    fillRoundedRect(canvas, shellX + 64, shellY + 220, 250, 180, 20, [14, 94, 201, 255]);
    fillRoundedRect(canvas, shellX + 344, shellY + 220, 370, 48, 14, [236, 243, 255, 255]);
    fillRoundedRect(canvas, shellX + 344, shellY + 290, 370, 48, 14, [236, 243, 255, 255]);
    fillRoundedRect(canvas, shellX + 344, shellY + 360, 370, 48, 14, [255, 241, 227, 255]);
    fillRoundedRect(canvas, shellX + 744, shellY + 220, 180, 188, 20, [255, 151, 59, 255]);
  } else if (variant === "options") {
    fillRoundedRect(canvas, shellX + 64, shellY + 220, shellW - 128, 86, 18, [255, 241, 227, 255]);
    fillRoundedRect(canvas, shellX + 64, shellY + 336, shellW - 128, 86, 18, [236, 243, 255, 255]);
    fillRoundedRect(canvas, shellX + 64, shellY + 452, shellW - 128, 86, 18, [236, 243, 255, 255]);
  } else {
    fillRoundedRect(canvas, shellX + 64, shellY + 220, shellW - 128, 260, 20, [241, 247, 243, 255]);
    fillRoundedRect(canvas, shellX + 64, shellY + 510, shellW - 128, 130, 20, [255, 245, 232, 255]);
  }

  return encodePng(canvas.width, canvas.height, canvas.data);
}

function makeCanvas(width, height, color) {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      setPixel(data, width, x, y, color);
    }
  }
  return { width, height, data };
}

function fillVerticalGradient(canvas, top, bottom) {
  for (let y = 0; y < canvas.height; y += 1) {
    const t = y / Math.max(1, canvas.height - 1);
    const color = top.map((value, index) => Math.round(value + (bottom[index] - value) * t));
    for (let x = 0; x < canvas.width; x += 1) {
      setPixel(canvas.data, canvas.width, x, y, color);
    }
  }
}

function fillRect(canvas, x, y, width, height, color) {
  for (let py = y; py < y + height; py += 1) {
    for (let px = x; px < x + width; px += 1) {
      if (px >= 0 && py >= 0 && px < canvas.width && py < canvas.height) {
        setPixel(canvas.data, canvas.width, px, py, color);
      }
    }
  }
}

function fillRoundedRect(canvas, x, y, width, height, radius, color) {
  const r = Math.min(radius, Math.floor(width / 2), Math.floor(height / 2));
  for (let py = y; py < y + height; py += 1) {
    for (let px = x; px < x + width; px += 1) {
      const dx = px < x + r ? x + r - px : px >= x + width - r ? px - (x + width - r - 1) : 0;
      const dy = py < y + r ? y + r - py : py >= y + height - r ? py - (y + height - r - 1) : 0;
      if (dx * dx + dy * dy <= r * r) {
        if (px >= 0 && py >= 0 && px < canvas.width && py < canvas.height) {
          setPixel(canvas.data, canvas.width, px, py, color);
        }
      }
    }
  }
}

function fillCircle(canvas, cx, cy, radius, color) {
  for (let py = cy - radius; py <= cy + radius; py += 1) {
    for (let px = cx - radius; px <= cx + radius; px += 1) {
      const dx = px - cx;
      const dy = py - cy;
      if (dx * dx + dy * dy <= radius * radius) {
        if (px >= 0 && py >= 0 && px < canvas.width && py < canvas.height) {
          setPixel(canvas.data, canvas.width, px, py, color);
        }
      }
    }
  }
}

function setPixel(data, width, x, y, color) {
  const index = (y * width + x) * 4;
  data[index] = color[0];
  data[index + 1] = color[1];
  data[index + 2] = color[2];
  data[index + 3] = color[3];
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgba.subarray(y * stride, (y + 1) * stride)).copy(raw, y * (stride + 1) + 1);
  }
  const idat = deflateSync(raw);

  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", idat),
    makeChunk("IEND", Buffer.alloc(0))
  ]);
}

function makeChunk(type, data) {
  const typeBuffer = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      const mask = -(crc & 1);
      crc = (crc >>> 1) ^ (0xedb88320 & mask);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}
