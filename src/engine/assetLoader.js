import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

/**
 * Pipeline opsional untuk memuat model 3D .glb terkompresi Draco dari folder `public/models/`.
 * Jika file .glb belum ditambahkan user, otomatis fallback ke model prosedural bawaan tanpa error.
 */
const dracoLoader = new DRACOLoader();
// Menggunakan decoder CDN resmi Google Draco (bebas watermark & ringan)
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

export async function tryLoadGlbModel(relativePath, { scale = 1, castShadow = true } = {}) {
  try {
    const res = await fetch(relativePath, { method: 'HEAD' });
    if (!res.ok) return null;
    const gltf = await gltfLoader.loadAsync(relativePath);
    const root = gltf.scene;
    root.scale.setScalar(scale);
    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = castShadow;
        obj.receiveShadow = true;
      }
    });
    return { scene: root, animations: gltf.animations || [] };
  } catch {
    return null;
  }
}

export async function tryLoadOptionalAudio(relativePath) {
  try {
    const res = await fetch(relativePath, { method: 'HEAD' });
    if (!res.ok) return null;
    const audio = new Audio(relativePath);
    audio.preload = 'auto';
    return audio;
  } catch {
    return null;
  }
}
