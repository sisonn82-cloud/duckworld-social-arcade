import * as THREE from "three";

const cache = new Map<string, THREE.CanvasTexture>();

function make(key: string, width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  cache.set(key, texture);
  return texture;
}

function eye(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 1.25, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A face drawn on a transparent 256x160 strip that wraps the front of the head. */
export function faceTexture(style: string): THREE.CanvasTexture {
  return make(`face:${style}`, 256, 160, (ctx) => {
    ctx.fillStyle = "#1b1b1f";
    ctx.strokeStyle = "#1b1b1f";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    const lx = 92;
    const rx = 164;
    const ey = 62;
    if (style === "cool") {
      ctx.beginPath();
      ctx.roundRect(60, 44, 62, 36, 10);
      ctx.roundRect(134, 44, 62, 36, 10);
      ctx.fill();
      ctx.fillRect(118, 54, 20, 8);
      ctx.beginPath();
      ctx.arc(128, 96, 26, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      return;
    }
    if (style === "wink") {
      eye(ctx, lx, ey, 9);
      ctx.beginPath();
      ctx.moveTo(rx - 12, ey);
      ctx.quadraticCurveTo(rx, ey - 10, rx + 12, ey);
      ctx.stroke();
    } else if (style === "surprised") {
      eye(ctx, lx, ey, 11);
      eye(ctx, rx, ey, 11);
    } else {
      eye(ctx, lx, ey, 9);
      eye(ctx, rx, ey, 9);
    }
    if (style === "angry") {
      ctx.beginPath();
      ctx.moveTo(lx - 16, ey - 26);
      ctx.lineTo(lx + 12, ey - 14);
      ctx.moveTo(rx + 16, ey - 26);
      ctx.lineTo(rx - 12, ey - 14);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(128, 132, 26, 1.2 * Math.PI, 1.8 * Math.PI);
      ctx.stroke();
      return;
    }
    if (style === "surprised") {
      ctx.beginPath();
      ctx.ellipse(128, 112, 11, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (style === "happy") {
      ctx.beginPath();
      ctx.moveTo(92, 96);
      ctx.quadraticCurveTo(128, 150, 164, 96);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(104, 98, 48, 9);
      return;
    }
    ctx.beginPath();
    ctx.arc(128, 86, 34, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  });
}

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, outer: number, inner: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  ctx.closePath();
  ctx.fill();
}

/** A shirt print on a transparent 256x256 square; null for a plain shirt. */
export function shirtTexture(style: string): THREE.CanvasTexture | null {
  if (style === "plain") return null;
  return make(`shirt:${style}`, 256, 256, (ctx) => {
    if (style === "stripes") {
      ctx.fillStyle = "#ffffff";
      for (let y = 20; y < 256; y += 56) ctx.fillRect(0, y, 256, 26);
    } else if (style === "duck") {
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 84px 'Baloo 2', 'Arial Black', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("duck", 128, 120);
    } else if (style === "star") {
      ctx.fillStyle = "#f6c21c";
      star(ctx, 128, 122, 78, 34);
    } else if (style === "heart") {
      ctx.fillStyle = "#e0218a";
      ctx.beginPath();
      ctx.moveTo(128, 196);
      ctx.bezierCurveTo(20, 120, 60, 40, 128, 92);
      ctx.bezierCurveTo(196, 40, 236, 120, 128, 196);
      ctx.fill();
    } else if (style === "suit") {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(78, 0);
      ctx.lineTo(178, 0);
      ctx.lineTo(128, 150);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#c4281b";
      ctx.beginPath();
      ctx.moveTo(114, 14);
      ctx.lineTo(142, 14);
      ctx.lineTo(136, 40);
      ctx.lineTo(146, 120);
      ctx.lineTo(128, 142);
      ctx.lineTo(110, 120);
      ctx.lineTo(120, 40);
      ctx.closePath();
      ctx.fill();
    }
  });
}

/** Green brick baseplate with studs, tiled across the ground. */
export function groundTexture(base: string, stud: string): THREE.CanvasTexture {
  const texture = make(`ground:${base}:${stud}`, 256, 256, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i += 1) {
      const x = (i * 97) % 256;
      const y = (i * 57 + ((i * i) % 31)) % 256;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
      ctx.fillRect(x, y, 3, 3);
    }
    for (let gx = 0; gx < 4; gx += 1) {
      for (let gy = 0; gy < 4; gy += 1) {
        const cx = gx * 64 + 32;
        const cy = gy * 64 + 32;
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        ctx.beginPath();
        ctx.arc(cx + 3, cy + 4, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = stud;
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 15, 1.1 * Math.PI, 1.7 * Math.PI);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = "rgba(0,0,0,0.12)";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 256, 256);
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}
