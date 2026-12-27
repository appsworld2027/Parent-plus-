import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './ui/Typography';
import { prototypeColors as c } from './ui/prototypeTheme';
import { diagnostics } from './diagnostics';
import { coachV6 } from './ui/v6/flag';
import { Crash } from './v6/extra/Crash';

// Recovers React render failures. Event-handler/async errors need their own catches;
// Android native crashes and OS termination require separate telemetry/recovery.
// `coach`: the page in the V6 look (V6-XSC-11). If drawing that fails too, the plain page below is what is left, so a crash never ends in an empty screen.
export class ErrorBoundary extends React.Component<React.PropsWithChildren<{ coach?: boolean }>, { failed: boolean; reference?: string }> {
  state: { failed: boolean; reference?: string } = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() {
    // Raw error text/stacks may contain private data. Keep only a known safe code.
    try { this.setState({ reference: diagnostics.record('SCREEN_FAILURE').reference }); } catch { /* Recovery must still work. */ }
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const retry = () => this.setState({ failed: false, reference: undefined }), plain = <PlainCrash reference={this.state.reference} onRetry={retry} />;
    return this.props.coach && coachV6() ? <Otherwise plain={plain}><Crash reference={this.state.reference} onRetry={retry} /></Otherwise> : plain;
  }
}
class Otherwise extends React.Component<React.PropsWithChildren<{ plain: React.ReactNode }>, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.plain : this.props.children; }
}
/** `reference` null: nothing broke, a part of the app could not be fetched. */
export function PlainCrash({ reference, onRetry }: { reference?: string | null; onRetry: () => void }) {
    return <View style={styles.page}>
      <Text accessibilityRole="header" style={styles.title}>Let’s reopen this screen</Text>
      <Text style={styles.text}>Something interrupted the app. You can try again.</Text>
      {reference !== null && <Text selectable style={styles.text}>Error reference: {reference ?? 'unavailable'}</Text>}
      <Pressable accessibilityRole="button" style={styles.button} onPress={onRetry}>
        <Text style={styles.label}>Try again</Text>
      </Pressable>
    </View>;
}
const styles = StyleSheet.create({
  page: { flex: 1, padding: 28, justifyContent: 'center', backgroundColor: c.background, gap: 16 },
  title: { fontSize: 24, fontWeight: '700', color: c.white },
  text: { fontSize: 16, color: c.muted },
  button: { backgroundColor: c.white, padding: 16, borderRadius: 14 },
  label: { color: c.black, fontWeight: '700', textAlign: 'center' },
});
