import { Texture } from 'three';
import { useLoadingStore } from '../store/useLoadingStore';

/**
 * Decoding happens off the main thread (createImageBitmap), so big JPGs do not
 * freeze the UI. The bitmap is flipped here because WebGL ignores
 * UNPACK_FLIP_Y for ImageBitmaps; the texture therefore uses flipY = false.
 */
const DECODE_OPTIONS: ImageBitmapOptions = {
  imageOrientation: 'flipY',
  premultiplyAlpha: 'none',
  colorSpaceConversion: 'none',
};

/** Only report download progress when it moved at least this much. */
const PROGRESS_REPORT_STEP = 0.005;

const decodeTexture = async (blob: Blob): Promise<Texture> => {
  try {
    const bitmap = await createImageBitmap(blob, DECODE_OPTIONS);
    const texture = new Texture(bitmap);
    texture.flipY = false;
    texture.needsUpdate = true;
    return texture;
  } catch {
    // Browsers without ImageBitmap options: decode() is still asynchronous.
    const image = new Image();
    image.src = URL.createObjectURL(blob);
    await image.decode();
    const texture = new Texture(image);
    texture.needsUpdate = true;
    return texture;
  }
};

/**
 * Downloads and decodes every texture of the scene once, and reports the
 * real byte progress to the loading store.
 */
class TextureCache {
  private textures = new Map<string, Promise<Texture | null>>();
  private bytes = new Map<string, { loaded: number; total: number }>();
  private lastReported = 0;

  /** Same promise for the same URL, so it can be passed to React's `use`. */
  load(url: string) {
    let texture = this.textures.get(url);
    if (!texture) {
      texture = this.fetchTexture(url);
      this.textures.set(url, texture);
    }
    return texture;
  }

  preload(urls: string[]) {
    return Promise.all(urls.map((url) => this.load(url)));
  }

  private async fetchTexture(url: string) {
    try {
      return await decodeTexture(await this.download(url));
    } catch (error) {
      // A missing texture must not break the whole scene.
      console.warn(`Texture could not be loaded: ${url}`, error);
      this.reportBytes(url, 1, 1);
      return null;
    }
  }

  private async download(url: string) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const total = Number(response.headers.get('content-length')) || 0;
    if (!response.body || total === 0) {
      const blob = await response.blob();
      this.reportBytes(url, blob.size, blob.size);
      return blob;
    }

    const reader = response.body.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let loaded = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.byteLength;
      this.reportBytes(url, loaded, total);
    }
    this.reportBytes(url, total, total);

    return new Blob(chunks, {
      type: response.headers.get('content-type') ?? '',
    });
  }

  private reportBytes(url: string, loaded: number, total: number) {
    this.bytes.set(url, { loaded: Math.min(loaded, total), total });

    let loadedSum = 0;
    let totalSum = 0;
    for (const entry of this.bytes.values()) {
      loadedSum += entry.loaded;
      totalSum += entry.total;
    }
    // Files whose headers have not arrived yet count as not started.
    const started = this.bytes.size / Math.max(this.textures.size, 1);
    const progress = totalSum > 0 ? (loadedSum / totalSum) * started : 0;

    if (progress - this.lastReported < PROGRESS_REPORT_STEP && progress < 1) {
      return;
    }
    this.lastReported = progress;
    useLoadingStore.getState().setStageProgress('download', progress);
  }
}

export const textureCache = new TextureCache();
