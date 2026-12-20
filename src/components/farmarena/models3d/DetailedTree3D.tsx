'use client';

import { CropGrowthState, FarmItemType } from '../core/types';
import GardenTreeCraft from './GardenTreeCraft3D';
import OrchardTreeCraft, { OrchardSpecies } from './OrchardTreeCraft3D';

interface Props {
  type: FarmItemType;
  cropState?: CropGrowthState;
  isMature?: boolean;
  primary?: string;
  secondary?: string;
}

const refinedSpecies: Partial<Record<FarmItemType, OrchardSpecies>> = { 'crop-apple-tree': 'apple', 'crop-cherry-tree': 'cherry', 'crop-pear-tree': 'pear', 'crop-plum-tree': 'plum', 'crop-walnut-tree': 'walnut' };

export default function DetailedTree3D(props: Props) {
  const species = refinedSpecies[props.type];
  return species
    ? <OrchardTreeCraft species={species} cropState={props.cropState ?? 'ripe'} isMature={props.isMature} primary={props.primary} secondary={props.secondary} />
    : <GardenTreeCraft species={props.type === 'deco-pine' ? 'fir' : 'oak'} primary={props.primary ?? '#3e753f'} secondary={props.secondary ?? '#69984a'} />;
}
