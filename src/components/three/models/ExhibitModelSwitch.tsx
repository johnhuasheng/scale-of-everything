import React from 'react';
import { MoleculeRenderStyle, ScienceEntity } from '../../../types/science';
import { MicroModelRenderer } from './MicroModels';
import { MesoModelRenderer } from './MesoModels';
import { MacroModelRenderer } from './MacroModels';

interface ExhibitModelSwitchProps {
  entity: ScienceEntity;
  moleculeStyle: MoleculeRenderStyle;
  showBohrRing: boolean;
  quality: 'low' | 'medium' | 'high' | 'ultra';
  exaggerateOrbitalPlanets: boolean;
}

export const ExhibitModelSwitch: React.FC<ExhibitModelSwitchProps> = ({
  entity,
  moleculeStyle,
  showBohrRing,
  quality,
  exaggerateOrbitalPlanets,
}) => {
  switch (entity.realm) {
    case 'quantum':
    case 'nuclear-atomic':
    case 'molecular':
    case 'cellular':
      return (
        <MicroModelRenderer
          entity={entity}
          moleculeStyle={moleculeStyle}
          showBohrRing={showBohrRing}
          quality={quality}
        />
      );
    case 'everyday':
    case 'earth':
      return <MesoModelRenderer entity={entity} quality={quality} />;
    case 'solar-system':
      if (
        entity.archetype === 'satellite-hubble' ||
        entity.archetype === 'space-station-iss' ||
        entity.archetype === 'comet-67p' ||
        entity.archetype === 'asteroid'
      ) {
        return <MesoModelRenderer entity={entity} quality={quality} />;
      }
      return (
        <MacroModelRenderer
          entity={entity}
          quality={quality}
          exaggerateOrbitalPlanets={exaggerateOrbitalPlanets}
        />
      );
    case 'stellar':
    case 'galactic-cosmic':
    default:
      return (
        <MacroModelRenderer
          entity={entity}
          quality={quality}
          exaggerateOrbitalPlanets={exaggerateOrbitalPlanets}
        />
      );
  }
};
