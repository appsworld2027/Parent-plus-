// The shell's public side. Lanes import from here and from src/ui/v6 only.
export { useShell, useUnsaved, type Shell } from './context';
export { Body, FullScreen, Page, TabScreen } from './Frame';
export { MainAction, closer, useTight } from '../../ui/v6/dock';
export { ScrollInside, type Reveal } from '../../ui/v6/body';
export { useLook } from '../../ui/v6/look';
export type { CoachIdentity, LaneModule, LookStore, V6Screen } from './lane';
export type { Params } from './nav';
export type { EarlierScreen, RouteName, Tab } from './routes';
