// What stands in the place of a V6 screen whose part is still on its way, or could not come: V6's own loading and error (V6-R-33), in the frame that screen has.
import React from 'react';
import { ErrorCard, Loading } from '../../ui/v6/states';
import { FullScreen, Page, TabScreen } from './Frame';
import { useShell } from './context';
import { ROUTES } from './routes';

export function Arriving({ retry }: { retry?: () => void }) {
  const { route } = useShell(), top = route ? ROUTES[route].top : 'title', Frame = top === 'bar' ? TabScreen : top === 'none' ? FullScreen : Page;
  return <Frame>{retry ? <ErrorCard onRetry={retry} /> : <Loading />}</Frame>;
}
