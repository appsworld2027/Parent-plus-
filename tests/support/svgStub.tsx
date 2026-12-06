import React from 'react';
export const SvgXml = ({ width, height }: { width?: number; height?: number }) => <svg data-icon width={width} height={height} />;
// Svg and Circle render as DOM svg/circle so tests can read drawn attributes (e.g. the Families ring arc's stroke-dasharray).
const Svg = ({ width, height, children }: { width?: number; height?: number; children?: React.ReactNode }) => <svg width={width} height={height}>{children}</svg>;
export const Circle = (p: { cx?: number; cy?: number; r?: number; stroke?: string; strokeDasharray?: string; testID?: string }) => <circle cx={p.cx} cy={p.cy} r={p.r} stroke={p.stroke} strokeDasharray={p.strokeDasharray} data-testid={p.testID} />;
export default Svg;
