import { CachedPointCloud, getCachedPointCloud, setCachedPointCloud } from './cacheDb';
import type { WorkerRequest, WorkerResponse } from '../workers/geometryWorker';

let workerInstance: Worker | null = null;
let nextRequestId = 1;
const pendingCallbacks = new Map<number, (data: CachedPointCloud) => void>();
const memoryCache = new Map<string, CachedPointCloud>();

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  if (!workerInstance) {
    workerInstance = new Worker(
      new URL('../workers/geometryWorker.ts', import.meta.url),
      { type: 'module' }
    );
    workerInstance.onmessage = (ev: MessageEvent<WorkerResponse>) => {
      const { id, positions, colors, sizes, extraLines } = ev.data;
      const cb = pendingCallbacks.get(id);
      if (cb) {
        pendingCallbacks.delete(id);
        cb({ positions, colors, sizes, extraLines });
      }
    };
  }
  return workerInstance;
}

export async function requestPointCloudDataset(params: {
  task: WorkerRequest['task'];
  count: number;
  orbitalType?: '1s' | '2p' | '3d' | '5f';
  seed?: number;
}): Promise<CachedPointCloud> {
  const cacheKey = `${params.task}:${params.orbitalType ?? 'std'}:${params.count}:${params.seed ?? 42}`;

  const mem = memoryCache.get(cacheKey);
  if (mem) return mem;

  const idb = await getCachedPointCloud(cacheKey);
  if (idb && idb.positions?.length === params.count * 3) {
    memoryCache.set(cacheKey, idb);
    return idb;
  }

  const worker = getWorker();
  if (!worker) {
    const empty = {
      positions: new Float32Array(0),
      colors: new Float32Array(0),
      sizes: new Float32Array(0),
    };
    return empty;
  }

  const result = await new Promise<CachedPointCloud>((resolve) => {
    const id = nextRequestId++;
    pendingCallbacks.set(id, resolve);
    const req: WorkerRequest = {
      id,
      task: params.task,
      count: params.count,
      orbitalType: params.orbitalType,
      seed: params.seed ?? 42,
    };
    worker.postMessage(req);
  });

  // Cap memory cache to prevent unbounded RAM growth across long sessions
  if (memoryCache.size > 24) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(cacheKey, result);
  void setCachedPointCloud(cacheKey, result);

  return result;
}
