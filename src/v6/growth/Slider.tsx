// The simulator's slider. In a browser it is the browser's own range input, as in V6; on a phone the same bar is drawn, dragged or stepped by a screen reader.
import React, { useRef, useState } from 'react';
import { Platform, View, type AccessibilityActionEvent } from 'react-native';
import { useLook } from '../../ui/v6/look';
import { snap } from './slide';

type Props = { label: string; value: number; min: number; max: number; step?: number; /** Read aloud, for example with the rupee sign. */ spoken: string; onChange: (n: number) => void };
export function Slider(p: Props) { return Platform.OS === 'web' ? <WebSlider {...p} /> : <DrawnSlider {...p} />; }

/** V6's box is 40 high and stays the browser's own input. A thin strip above and below it answers too, so together they are 45. */
function WebSlider({ label, value, min, max, step = 1, spoken, onChange }: Props) {
  const { c, scale } = useLook(), input = useRef<HTMLInputElement>(null);
  const place = (e: React.PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(), side = 14 + THUMB / 2; onChange(snap(min + (e.clientX - r.left - side) / (r.width - 2 * side) * (max - min), min, max, step)); };
  const strip = (at: React.CSSProperties) => <div aria-hidden onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); place(e); }} onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) place(e); }} onPointerUp={() => input.current?.focus({ preventScroll: true })}
    style={{ position: 'absolute', left: 0, right: 0, height: 2.5, touchAction: 'none', cursor: 'pointer', ...at }} />;
  return <View testID="v6-slider">{strip({ top: -2.5 })}<input ref={input} type="range" aria-label={label} aria-valuetext={spoken} min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.currentTarget.value))}
    style={{ display: 'block', boxSizing: 'border-box', width: '100%', height: 40, margin: 0, padding: '11px 13px', borderStyle: 'solid', borderWidth: 1, borderColor: c.line, borderRadius: 14, backgroundColor: c.field, color: c.ink, fontSize: 14 * scale, fontWeight: 400 }} />{strip({ bottom: -2.5 })}</View>;
}
const THUMB = 16, STEPS = ['increment', 'decrement'].map(name => ({ name }));
export function DrawnSlider({ label, value, min, max, step = 1, spoken, onChange }: Props) {
  const { c } = useLook(), [width, setWidth] = useState(0), start = useRef(0), share = (value - min) / (max - min);
  const place = (x: number) => { if (width > THUMB) onChange(snap(min + (x - THUMB / 2) / (width - THUMB) * (max - min), min, max, step)); };
  return <View accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min, max, now: value, text: spoken }} accessibilityActions={STEPS}
    onAccessibilityAction={(e: AccessibilityActionEvent) => onChange(snap(value + (e.nativeEvent.actionName === 'increment' ? step : -step), min, max, step))}
    onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ height: 44, marginVertical: -2, justifyContent: 'center' }}
    onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
    onResponderGrant={e => { start.current = e.nativeEvent.pageX - e.nativeEvent.locationX; place(e.nativeEvent.locationX); }} onResponderMove={e => place(e.nativeEvent.pageX - start.current)}>
    <View pointerEvents="none" style={{ height: 8, borderRadius: 4, backgroundColor: c.white, overflow: 'hidden' }}><View style={{ height: 8, width: THUMB / 2 + share * Math.max(0, width - THUMB), backgroundColor: c.main }} /></View>
    <View pointerEvents="none" style={{ position: 'absolute', left: share * Math.max(0, width - THUMB), width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: c.main }} />
  </View>;
}
