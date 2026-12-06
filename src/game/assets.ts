import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

/**
 * Optional external .glb model paths (drop realistic .glb files in /public/models/
 * to automatically replace the fallback procedural PBR assemblies).
 */
const BASE = import.meta.env.BASE_URL || '/';

export const EXTERNAL_GLB_PATHS = {
  weapon: `${BASE}models/tactical_carbine.glb`,
  guard: `${BASE}models/sentinel_guard.glb`,
  sniper: `${BASE}models/sniper_turret.glb`,
  warden: `${BASE}models/warden_boss.glb`,
} as const;

export type GlbAssetKey = keyof typeof EXTERNAL_GLB_PATHS;

export interface CachedGlbAsset {
  scene: THREE.Object3D;
  animations: THREE.AnimationClip[];
}

export class GlbAssetRegistry {
  private loader = new GLTFLoader();
  private cache = new Map<GlbAssetKey, CachedGlbAsset | null>();
  private inflight = new Map<GlbAssetKey, Promise<CachedGlbAsset | null>>();

  public async preloadAll(): Promise<void> {
    const keys: GlbAssetKey[] = ['weapon', 'guard', 'sniper', 'warden'];
    await Promise.all(keys.map((k) => this.load(k)));
  }

  public getCached(key: GlbAssetKey): CachedGlbAsset | null {
    return this.cache.get(key) ?? null;
  }

  public async load(key: GlbAssetKey): Promise<CachedGlbAsset | null> {
    if (this.cache.has(key)) {
      return this.cache.get(key) ?? null;
    }
    if (this.inflight.has(key)) {
      return this.inflight.get(key)!;
    }

    const url = EXTERNAL_GLB_PATHS[key];
    const promise = (async (): Promise<CachedGlbAsset | null> => {
      try {
        // Probe with fetch first so Vite SPA fallback (HTML 200) isn't fed to GLTFLoader
        const res = await fetch(url, { method: 'GET' });
        if (!res.ok) {
          this.cache.set(key, null);
          return null;
        }
        const contentType = res.headers.get('content-type') || '';
        const buf = await res.arrayBuffer();
        // Verify glTF binary magic header "glTF" (0x46546C67)
        if (buf.byteLength < 12 || contentType.includes('text/html')) {
          this.cache.set(key, null);
          return null;
        }
        const header = new DataView(buf).getUint32(0, true);
        if (header !== 0x46546c67) {
          this.cache.set(key, null);
          return null;
        }

        const gltf = await new Promise<GLTF>((resolve, reject) => {
          this.loader.parse(buf, '', resolve, reject);
        });

        gltf.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const mat of mats) {
              if (mat && 'envMapIntensity' in mat) {
                (mat as THREE.MeshStandardMaterial).envMapIntensity = 1.25;
              }
            }
          }
        });

        // Optimize clips once on load
        for (const clip of gltf.animations) {
          clip.optimize();
        }

        const asset: CachedGlbAsset = {
          scene: gltf.scene,
          animations: gltf.animations,
        };
        this.cache.set(key, asset);
        return asset;
      } catch {
        this.cache.set(key, null);
        return null;
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, promise);
    return promise;
  }

  public instantiate(key: GlbAssetKey): {
    object: THREE.Object3D;
    animations: THREE.AnimationClip[];
  } | null {
    const cached = this.cache.get(key);
    if (!cached) return null;
    // SkeletonUtils.clone preserves bone bindings across cloned instances while sharing geometries/materials
    const cloned = SkeletonUtils.clone(cached.scene);
    return {
      object: cloned,
      animations: cached.animations,
    };
  }
}

export function findAnimationClip(
  clips: THREE.AnimationClip[],
  patterns: string[],
): THREE.AnimationClip | null {
  for (const p of patterns) {
    const lower = p.toLowerCase();
    const match = clips.find((c) => c.name.toLowerCase().includes(lower));
    if (match) return match;
  }
  return clips[0] ?? null;
}
