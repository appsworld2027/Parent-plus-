import React from 'react';
export const SvgXml = ({ width, height }: { width?: number; height?: number }) => <svg data-icon width={width} height={height} />;
// Svg and Circle render as DOM svg/circle so tests can read drawn attributes (e.g. the Families ring arc's stroke-dasharray).
const Svg = ({ width, height, children }: { width?: number; height?: number; children?: React.ReactNode }) => <svg width={width} height={height}>{children}</svg>;
export const Circle = (p: { cx?: number; cy?: number; r?: number; stroke?: string; strokeDasharray?: string; testID?: string }) => <circle cx={p.cx} cy={p.cy} r={p.r} stroke={p.stroke} strokeDasharray={p.strokeDasharray} data-testid={p.testID} />;
export default Svg;
// Gradient and path parts (ParentDecor's capture ring) render as plain DOM so parent screens can mount in tests.
type Kids = { children?: React.ReactNode };
export const Defs = ({ children }: Kids) => <defs>{children}</defs>;
export const G = ({ children }: Kids) => <g>{children}</g>;
export const LinearGradient = ({ id, children }: Kids & { id?: string }) => <linearGradient id={id}>{children}</linearGradient>;
export const RadialGradient = ({ id, children }: Kids & { id?: string }) => <radialGradient id={id}>{children}</radialGradient>;
export const Stop = ({ offset, stopColor }: { offset?: string; stopColor?: string }) => <stop offset={offset} stopColor={stopColor} />;
export const Path = ({ d, stroke }: { d?: string; stroke?: string }) => <path d={d} stroke={stroke} />;
export const Rect = ({ width, height }: { width?: number | string; height?: number | string }) => <rect width={width} height={height} />;
// V6 parts (src/ui/v6).
export const Ellipse = ({ cx, cy }: { cx?: number; cy?: number }) => <ellipse cx={cx} cy={cy} />;
export const ClipPath = ({ id, children }: Kids & { id?: string }) => <clipPath id={id}>{children}</clipPath>;
export const Image = ({ href, width, height }: { href?: { uri?: string } | string; width?: number | string; height?: number | string }) => <image href={typeof href === 'string' ? href : href?.uri} width={width} height={height} />;
