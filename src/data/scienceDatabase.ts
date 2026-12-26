import { ScienceEntity, RealmId } from '../types/science';
import { ENTITIES_MICRO } from './entitiesMicro';
import { ENTITIES_MESO } from './entitiesMeso';
import { ENTITIES_MACRO } from './entitiesMacro';

export const ALL_ENTITIES: ScienceEntity[] = [
  ...ENTITIES_MICRO,
  ...ENTITIES_MESO,
  ...ENTITIES_MACRO,
].sort((a, b) => a.logScale - b.logScale);

export const ENTITY_BY_ID: Map<string, ScienceEntity> = new Map(
  ALL_ENTITIES.map((e) => [e.id, e])
);

export function getEntityById(id: string): ScienceEntity | undefined {
  return ENTITY_BY_ID.get(id);
}

/**
 * Finds the closest exhibit to a given logScale, slightly prioritizing axis-spine exhibits
 * when two exhibits are nearly identical in scale.
 */
export function findNearestEntity(logScale: number): ScienceEntity {
  let best = ALL_ENTITIES[0];
  let bestScore = Infinity;

  for (const entity of ALL_ENTITIES) {
    const dist = Math.abs(entity.logScale - logScale);
    const spineBonus = entity.isAxisSpine ? -0.06 : 0;
    const score = dist + spineBonus;
    if (score < bestScore) {
      bestScore = score;
      best = entity;
    }
  }
  return best;
}

/**
 * Returns all entities whose relative logarithmic offset Δ = L_i - logScale
 * falls within the active rendering window [minDelta, maxDelta].
 */
export function getVisibleEntitiesForScale(
  logScale: number,
  minDelta = -2.35,
  maxDelta = 1.65
): ScienceEntity[] {
  return ALL_ENTITIES.filter((e) => {
    const delta = e.logScale - logScale;
    return delta >= minDelta && delta <= maxDelta;
  });
}

export function searchEntities(query: string, realmFilter?: RealmId | 'all'): ScienceEntity[] {
  const q = query.trim().toLowerCase();
  return ALL_ENTITIES.filter((e) => {
    if (realmFilter && realmFilter !== 'all' && e.realm !== realmFilter) {
      return false;
    }
    if (!q) return true;
    return (
      e.nameZh.toLowerCase().includes(q) ||
      e.nameEn.toLowerCase().includes(q) ||
      e.categoryZh.toLowerCase().includes(q) ||
      e.categoryEn.toLowerCase().includes(q) ||
      e.id.toLowerCase().includes(q) ||
      e.scientificNotation.toLowerCase().includes(q)
    );
  });
}
