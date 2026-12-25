import type { AssetStore } from './types';

interface SpriteManifestEntry {
  src: string;
  fw: number;
  fh: number;
  count: number;
}

interface BgManifestEntry {
  src: string;
  w: number;
  h: number;
}

const SPRITE_MANIFEST: Record<string, SpriteManifestEntry> = {
  billy:    { src: './assets/spr_billy.png',    fw: 72, fh: 68, count: 12 },
  jimmy:    { src: './assets/spr_jimmy.png',    fw: 72, fh: 68, count: 12 },
  williams: { src: './assets/spr_williams.png', fw: 72, fh: 68, count: 12 },
  roper:    { src: './assets/spr_roper.png',    fw: 72, fh: 68, count: 12 },
  chin:     { src: './assets/spr_chin.png',     fw: 72, fh: 68, count: 12 },
  illusion: { src: './assets/spr_illusion.png', fw: 72, fh: 68, count: 12 },
  linda:    { src: './assets/spr_linda.png',    fw: 72, fh: 64, count: 8 },
  burnov:   { src: './assets/spr_burnov.png',   fw: 84, fh: 78, count: 8 },
  abore:    { src: './assets/spr_abore.png',    fw: 84, fh: 78, count: 8 },
  ninja:    { src: './assets/spr_ninja.png',    fw: 76, fh: 66, count: 8 },
  shadow:   { src: './assets/spr_shadow.png',   fw: 76, fh: 66, count: 8 },
  shadow2:  { src: './assets/spr_shadow2.png',  fw: 76, fh: 66, count: 8 }
};

const BG_MANIFEST: Record<string, BgManifestEntry> = {
  title:    { src: './assets/bg_title.jpg',    w: 426, h: 240 },
  turf:     { src: './assets/bg_turf.jpg',     w: 426, h: 200 },
  heliport: { src: './assets/bg_heliport.jpg', w: 426, h: 200 },
  chopper:  { src: './assets/bg_chopper.jpg',  w: 426, h: 200 },
  traproom: { src: './assets/bg_traproom.jpg', w: 426, h: 200 },
  sanctum:  { src: './assets/bg_sanctum.jpg',  w: 426, h: 200 }
};

export const IMAGES: AssetStore = {
  sprites: {},
  bgs: {},
  loaded: 0,
  total: 0
};

function makeWhiteSilhouette(img: HTMLImageElement): HTMLCanvasElement {
  const oc = document.createElement('canvas');
  oc.width = img.width;
  oc.height = img.height;
  const octx = oc.getContext('2d');
  if (!octx) return oc;
  octx.drawImage(img, 0, 0);
  octx.globalCompositeOperation = 'source-atop';
  octx.fillStyle = '#ffffff';
  octx.fillRect(0, 0, oc.width, oc.height);
  return oc;
}

export function loadAllAssets(onReady: () => void): void {
  const spriteEntries = Object.entries(SPRITE_MANIFEST);
  const bgEntries = Object.entries(BG_MANIFEST);
  IMAGES.total = spriteEntries.length + bgEntries.length;
  IMAGES.loaded = 0;

  const doneOne = () => {
    IMAGES.loaded++;
    if (IMAGES.loaded >= IMAGES.total) onReady();
  };

  for (const [key, meta] of spriteEntries) {
    const img = new Image();
    img.onload = () => {
      IMAGES.sprites[key] = {
        img,
        flashImg: makeWhiteSilhouette(img),
        fw: meta.fw,
        fh: meta.fh,
        count: meta.count
      };
      doneOne();
    };
    img.onerror = doneOne;
    img.src = meta.src;
  }

  for (const [key, meta] of bgEntries) {
    const img = new Image();
    img.onload = () => {
      IMAGES.bgs[key] = { img, w: meta.w, h: meta.h };
      doneOne();
    };
    img.onerror = doneOne;
    img.src = meta.src;
  }
}
