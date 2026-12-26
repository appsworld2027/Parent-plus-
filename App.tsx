import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { Text } from './src/ui/Typography';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics } from 'react-native-safe-area-context';
import { appConfig, devPreviewEnabled } from './src/config';
import { diagnostics } from './src/diagnostics';
import { deviceStorage } from './src/deviceStorage';
import { ErrorBoundary } from './src/ErrorBoundary';
import { AuthProvider, useAuth } from './src/auth/AuthProvider';
import { AuthGate } from './src/auth/AuthGate';
import { RosterScreen } from './src/roster/RosterScreen';
import { ClassesScreen } from './src/classes/ClassesScreen';
import type { ReplacementSlot } from './src/classes/replacementSlots';
import { ObservationsScreen } from './src/observations/ObservationsScreen';
import { ParentConnectionApprovals } from './src/parent/ParentConnectionApprovals';
const ParentApp = React.lazy(() => import('./src/parent/ParentApp'));
const V6Sample = React.lazy(() => import('./src/ui/v6/Sample')); // every V6 part on one page, only outside production: ?v6parts
import { FeesScreen } from './src/fees/FeesScreen';
import { UnwellCard } from './src/classes/UnwellCard';
import { TrialRequestsHost } from './src/trials/TrialRequestsPanel';
import { MyWeekMore } from './src/classes/MyWeekMore';
import { OwnerNoticesCard } from './src/today/OwnerNoticesCard';
import { LiveMyWeek } from './src/today/MyWeekCard';
import { localParts } from './src/classes/model';
import { ListingScreen } from './src/provider/ListingScreen';
import { PublicCoachPage, publicRefFromPath } from './src/coachpage/PublicCoachPage';
import { ProviderProfileScreen } from './src/provider/ProviderProfileScreen';
import { HomeGreeting } from './src/today/HomeGreeting';
import { AccountSettings } from './src/auth/AccountSettings';
import { AccountDataCard } from './src/account/AccountDataCard';
import { DataRequestsCard } from './src/settings/DataRequestsCard';
import { AcademyReportCard } from './src/reports/AcademyReportCard';
import { ReportsCard } from './src/reports/ReportsCard';
import { captureInvite } from './src/staff/inviteLink';
import { captureCoachInvite } from './src/spaces/inviteCapture';
import { SpaceSwitcher } from './src/spaces/SpaceSwitcher';
import { ConfirmChangesCard } from './src/spaces/ConfirmChangesCard';
import { StaffView } from './src/ui/StaffView';
import { CoachSetupCard } from './src/onboarding/CoachSetupCard';
import { takeStartScan } from './src/onboarding/handoff';
import { TodayClasses } from './src/classes/TodayClasses';
import { ConfirmDialog } from './src/ui/ConfirmDialog';
import { WorkspaceSwitcher } from './src/ui/WorkspaceSwitcher';
import { V6_FONT } from './src/ui/v6/kit';
import { STEP, useBack } from './src/ui/v6/back';
import { coachV6 } from './src/ui/v6/flag';
import { V6Look } from './src/v6/shell/V6Look';
import { Opening } from './src/v6/more/Opening';
import { V6Shell, type EarlierBridge } from './src/v6/shell/V6Shell';
import { publicPage } from './src/v6/shell/registry';
import { useLook } from './src/ui/v6/look';
import type { EarlierScreen } from './src/v6/shell/routes';
import { FontLicense } from './src/ui/FontLicense';
import { prototypeWeight } from './src/ui/prototypeTheme';
import { coachColors as c } from './src/ui/coachTheme';
import { PrototypeIcon } from './src/ui/PrototypeIcon';
import { PrototypeFrame } from './src/ui/PrototypeFrame';
import { CoachBottomNav } from './src/ui/CoachBottomNav';
import { CoachTopBar } from './src/ui/CoachTopBar';
import { MenuList } from './src/ui/MenuList';
import { MenuSignOut } from './src/ui/MenuSignOut';
import { FAMILIES_ROW, WORKSHOPS_ROW, menuSectionsFor, menuTarget, type MenuRow, type MenuView } from './src/ui/menuRows';
import { TodayTiles, MetricDefinition } from './src/today/TodayTiles';
import { attendanceMetric, bellState, childrenUpdatedMetric, feesMetric, tileKeysFor, type MetricKey } from './src/today/todayTiles';
import { useTodayHeader } from './src/today/useTodayHeader';
import { getStudentsNeedingFeedback } from './src/today/needsYou';
import { overdueRows } from './src/today/overdueFees';
import { CoachMessagesToday } from './src/messages/inboxToday';
import { ActionFeedback, FeedbackProvider, useFeedbackMessage } from './src/ui/ActionFeedback';
import { NeedsFeedbackList, NeedsYou, feedbackLaunchFor } from './src/today/NeedsYou';
import { loadObservationContext } from './src/observations/service';
import { appRole, canOpenTab, canOpenMenuKey } from './src/auth/role';
import { CheckinsCard } from './src/checkins/CheckinsCard';
import { VoiceDraftsRow } from './src/today/VoiceDraftsRow';
import { loadPendingDrafts, type PendingDraft } from './src/voice/service';
import { OfflineNote } from './src/ui/NoConnect';
import { useOnline } from './src/ui/useOnline';
import { CoachWrapUp } from './src/today/CoachWrapUp';
import { FollowupsCard } from './src/followups/FollowupsCard';
import { SupportCasesCard } from './src/support/SupportCasesCard';
import { SupportLink } from './src/ui/SupportLink';
import { HolidaysCard } from './src/holidays/HolidaysCard';
import { VisitorRequestsCard } from './src/visitors/VisitorRequestsCard';
import { Spotlight } from './src/today/Spotlight';
import { FamiliesRing } from './src/today/FamiliesRing';
import { DEFAULT_PERSONAL_DEPS, OneMinuteCard, SpeakFeedbackCard, TimingClashRow, loadPersonalInput, personalDepsFor, personalPersistFor } from './src/today/TodayTop';
import { PersonaSettings } from './src/space/PersonaSettings';
import { loadNameContext } from './src/persona';
import { AssetHost, BatchTemplateApplyList, BatchTemplatePicker, BatchTemplateTools, FaqHost, PersonaSettingsEntry, PersonaSettingsGate, PersonaSettingsHost, RemindersHost, SpaceFaqEntry, SpaceReminderNotice, reminderInputFor, reminderSyncClient, SpaceFlagProvider, SpacePageStatsEntry, PageStatsHost, SpaceRemindersEntry, SpaceShareEntry, SpaceTimeEntry, SpaceTodayTop, StudioHost, assetLoaderFor, studioDepsFor, studioRouteFor, todayActionTarget, type StudioRoute } from './src/space/mount';
import { warningsOn, type Week } from './src/today/myWeek';
import { FamiliesMount } from './src/ui/FamiliesMount';
import { loadCoachName } from './src/roster/coachName';
import { loadRoster } from './src/roster/service';
import { WorkshopsSection } from './src/workshops/WorkshopsSection';
import { PacksTermsCamps } from './src/workshops/PacksTermsCamps';
import { ChildCardsList } from './src/reports/ChildCardsList';
import { QuickStartGate } from './src/quickstart/QuickStartGate';
import { PathsView, QuickView, UpdatesView } from './src/menu/MenuViews';
import { SpeakLauncher } from './src/menu/SpeakLauncher';
import { CoachAttendanceAlerts } from './src/today/CoachAttendanceAlerts';
import { loadNeedsYouData } from './src/today/service';
import type { Invoice } from './src/fees/model';
import { CoachSignals } from './src/today/CoachSignals';
import { CoachReactions } from './src/today/CoachReactions';
import { SAVE_WAIT_MESSAGE, showInlineNotice, useBusyRelease } from './src/ui/saveGuard';
import { CoachAnnounce } from './src/today/CoachAnnounce';
import { supabase } from './src/auth/client';
import type { Student } from './src/roster/model';
import type { Enrolment } from './src/roster/model';
import type { Observation } from './src/observations/model';
import type { Recipient } from './src/observations/model';


// QA-DEF-2907: developer diagnostics (connection status, sanitized report, development checks) are a dev-only route,
// opened with ?devtools=1 on web. Coaches see only the case list on Support and safety. Read once at start-up.
const devTools = Platform.OS === 'web' && typeof globalThis.location !== 'undefined' && new URLSearchParams(globalThis.location.search).get('devtools') === '1';
type Screen = EarlierScreen;
const glyphs: Record<string, string> = { Today: 'home', Schedule: 'cal', Post: 'plus', Students: 'users', Fees: 'wallet', Profile: 'users', Listing: 'star' };
const stages: Record<string, { title: string; body: string; detail: string }> = {
  Schedule: { title: 'A little structure. More room to teach.', body: 'Your batches and dated class sessions will live here.', detail: 'Scheduling follows account and academy setup. No classes have been loaded.' },
  Post: { title: 'Small observations. Meaningful progress.', body: 'Write an update for a child or your whole batch.', detail: 'Open a class, write feedback, review it and share the child’s update to Parent.' },
  Students: { title: 'Every child has their own story.', body: 'Keep your students, guardian contacts, and batches together.', detail: 'Student management follows secure account setup. No student records have been loaded.' },
  Fees: { title: 'A clearer picture of your fees.', body: 'Invoices, balances, and verified payment updates in one place.', detail: 'Fee tracking and hosted payment links are planned. Live collection is not enabled.' },
};

function Action({ label, onPress, secondary = false }: { label: string; onPress: () => void; secondary?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.button, secondary && styles.secondary, pressed && styles.pressed]}>
    <Text style={[styles.buttonLabel, secondary && styles.secondaryLabel]}>{label}</Text>
  </Pressable>;
}

// Workspace navigation stays here; feature forms own their inputs and API calls.
// Feature dirty/busy callbacks let tab changes and Android Back respect pending edits.
// Device-only store for V4+ coach reminder choices (15.07); a missing store throws, so saving fails closed with a message.
const deviceKV = {
  getItem: async (k: string) => globalThis.localStorage?.getItem(k) ?? null,
  setItem: async (k: string, v: string) => { if (!globalThis.localStorage) throw new Error('no storage'); globalThis.localStorage.setItem(k, v); },
  removeItem: async (k: string) => { globalThis.localStorage?.removeItem(k); },
};
// `v6` is set while the V6 screens are on: this earlier app then shows only what V6 has not replaced (src/v6/shell).
function AppContent({ exitPreview, v6 }: { exitPreview?: () => void; v6?: EarlierBridge | null }) {
  const auth = useAuth();
  const [screen, setScreen] = useState<Screen>(v6?.screen ?? 'Today');
  const [weekKey, setWeekKey] = useState(0);
  const [liveWeek, setLiveWeek] = useState<Week | null>(null);
  const [menuView, setMenuView] = useState<MenuView>('root');
  const [notBuiltTitle, setNotBuiltTitle] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileEditing, setProfileEditing] = useState(false); // FB19 C26: the Today profile editor is open (hides the greeting and every Today card).
  const [personaOpen, setPersonaOpen] = useState(false); // V4+ "Your personal style" (L13 mount 1), only behind the personalisedSpace flag.
  const [pageStatsOpen, setPageStatsOpen] = useState(false); // V4+ "How your page is doing" (10.14), only behind the personalisedSpace flag.
  const [faqOpen, setFaqOpen] = useState(false); // V4+ "Your answers for parents" (L13 mount 5), only behind the personalisedSpace flag.
  const [remindersOpen, setRemindersOpen] = useState(false); // V4+ 15.07 opt-in reminders, only behind the personalisedSpace flag.
  const [assetsOpen, setAssetsOpen] = useState(false); // V4+ "Made for you to share" (L13 mount 4), only behind the personalisedSpace flag.
  const [studio, setStudio] = useState<StudioRoute | null>(null); // V4+ studios opened from the personalised Today cards (L13 mount 2).
  const [launchRosterSetup,setLaunchRosterSetup]=useState(false);
  const [openBatchId,setOpenBatchId]=useState<string|null>(null); // FB18 B: ribbon Open -> Students > Batches > that batch (lane D's openBatchId)
  const [launchBatch,setLaunchBatch]=useState(false);const [launchBatchName,setLaunchBatchName]=useState('');
  // Menu "My Class Page" opens Listing straight on its Class Page section (S-07 T10); leaving Listing resets it.
  const [listingSection,setListingSection]=useState<'listing'|'page'>('listing');
  const [launchStudent,setLaunchStudent]=useState<string|null>(null);
  const [classLaunch,setClassLaunch]=useState<{batch?:string;session?:string;slot?:ReplacementSlot}|null>(null);
  const [feedbackLaunch,setFeedbackLaunch]=useState<{session:import('./src/classes/model').ClassSession;students:string[]}|null>(null);
  const feedbackLaunchHandled=useCallback(()=>setFeedbackLaunch(null),[]);
  const rosterLaunchHandled=useCallback(()=>{setLaunchRosterSetup(false);setLaunchBatch(false);setLaunchBatchName('');},[]);
  // FB16 UX: finishing set-up with "Add students" opens the student-list scan once for that new academy.
  const academyIdForScan = auth.academy?.id;
  useEffect(() => { if (!academyIdForScan) return; let live = true; void takeStartScan(deviceStorage, academyIdForScan).then(go => { if (live && go) { setLaunchRosterSetup(true); navigate('Students'); } }); return () => { live = false; }; }, [academyIdForScan]); // eslint-disable-line react-hooks/exhaustive-deps
  const [report, setReport] = useState('');
  const [notice, setNotice] = useFeedbackMessage('info', 'Update');
  const [crash, setCrash] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const [formBusy, setFormBusy] = useState(false);
  useBusyRelease(formBusy, () => setFormBusy(false));
  const [pendingNavigation, setPendingNavigation] = useState<Screen | null>(null);
  // QA-PC-005 (P115): true only while a signed-in coach moves to another screen, so Post keeps an unsaved note as a workspace
  // draft on tab or Back, never on session end, sign-out or academy switch. Reset after every screen change.
  const leaveIntent = useRef(false);
  useEffect(() => { leaveIntent.current = false; }, [screen]);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollToTop = useCallback(() => scroll.current?.scrollTo({ y: 0, animated: false }), []);
  useEffect(scrollToTop, [screen, menuView, scrollToTop]);

  // Needs you data
  const [needsYouStudents, setNeedsYouStudents] = useState<Student[]>([]);
  const [needsYouEnrolments, setNeedsYouEnrolments] = useState<Enrolment[]>([]);
  const [needsYouObservations, setNeedsYouObservations] = useState<Observation[]>([]);
  const [needsYouRecipients, setNeedsYouRecipients] = useState<Recipient[]>([]);
  const [needsYouInvoices, setNeedsYouInvoices] = useState<Invoice[]>([]);
  const [needsYouTrials, setNeedsYouTrials] = useState(0);
  const [needsYouApprovals, setNeedsYouApprovals] = useState(0);
  const [needsYouUnread, setNeedsYouUnread] = useState(0);
  const [needsYouPastMissing, setNeedsYouPastMissing] = useState(0);
  const [feesFromOverdue, setFeesFromOverdue] = useState(false); // QA-PC-006/008: Needs you opens Fees on Overdue.
  const [needsYouError, setNeedsYouError] = useState<string | null>(null);
  const [needsYouFeedbackError, setNeedsYouFeedbackError] = useState<string | null>(null);
  const [needsYouFeesError, setNeedsYouFeesError] = useState<string | null>(null);
  const [needsYouLoading, setNeedsYouLoading] = useState(false);
  const [voiceDrafts, setVoiceDrafts] = useState<PendingDraft[]>([]);
  const [voiceLaunch, setVoiceLaunch] = useState<PendingDraft | null>(null); // QA-DEF-1903
  const voiceLaunchHandled = useCallback(() => setVoiceLaunch(null), []);
  const online = useOnline();
  const [needsYouLoadedFor, setNeedsYouLoadedFor] = useState<string | null>(null); // academy the lists below belong to
  const header = useTodayHeader(auth.academy?.id, auth.academy?.timezone ?? 'Asia/Kolkata', screen === 'Today', undefined, weekKey); // weekKey also bumps after "I cannot teach today" (QA-DEF-3303)
  const [metricOpen, setMetricOpen] = useState<MetricKey | null>(null);
  // The role comes from the signed-in membership (the academy query is owner-scoped today, so it is 'owner'); a missing or unknown role is the least-privileged one.
  const role = appRole(auth.academy);
  // P120: the Families invite says the coach's own name (QA-DEF-6101); empty falls back to "Your coach".
  const [coachName, setCoachName] = useState('');
  useEffect(() => { let live = true; if (!auth.academy?.id) { setCoachName(''); return; } loadCoachName().then(n => { if (live) setCoachName(n); }, () => { if (live) setCoachName(''); }); return () => { live = false; }; }, [auth.academy?.id]);

  useEffect(() => { // lists belong to one academy: drop them when it changes
    setNeedsYouLoadedFor(null); setNeedsYouStudents([]); setNeedsYouEnrolments([]); setNeedsYouObservations([]); setNeedsYouRecipients([]); setNeedsYouInvoices([]);
    setNeedsYouTrials(0); setNeedsYouApprovals(0); setNeedsYouUnread(0); setNeedsYouPastMissing(0);
    setNeedsYouError(null); setNeedsYouFeedbackError(null); setNeedsYouFeesError(null);
  }, [auth.academy?.id]);
  useEffect(() => {
    if (screen !== 'Today' || !auth.academy) return;
    let active = true;
    setNeedsYouLoading(true);
    loadPendingDrafts().then(d => { if (active) setVoiceDrafts(d); });
    setNeedsYouError(null); setNeedsYouFeedbackError(null); setNeedsYouFeesError(null);
    async function load() {
      try {
        const tz = auth.academy!.timezone ?? 'Asia/Kolkata';
        const data = await loadNeedsYouData(auth.academy!.id, new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()), tz, role);
        if (!active) return;
        setNeedsYouStudents(data.students);
        setNeedsYouEnrolments(data.enrolments);
        setNeedsYouObservations(data.observations);
        setNeedsYouRecipients(data.recipients);
        setNeedsYouInvoices(data.invoices);
        setNeedsYouTrials(data.trialRequestsCount);
        setNeedsYouApprovals(data.parentApprovalsCount);
        setNeedsYouUnread(data.unreadMessagesCount);
        setNeedsYouPastMissing(data.pastMissingAttendanceCount);
        setNeedsYouLoadedFor(auth.academy!.id);
        if (data.feedbackFailed) setNeedsYouFeedbackError(`Feedback could not load. Reference: ${diagnostics.record('OBSERVATION_FAILURE').reference}`);
        if (data.feesFailed) setNeedsYouFeesError(`Fees could not load. Reference: ${diagnostics.record('FEE_FAILURE').reference}`);
      } catch (error) {
        if (active) {
          const ref = diagnostics.record('OBSERVATION_FAILURE').reference;
          setNeedsYouError(`Needs you list could not load. Reference: ${ref}`);
        }
      } finally {
        if (active) setNeedsYouLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [screen, auth.academy?.id]);
  const onBack = () => {
    if (screen === 'Today') return leaveV6();
    if (personaOpen) { setPersonaOpen(false); return true; }
    if (assetsOpen) { setAssetsOpen(false); return true; }
    if (pageStatsOpen) { setPageStatsOpen(false); return true; }
    if (faqOpen) { setFaqOpen(false); return true; }
    if (remindersOpen) { setRemindersOpen(false); return true; }
    if (studio) { setStudio(null); return true; }
    if (screen === 'Support' && menuView !== 'root') { setSettingsOpen(false); setMenuView('root'); return true; }
    if (!leaveV6()) navigate('Today');
    return true;
  };
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => back.remove();
  }, [screen, formDirty, formBusy, menuView, personaOpen, assetsOpen, faqOpen, remindersOpen, pageStatsOpen, studio]);
  useBack(STEP, v6 && screen !== 'Today' ? onBack : undefined); // opened by a V6 screen: the browser's Back does the same
  if (crash) throw new Error('Controlled development render failure');

  // Back to the V6 screen that opened this one. Unsaved or saving work goes through navigate, which asks first.
  function leaveV6(): boolean { return !formDirty && !formBusy && !!v6?.back(); }
  function navigate(next: Screen): boolean {
    if ((next === 'Fees' && !canOpenTab(role, 'Fees')) || (next === 'Profile' && !canOpenMenuKey(role, 'profile')) || (next === 'Listing' && !canOpenMenuKey(role, 'listing'))) { setNotice('This area is not available to your role.'); return false; }
    setMetricOpen(null); setSettingsOpen(false); setPersonaOpen(false); setAssetsOpen(false); setFaqOpen(false); setPageStatsOpen(false); setStudio(null); setMenuView('root'); // Any navigation, including the support icon, leaves Settings.
    if (formBusy) { setNotice(SAVE_WAIT_MESSAGE); return false; }
    if ((screen === 'Students' || screen === 'Schedule' || screen === 'Post' || screen === 'Fees') && next !== screen && formDirty) { Keyboard.dismiss(); setPendingNavigation(next); return false; }
    if (next !== 'Schedule') setClassLaunch(null);
    if (next !== 'Post') setFeedbackLaunch(null);
    if (next !== 'Listing') setListingSection('listing');
    setFeesFromOverdue(false);
    if (next !== screen) leaveIntent.current = true;
    if (v6?.take(next)) return true;
    setScreen(next); setNotice('');
    return true;
  }
  // A Menu row opens an existing screen, a page inside the menu, or the honest Not built yet page.
  function openMenuRow(row: MenuRow) {
    if (!canOpenMenuKey(role, row.key)) { setNotice('This area is not available to your role.'); return; }
    const target = menuTarget(row.key);
    if (target.type === 'screen') {
      if (row.key === 'batches') setLaunchBatch(false);
      if (target.screen === 'Listing') setListingSection(row.key === 'classpage' ? 'page' : 'listing');
      navigate(target.screen);
    } else if (target.type === 'view') setMenuView(target.view);
    else { setNotBuiltTitle(row.title); setMenuView('notBuilt'); }
  }
  // QA-DEF-1912: a child picked from "Children who need feedback" opens Post update preset to that child and their latest class.
  async function openFeedbackFor(studentId: string) {
    if (!auth.academy) return;
    const tz = auth.academy.timezone ?? 'Asia/Kolkata';
    const launch = await loadObservationContext(auth.academy.id).then(ctx => feedbackLaunchFor(ctx, studentId, tz)).catch(() => null);
    if (launch) { setFeedbackLaunch(launch); navigate('Post'); return; }
    navigate('Post');
    setNotice('This child has no class yet to link the update to. Choose their batch and tap One child.');
  }
  function runDiagnostic() {
    const event = diagnostics.record('CONTROLLED_FAILURE');
    setNotice(`Diagnostic check recorded. Reference: ${event.reference}. The app is still working.`);
    setReport(diagnostics.export());
  }
  async function shareReport() {
    await diagnostics.ready();
    await diagnostics.flush();
    const payload = diagnostics.export();
    setReport(payload);
    if (Platform.OS === 'web') {
      setNotice('Your sanitized report is displayed below. You can select and copy it.');
      return;
    }
    try { await Share.share({ message: payload, title: 'Coach Plus diagnostic report' }); setNotice('Your diagnostic report is prepared. The share sheet does not confirm delivery.', { title: 'Report prepared' }); }
    catch {
      const event = diagnostics.record('REPORT_SHARE_FAILED');
      setNotice(`Sharing could not open. Your report is still available below. Reference: ${event.reference}`, { kind: 'error', title: 'Sharing could not open' });
    }
  }

  // One personalisedSpace flag read per signed-in coach for every V4+ mount (fail closed; env on/off never reads).
  return <SpaceFlagProvider client={supabase as never} userId={auth.session?.user.id}><SafeAreaView style={styles.safe}>
    <StatusBar style="light" />
    <View style={styles.shell}>
      <ActionFeedback />
      {(() => {
        const tz = auth.academy?.timezone ?? 'Asia/Kolkata';
        const today = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        // Never 0 or "nothing needs you" unless the lists really loaded for this academy: a failure or a not-yet-loaded list has no number.
        const count = bellState({ academyId: auth.academy?.id, loadedFor: needsYouLoadedFor, error: !!needsYouError, feedbackError: !!needsYouFeedbackError, feesError: !!needsYouFeesError,
          feedbackChildren: getStudentsNeedingFeedback(needsYouStudents, needsYouEnrolments, needsYouObservations, needsYouRecipients, tz).length, overdueStudents: overdueRows(needsYouInvoices, needsYouStudents, needsYouEnrolments, today).length,
          trialRequests: needsYouTrials, parentApprovals: needsYouApprovals, unreadMessages: needsYouUnread, pastMissingAttendance: needsYouPastMissing });
        return <CoachTopBar academy={auth.academy?.name ?? 'Your academy'} role={role} count={count} showBack={screen !== 'Today' || !!v6?.opened || !!metricOpen || settingsOpen || !!studio}
          onBack={() => { if (studio) setStudio(null); else if (metricOpen) setMetricOpen(null); else if (settingsOpen) setSettingsOpen(false); else if (personaOpen) setPersonaOpen(false); else if (remindersOpen) setRemindersOpen(false); else if (assetsOpen) setAssetsOpen(false); else if (faqOpen) setFaqOpen(false); else if (pageStatsOpen) setPageStatsOpen(false); else if (screen === 'Support' && menuView !== 'root') setMenuView('root'); else if (!leaveV6()) navigate('Today'); }}
          onBell={() => navigate('Today')} onMenu={() => navigate('Support')} />;
      })()}
      <ScrollView testID="workspace-scroll" ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContent}>
      <View style={styles.content}>
        <OfflineNote offline={!online} />
        {/* FB16 S4a-UI: appears only for an account with two or more spaces; everyone else sees no change. */}
        {screen === 'Today' && auth.academy && <SpaceSwitcher spaces={auth.spaces} activeId={auth.academy.id} onSelect={auth.selectSpace} />}
        {(screen === 'Students' || screen === 'Schedule' || screen === 'Post' || screen === 'Fees') && showInlineNotice(notice) && <Text style={styles.notice}>{notice}</Text>}
        {screen === 'Today' && metricOpen ? (() => {
          const tz = auth.academy?.timezone ?? 'Asia/Kolkata';
          const m = [feesMetric(header?.invoices ?? null, ''), attendanceMetric(header?.attendance ?? null), childrenUpdatedMetric(needsYouStudents, needsYouEnrolments, needsYouObservations, needsYouRecipients, tz, new Date(), !!needsYouFeedbackError || !!needsYouError)].find(x => x.key === metricOpen)!;
          return <MetricDefinition metric={m.key === 'fees' ? { ...m, period: new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: tz }).format(new Date()) } : m} onOpenSource={() => navigate(m.to)} />;
        })() : screen === 'Today' && studio && auth.academy && auth.session && supabase ? <StudioHost key={`studio-${auth.academy.id}`} route={studio} academy={auth.academy.id} academyName={auth.academy.name} role={role === 'Owner' ? 'owner' : role === 'Admin' ? 'admin' : 'coach'} onBack={() => setStudio(null)} onChooseSlot={slot => { if (navigate('Schedule')) setClassLaunch({ batch: slot.batchId, slot }); }} onNewBatch={draft => { setLaunchBatchName(draft.name); setLaunchBatch(true); navigate('Students'); }}
          deps={studioDepsFor({ client: supabase as never, userId: auth.session.user.id, academy: auth.academy, coachName, role: role === 'Owner' ? 'owner' : role === 'Admin' ? 'admin' : 'coach', kv: deviceStorage })} />
        : screen === 'Today' ? <>
          {!profileEditing && <HomeGreeting name={coachName} timezone={auth.academy?.timezone ?? 'Asia/Kolkata'} />}
          {/* Coach Plus V4+ personalised Today (W2.3): only behind the personalisedSpace flag (default off → nothing renders or loads). */}
          {auth.academy && <SpaceTodayTop key={`space-${auth.academy.id}`} reloadKey={`${weekKey}:${voiceDrafts.length}:${coachName}`}
            load={() => { const a = auth.academy!; const today = new Intl.DateTimeFormat('en-CA', { timeZone: a.timezone ?? 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
              return loadPersonalInput({ academy: a, coachName, now: new Date(), heldUpdates: voiceDrafts.length, overdueFees: role === 'Coach' ? 0 : overdueRows(needsYouInvoices, needsYouStudents, needsYouEnrolments, today).length },
                supabase && auth.session ? { ...DEFAULT_PERSONAL_DEPS, ...personalDepsFor(supabase as never, auth.session.user.id) } : DEFAULT_PERSONAL_DEPS); }}
            persist={supabase ? personalPersistFor(supabase as never) : undefined} onEditingChange={setProfileEditing}
            analytics={supabase && auth.session ? { client: supabase as never, userId: auth.session.user.id } : undefined}
            settings={supabase && auth.session ? (onBack, base) => <PersonaSettingsGate loadNames={() => loadNameContext(supabase as never, auth.session!.user.id, auth.academy!.id)}>{names =>
              <PersonaSettings client={supabase as never} userId={auth.session!.user.id} base={base} names={names} onBack={onBack} />}</PersonaSettingsGate> : undefined}
            onUrgent={kind => { if (kind === 'fee_overdue') { if (navigate('Fees')) setFeesFromOverdue(true); } else navigate(kind === 'attendance_unmarked' ? 'Schedule' : 'Post'); }}
            onAction={a => { const studioRoute = studioRouteFor(a); if (studioRoute) { setStudio(studioRoute); return; } const target = todayActionTarget(a); if (target) { if (navigate(target.screen)) { if ('listingSection' in target) setListingSection(target.listingSection); else { setMenuView(target.menuView); setAssetsOpen(true); } } return; } if (a.type === 'open:batch') { if (navigate('Students')) setOpenBatchId(a.batchId); } else if (a.type === 'open:plan') { setClassLaunch({ session: a.sessionId }); navigate('Schedule'); } else navigate(a.type === 'open:students' ? 'Students' : a.type === 'open:feedback' ? 'Speak' : a.type === 'open:page' ? 'Listing' : 'Schedule'); }} />}
          {/* FB19 C26: while the profile editor is open the rest of Today is not rendered (greeting above, cards below). */}
          {!profileEditing && <>
          {/* 15.07: in-app reminder notice, device-only, only behind the personalisedSpace flag and the coach's own opt-in toggles (all off at first). */}
          {auth.academy && supabase && <SpaceReminderNotice key={`reminders-${auth.academy.id}-${weekKey}`} kv={deviceKV} academy={auth.academy.id} timezone={auth.academy.timezone ?? 'Asia/Kolkata'}
            load={reminderInputFor(supabase as never, auth.academy.id, auth.academy.timezone ?? 'Asia/Kolkata')} onAction={() => navigate('Schedule')} />}
          {/* D-K5-ALERT part 2: urgent support cases, owner only (Admin and Coach never see it; RLS also refuses them). */}
          {auth.academy && role === 'Owner' && <OwnerNoticesCard key={`owner-notices-${auth.academy.id}`} academyId={auth.academy.id} onOpenCase={() => { navigate('Support'); setMenuView('support'); }} />}
          {/* FB16 S4c-UI (D8): owner answers coach changes; a coach sees their own requests. Quiet when there is nothing to show. */}
          {auth.academy && (role === 'Owner' || role === 'Coach') && <ConfirmChangesCard key={`changes-${auth.academy.id}-${role}`} academy={auth.academy.id} side={role === 'Owner' ? 'owner' : 'coach'} hideWhenEmpty />}
          {auth.academy && !needsYouLoading && header && <TodayTiles
            metrics={(() => { const tz = auth.academy!.timezone ?? 'Asia/Kolkata'; const all = { fees: feesMetric(header ? header.invoices : null, new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: tz }).format(new Date())), att: attendanceMetric(header?.attendance ?? null), upd: childrenUpdatedMetric(needsYouStudents, needsYouEnrolments, needsYouObservations, needsYouRecipients, tz, new Date(), !!needsYouFeedbackError || !!needsYouError) }; return tileKeysFor(role).map(k => all[k]); })()}
            next={header?.next ?? null} onMetric={setMetricOpen} onOpenClass={id => { setClassLaunch({ session: id }); navigate('Schedule'); }} />}
          {/* v4 Today order: Run one-minute class, Timing clash, Kind check-in, Speak feedback, Families, then the rest. */}
          {auth.academy && header && <OneMinuteCard next={header.next ?? null} onRun={id => { setClassLaunch({ session: id }); navigate('Schedule'); }} />}
          {auth.academy && role !== 'Coach' && <TimingClashRow counts={warningsOn(liveWeek, new Intl.DateTimeFormat('en-CA', { timeZone: auth.academy.timezone ?? 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()))} onOpen={() => { navigate('Support'); setMenuView('myweek'); }} />}
          {auth.academy && <CheckinsCard key={`checkins-${auth.academy.id}`} academy={auth.academy.id} academyName={auth.academy.name} timezone={auth.academy.timezone ?? 'Asia/Kolkata'} />}
          {auth.academy && <SpeakFeedbackCard onOpen={() => navigate('Speak')} />}{/* QA-DEF-2208: the v4 Speak screen, not the typed Post form */}
          {auth.academy && <FamiliesRing key={`families-${auth.academy.id}`} academy={auth.academy.id} onOpen={() => navigate('Families')} />}
          {auth.academy && <Spotlight academyId={auth.academy.id} timezone={auth.academy.timezone ?? 'Asia/Kolkata'} onOpen={() => navigate('Post')} />}
          {auth.academy && <LiveMyWeek key={`week-${auth.academy.id}`} academy={auth.academy} reloadKey={weekKey} onWeek={setLiveWeek} />}
          {auth.academy && <>
            <Text accessibilityRole="header" style={styles.needsYouHeading}>Needs you</Text>
            <NeedsYou
              academy={auth.academy}
              students={needsYouStudents}
              enrolments={needsYouEnrolments}
              observations={needsYouObservations}
              recipients={needsYouRecipients}
              invoices={needsYouInvoices}
              onPressFees={() => { if (navigate('Fees')) setFeesFromOverdue(true); }}
              onPress={() => navigate('NeedsFeedback')}
              loading={needsYouLoading}
              error={needsYouError}
              feedbackError={needsYouFeedbackError}
              feesError={needsYouFeesError}
              trialRequestsCount={needsYouTrials}
              parentApprovalsCount={needsYouApprovals}
              unreadMessagesCount={needsYouUnread}
              pastMissingAttendanceCount={needsYouPastMissing}
              onPressTrials={() => { if (navigate('Support')) setMenuView('trials'); }}
              onPressApprovals={() => navigate('Families')}
              onPressMessages={() => { if (navigate('Support')) setMenuView('messages'); }}
              onPressSchedule={() => navigate('Schedule')}
            />
            <VoiceDraftsRow drafts={voiceDrafts} onOpen={() => { setVoiceLaunch(voiceDrafts[0] ?? null); navigate('Post'); }} />
          </>}
          {/* Parent messages inbox item: Track B supplies src/messages/inboxToday.tsx (CoachMessagesToday); the controller wires it here. */}
          <View testID="parent-messages-slot"><CoachMessagesToday signedIn={!!auth.session} onSignIn={exitPreview ?? (() => { void auth.logout({ keepDrafts: true }); })} onOpen={(_link, student) => { setLaunchStudent(student); navigate('Students'); }} /></View>
          {auth.academy && <QuickStartGate academy={auth.academy.id} timezone={auth.academy.timezone ?? 'Asia/Kolkata'} onReady={session => { setClassLaunch({ session }); navigate('Schedule'); }} />}
          {auth.academy && <CoachWrapUp academyId={auth.academy.id} timezone={auth.academy.timezone ?? 'Asia/Kolkata'} onSchedule={() => navigate('Schedule')} onFeedback={() => navigate('Post')} />}
          {auth.academy && <FollowupsCard academy={auth.academy.id} timezone={auth.academy.timezone ?? 'Asia/Kolkata'} />}
          {auth.academy && <CoachAttendanceAlerts academyId={auth.academy.id} timezone={auth.academy.timezone ?? 'Asia/Kolkata'} academyName={auth.academy.name} />}
          {auth.academy && <CoachSignals academyId={auth.academy.id} timezone={auth.academy.timezone ?? 'Asia/Kolkata'} />}
          {auth.academy && <CoachReactions academyId={auth.academy.id} />}
          {auth.academy && <CoachAnnounce academyId={auth.academy.id} />}
          {auth.academy && role !== 'Coach' && <UnwellCard key={`unwell-${auth.academy.id}`} onChanged={() => setWeekKey(k => k + 1)} academy={auth.academy} today={localParts(new Date().toISOString(), auth.academy.timezone).date} />}
          {auth.academy && <TodayClasses key={`today-classes-${weekKey}`} academy={auth.academy} onOpen={() => navigate('Schedule')} onOpenSession={session=>{setClassLaunch({session});navigate('Schedule');}} />}
          {auth.academy&&<ParentConnectionApprovals academy={auth.academy.id} disabled={formBusy} onWorking={setFormBusy} />}
          <Text style={styles.sectionTitle}>Your teaching workspace</Text>
          {auth.academy && <View style={styles.card}>
            <Action label="Write feedback for parents" onPress={() => navigate('Post')} />
            {role !== 'Coach' && <Action label="Create a batch" onPress={() => { setLaunchBatch(true); navigate('Students'); }} secondary />}
            {role !== 'Coach' && <Action label="Schedule a class" onPress={() => { setClassLaunch({}); navigate('Schedule'); }} secondary />}
          </View>}
          {auth.academy&&<CoachSetupCard academy={auth.academy.id} onStart={()=>{setLaunchRosterSetup(true);navigate('Students');}}/>}
          {!auth.academy&&<View style={styles.card}><Text style={styles.sectionTitle}>Your classes and students belong here</Text><Text style={styles.small}>Sign in to load your academy. No sample students, attendance or parent engagement figures are shown.</Text></View>}
          </>}
        </> : screen === 'Support' && settingsOpen ? <AccountSettings onBack={() => setSettingsOpen(false)}>{auth.academy && <><DataRequestsCard key={`req-${auth.academy.id}`} academy={auth.academy.id} academyName={auth.academy.name} timezone={auth.academy.timezone ?? 'Asia/Kolkata'} /><AccountDataCard key={auth.academy.id} academy={auth.academy.id} academyName={auth.academy.name} /></>}</AccountSettings> : screen === 'Support' ? (menuView === 'root' ? <>
          <MenuList rows={[FAMILIES_ROW, WORKSHOPS_ROW]} onOpen={row => navigate(row.key === 'workshops' ? 'Workshops' : 'Families')} />
          {menuSectionsFor(role).map(section => <React.Fragment key={section.heading}>
            <Text accessibilityRole="header" style={styles.heading}>{section.heading}</Text>
            {section.heading === 'New in v3' && <View style={styles.proposedTag}><Text style={styles.proposedTagText}>New · proposed</Text></View>}
            <MenuList rows={section.rows} onOpen={openMenuRow} />
          </React.Fragment>)}
        </> : menuView === 'reports' ? <>
          <Text accessibilityRole="header" style={styles.heading}>Reports</Text>
          {auth.academy ? <><AcademyReportCard key={auth.academy.id} academy={auth.academy.id} timezone={auth.academy.timezone ?? 'Asia/Kolkata'} /><ReportsCard key={`reports-${auth.academy.id}`} academy={auth.academy.id} timezone={auth.academy.timezone ?? 'Asia/Kolkata'} /></> : <Text style={styles.small}>Sign in to load reports.</Text>}
        </> : menuView === 'messages' ? <>
          <Text accessibilityRole="header" style={styles.heading}>Messages and announcements</Text>
          <CoachMessagesToday signedIn={!!auth.session} onSignIn={exitPreview ?? (() => { void auth.logout({ keepDrafts: true }); })} onOpen={(_link, student) => { setLaunchStudent(student); navigate('Students'); }} />
          {auth.academy ? <CoachAnnounce academyId={auth.academy.id} /> : <Text style={styles.small}>Sign in to send announcements.</Text>}
        </> : menuView === 'trials' ? <>
          <Text accessibilityRole="header" style={styles.heading}>Trials</Text>
          {auth.academy && <VisitorRequestsCard academy={auth.academy.id} />}
          {auth.academy && <TrialRequestsHost key={`trials-${auth.academy.id}`} academy={auth.academy.id} academyName={auth.academy.name} />}
        </> : menuView === 'staff' ? <>
          <StaffView academy={auth.academy ?? null} />
        </> : menuView === 'myweek' ? <>
          <Text accessibilityRole="header" style={styles.heading}>My Week</Text>
          {auth.academy ? <LiveMyWeek key={auth.academy.id} academy={auth.academy} reloadKey={weekKey} /> : <Text style={styles.small}>Sign in to see your week.</Text>}
          {auth.academy && <MyWeekMore key={`myweek-more-${auth.academy.id}`} academy={auth.academy} role={role} today={localParts(new Date().toISOString(), auth.academy.timezone).date} onChanged={() => setWeekKey(k => k + 1)} />}
        </> : menuView === 'cards' ? <>
          {auth.academy ? <ChildCardsList key={auth.academy.id} academy={auth.academy.id} academyName={auth.academy.name} timezone={auth.academy.timezone ?? 'Asia/Kolkata'} disabled={false} /> : <Text style={styles.small}>Sign in to see your child cards.</Text>}
        </> : menuView === 'paths' ? <>
          {auth.academy ? <PathsView key={auth.academy.id} academy={auth.academy.id} /> : <Text style={styles.small}>Sign in to see your teaching paths.</Text>}
        </> : menuView === 'updates' ? <>
          {auth.academy ? <UpdatesView key={auth.academy.id} academy={auth.academy.id} timezone={auth.academy.timezone ?? 'Asia/Kolkata'} onWrite={() => navigate('Post')} /> : <Text style={styles.small}>Sign in to see your updates.</Text>}
        </> : menuView === 'quick' ? <>
          {auth.academy ? <QuickView key={auth.academy.id} academy={auth.academy.id} timezone={auth.academy.timezone ?? 'Asia/Kolkata'} onReady={session => { setClassLaunch({ session }); navigate('Schedule'); }} /> : <Text style={styles.small}>Sign in to start a class.</Text>}
        </> : menuView === 'settings' && pageStatsOpen && auth.session && supabase ? <>
          <PageStatsHost key={`pagestats-${auth.session.user.id}`} client={supabase as never} today={new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())} />
        </> : menuView === 'settings' && faqOpen && auth.session && supabase ? <>
          <FaqHost key={`faq-${auth.session.user.id}`} client={supabase as never} />
        </> : menuView === 'settings' && remindersOpen && auth.academy ? <>
          <RemindersHost key={`reminders-${auth.academy.id}`} academy={auth.academy.id} kv={deviceKV} syncClient={reminderSyncClient()} />
        </> : menuView === 'settings' && assetsOpen && auth.session && supabase ? <>
          <AssetHost key={`assets-${auth.session.user.id}`} role={role === 'Owner' ? 'owner' : role === 'Admin' ? 'admin' : 'coach'} load={assetLoaderFor({ client: supabase as never, userId: auth.session.user.id, coachName, origin: globalThis.location?.origin ?? '' })}
            pageOrigin={globalThis.location?.origin ?? ''} onPublish={() => { if (navigate('Listing')) setListingSection('page'); }} />
        </> : menuView === 'settings' && personaOpen && auth.session && supabase ? <>
          <PersonaSettingsHost key={auth.session.user.id} client={supabase as never} userId={auth.session.user.id} coachName={coachName} role={role === 'Owner' ? 'owner' : role === 'Admin' ? 'admin' : 'coach'}
            loadBatches={async () => auth.academy ? (await loadRoster(auth.academy.id)).batches : []}
            loadNames={async () => auth.academy ? loadNameContext(supabase as never, auth.session!.user.id, auth.academy.id) : null} onBack={() => setPersonaOpen(false)} />
        </> : menuView === 'settings' ? <>
          <Text accessibilityRole="header" style={styles.heading}>Settings and account</Text>
          <Text style={styles.subtitle}>Preferences, password, data</Text>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Your account</Text>
            <WorkspaceSwitcher current="coach" disabled={formDirty||formBusy} />
            {!exitPreview && <Action label="Settings" secondary onPress={() => setSettingsOpen(true)} />}
            <PersonaSettingsEntry onOpen={() => setPersonaOpen(true)} />
            <SpaceShareEntry role={role === 'Owner' ? 'owner' : role === 'Admin' ? 'admin' : 'coach'} onOpen={() => setAssetsOpen(true)} />
            <SpaceFaqEntry role={role === 'Owner' ? 'owner' : role === 'Admin' ? 'admin' : 'coach'} onOpen={() => setFaqOpen(true)} />
            {(role === 'Owner' || role === 'Admin') && <SpacePageStatsEntry onOpen={() => setPageStatsOpen(true)} />}
            <SpaceRemindersEntry onOpen={() => setRemindersOpen(true)} />
          </View>
          {auth.academy && <HolidaysCard academy={auth.academy.id} />}
        </> : menuView === 'support' ? <>
          <Text accessibilityRole="header" style={styles.heading}>Support and safety</Text>
          <Text style={styles.subtitle}>Cases and moderation</Text>
          <SupportLink screen="Support and safety" label="Email Parent Plus support" />
          {auth.academy ? <SupportCasesCard academy={auth.academy.id} /> : <Text style={styles.small}>Sign in to see and open your support cases. Not an emergency service. In immediate danger, call 112.</Text>}
          {devTools && <><View style={styles.card}>
            <Text style={styles.sectionTitle}>Connection status</Text>
            <View style={styles.statusRow}><Text style={styles.statusLabel}>Public configuration</Text><Text style={styles.statusValue}>{appConfig.configured ? 'Provided' : 'Not configured'}</Text></View>
            <View style={styles.statusRow}><Text style={styles.statusLabel}>Supabase connection</Text><Text style={styles.statusValue}>{auth.academy ? 'Academy loaded' : 'Not verified'}</Text></View>
            <View style={styles.statusRow}><Text style={styles.statusLabel}>Payment collection</Text><Text style={styles.statusValue}>Not enabled</Text></View>
            <Text style={styles.small}>{auth.academy ? `Academy: ${auth.academy.name}` : appConfig.configured ? 'Project settings are present. Sign in to verify your connection.' : 'The app is not connected yet. Please try again later.'}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Report a problem</Text>
            <Text style={styles.small}>Share a safe report with the Parent Plus team. Reports contain error references and app version, never student details or credentials.</Text>
            <Action label="Prepare diagnostic report" onPress={() => { void shareReport(); }} />
            <Action label="Clear local diagnostic report" secondary onPress={() => { diagnostics.clear(); setReport(''); setNotice('Local diagnostic report cleared.'); }} />
            <Text style={styles.caption}>Reports contain up to 30 safe events, saved on this device when storage is available. Saved events older than 14 days are removed when restored. Sign-out clears them. Remote/native crash monitoring is not connected.</Text>
          </View>
          {appConfig.environment !== 'production' && <View style={styles.devCard}>
            <Text style={styles.sectionTitle}>Development checks</Text>
            <Text style={styles.small}>These controls intentionally exercise error handling. They are excluded when the app environment is production.</Text>
            <Action label="Run safe error check" secondary onPress={runDiagnostic} />
            <Action label="Test screen recovery" secondary onPress={() => setCrash(true)} />
          </View>}
          </>}
          {!!notice && <Text style={styles.notice}>{notice}</Text>}
          <FontLicense />
          {devTools && !!report && <View style={styles.card}><Text style={styles.sectionTitle}>Sanitized report</Text><Text selectable testID="diagnostic-report" style={styles.report}>{report}</Text></View>}
        </> : <>
          <Text accessibilityRole="header" style={styles.heading}>{notBuiltTitle}</Text>
          <View style={styles.empty}>
            <PrototypeIcon name="star" size={38} color={c.sky}/>
            <Text style={styles.sectionTitle}>Not built yet</Text>
            <Text style={styles.emptyBody}>This part of Coach Plus V3 is planned but does not exist in the app yet. Nothing here is saved or sent.</Text>
            <Action label="Back to the menu" secondary onPress={() => setMenuView('root')} />
          </View>
        </>) : screen === 'NeedsFeedback' && auth.academy ? <NeedsFeedbackList academy={auth.academy} students={needsYouStudents} enrolments={needsYouEnrolments} observations={needsYouObservations} recipients={needsYouRecipients}
          error={needsYouError ?? needsYouFeedbackError} onPick={id => { void openFeedbackFor(id); }} /> : screen === 'Speak' && auth.academy ? <SpeakLauncher key={auth.academy.id} academy={auth.academy.id} timezone={auth.academy.timezone ?? 'Asia/Kolkata'} online={online} onClose={() => navigate('Today')} onOpenProfile={() => navigate('Students')} coachName={coachName} academyName={auth.academy.name} /> : screen === 'Families' && auth.academy ? <FamiliesMount key={auth.academy.id} academy={auth.academy.id} academyName={auth.academy.name} coachName={coachName} /> : screen === 'Workshops' && auth.academy ? <WorkshopsSection key={auth.academy.id} academy={auth.academy.id} students={needsYouStudents.filter(x => !x.archived_at).map(x => ({ id: x.id, name: x.name }))} disabled={formBusy} /> : screen === 'Camps' && auth.academy ? <PacksTermsCamps key={auth.academy.id} academy={auth.academy.id} db={supabase as never} today={new Intl.DateTimeFormat('en-CA', { timeZone: auth.academy.timezone || 'Asia/Kolkata' }).format(new Date())} /> : screen === 'Profile' && auth.session ? <ProviderProfileScreen key={auth.session.user.id} /> : screen === 'Listing' && auth.session ? <ListingScreen key={`${auth.session.user.id}:${listingSection}`} initialSection={listingSection} onOpenProfile={() => navigate('Profile')} /> : screen === 'Fees' && auth.academy && auth.session ? <><FeesScreen key={auth.academy.id} initialFilter={feesFromOverdue ? 'Overdue' : 'All'} academy={auth.academy} owner={auth.session.user.id} onDirtyChange={setFormDirty} onBusyChange={setFormBusy} onViewChange={scrollToTop} /></> : screen === 'Post' && auth.academy && auth.session ? <ObservationsScreen initialClass={feedbackLaunch} onLaunchHandled={feedbackLaunchHandled} voiceDraft={voiceLaunch} onVoiceDraftHandled={voiceLaunchHandled} key={auth.academy.id} academy={auth.academy} owner={auth.session.user.id} leaveIntent={leaveIntent} onKeepFailed={setNotice} onDirtyChange={setFormDirty} onBusyChange={setFormBusy} onViewChange={scrollToTop} onOpenProfile={() => navigate('Students')} coachName={coachName} /> : screen === 'Schedule' && auth.academy && auth.session ? <ClassesScreen key={auth.academy.id} startWithCreate={!!classLaunch&&!classLaunch.session} initialSession={classLaunch?.session} initialBatch={classLaunch?.batch} initialSlot={classLaunch?.slot} timeEntry={sessionId => <SpaceTimeEntry onOpen={() => { if (navigate('Today')) setStudio({ kind: 'scheduleChange', sessionId }); }} />} onWriteFeedback={(session,students)=>{setFeedbackLaunch({session,students});navigate('Post');}} academy={auth.academy} owner={auth.session.user.id} onDirtyChange={setFormDirty} onBusyChange={setFormBusy} onViewChange={scrollToTop} /> : screen === 'Students' && auth.academy ? <RosterScreen key={auth.academy.id} {...({ openBatchId, onBatchOpened: () => setOpenBatchId(null) } as object)} templateTools={b => <BatchTemplateTools academy={auth.academy!.id} kv={deviceStorage as never} batch={b} timezone={auth.academy!.timezone ?? 'Asia/Kolkata'} />} repeatTemplates={p => <BatchTemplateApplyList academy={auth.academy!.id} kv={deviceStorage as never} disabled={p.disabled} onApply={p.onApply} />} templatePicker={p => <BatchTemplatePicker academy={auth.academy!.id} kv={deviceStorage as never} disabled={p.disabled} onPick={p.onPick} />} openStudentId={launchStudent} onStudentOpened={()=>setLaunchStudent(null)} academy={auth.academy.id} academyName={auth.academy.name} timezone={auth.academy.timezone} startWithScan={launchRosterSetup} startWithBatch={launchBatch} initialBatchName={launchBatchName} onScheduleBatch={batch => { setClassLaunch({batch}); navigate('Schedule'); }} onLaunchHandled={rosterLaunchHandled} onDirtyChange={setFormDirty} onBusyChange={setFormBusy} onViewChange={scrollToTop} /> : <>
          <Text style={styles.eyebrow}>{screen === 'Post' ? 'CLASS UPDATES' : screen.toUpperCase()}</Text>
          <Text accessibilityRole="header" style={styles.heading}>{stages[screen].title}</Text>
          <Text style={styles.subtitle}>{stages[screen].body}</Text>
          <View style={styles.empty}>
            <PrototypeIcon name={glyphs[screen]??'star'} size={38} color={c.sky}/>
            <Text style={styles.sectionTitle}>Coming in the next modules</Text>
            <Text style={styles.emptyBody}>{stages[screen].detail}</Text>
            <Action label="View setup status" secondary onPress={() => navigate('Support')} />
          </View>
        </>}
        <Text style={styles.footer}>Thoughtful teaching starts with the little things.</Text>
      </View></ScrollView>
      {/* Founder 17 Dec: Sign out is always visible at the bottom of the menu (pinned outside the scrolling list), and only there. */}
      {screen === 'Support' && !settingsOpen && menuView === 'root' && <View testID="menu-signout-dock" style={styles.signOutDock}><MenuSignOut exitPreview={exitPreview} /></View>}
      <CoachBottomNav role={role} current={screen} onSelect={navigate} />
      <ConfirmDialog visible={pendingNavigation !== null} title="Leave your unsaved changes?" message={screen === 'Post' ? 'Your latest edits have not been saved on this device. Keep editing and retry saving, or leave and lose these latest edits. The note already saved on this device is kept as a draft for your academy and stays on this device. Nothing is shared with parents.' : screen === 'Schedule' ? 'Unsaved edits will be discarded. Attendance drafts already saved on this device are retained.' : 'Your changes have not been saved. Keep editing or discard this form before leaving.'}
        confirmLabel="Discard and leave" cancelLabel="Keep editing" onCancel={() => setPendingNavigation(null)}
        onConfirm={() => { if (pendingNavigation) { setFormDirty(false); if (pendingNavigation !== 'Schedule') setClassLaunch(null); if (pendingNavigation !== screen) leaveIntent.current = true; if (!v6?.take(pendingNavigation)) setScreen(pendingNavigation); setPendingNavigation(null); } }} />
    </View>
  </SafeAreaView></SpaceFlagProvider>;
}

// AuthProvider owns identity/data readiness; AuthGate decides which screen is safe to show.
// This React error boundary cannot catch every Android native crash.
captureCoachInvite(); // FB16 S4b-UI: same for a coach invite (kept in this tab only, off the address bar)
captureInvite(); // G7 step 2: keep an assistant invite token across sign-in, off the address bar (module load, before any gate mounts)
// Without these the browser shows an empty screen until the safe area has been measured (V6: no empty frame while opening). What is measured afterwards replaces them.
const FIRST_FRAME = initialWindowMetrics ?? { insets: { top: 0, right: 0, bottom: 0, left: 0 }, frame: { x: 0, y: 0, width: globalThis.innerWidth ?? 0, height: globalThis.innerHeight ?? 0 } };
function PublicGround() { const { c: look } = useLook(); return <View testID="public-ground" style={{flex:1,backgroundColor:look.base}} />; }
export default function App() {
  const [fontsLoaded,fontError] = useFonts([{fontFamily:'Bricolage',fontDefinitions:[{path:require('./assets/fonts/BricolageGrotesque.ttf'),weight:'200 800'}]},
    {fontFamily:V6_FONT,fontDefinitions:[{path:require('./assets/fonts/PlusJakartaSans_400Regular.ttf'),weight:400},{path:require('./assets/fonts/PlusJakartaSans_500Medium.ttf'),weight:500},{path:require('./assets/fonts/PlusJakartaSans_600SemiBold.ttf'),weight:600},{path:require('./assets/fonts/PlusJakartaSans_700Bold.ttf'),weight:700},{path:require('./assets/fonts/PlusJakartaSans_800ExtraBold.ttf'),weight:800}]}]);
  useEffect(() => { void diagnostics.connect(deviceStorage); }, []);
  let parentRoute = process.env.EXPO_PUBLIC_APP_MODULE === 'parent';
  if (Platform.OS === 'web') {
    parentRoute = parentRoute || globalThis.location.pathname.startsWith('/parent');
    if (globalThis.location.pathname.startsWith('/auth')) {
      const returnModule=new URLSearchParams(globalThis.location.search).get('module');
      if(returnModule==='coach'||returnModule==='parent')parentRoute=process.env.EXPO_PUBLIC_APP_MODULE==='parent'||returnModule==='parent';
      else try { parentRoute = parentRoute || globalThis.sessionStorage.getItem('parentplus.auth.return-module') === 'parent'; } catch { /* A normal sign-in remains available. */ }
    }
  }
  // /c/<token> always; /c/<slug> only with the V4+ flag on (D-V4P-03). Worked out first: a parent never sees the coach app's opening, only the dark ground (QA-DEF-13509).
  const sharedRef = Platform.OS === 'web' ? publicRefFromPath(globalThis.location.pathname) : null;
  if (!fontsLoaded && !fontError && sharedRef) return <PrototypeFrame variant="parent"><PublicGround /></PrototypeFrame>;
  if (!fontsLoaded && !fontError && coachV6() && !parentRoute) return <PrototypeFrame variant="coach"><SafeAreaProvider initialMetrics={FIRST_FRAME}><Opening /></SafeAreaProvider></PrototypeFrame>;
  if (!fontsLoaded && !fontError) return <View style={{flex:1,backgroundColor:c.background,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text}}>{parentRoute ? 'Loading Parent Plus…' : 'Loading Coach Plus…'}</Text></View>;
  if (Platform.OS === 'web' && appConfig.environment !== 'production') { const query = new URLSearchParams(globalThis.location.search); if (query.has('v6parts')) return <React.Suspense fallback={null}><V6Sample query={query} /></React.Suspense>; }
  const V6Public = coachV6() ? publicPage() : null;
  if (sharedRef && V6Public) return <PrototypeFrame variant="parent"><V6Public pageRef={sharedRef} /></PrototypeFrame>;
  if (sharedRef) return <PrototypeFrame variant="parent"><PublicCoachPage pageRef={sharedRef} /></PrototypeFrame>;
  if (parentRoute) return <PrototypeFrame variant="parent"><React.Suspense fallback={<View style={{flex:1,backgroundColor:c.background,alignItems:'center',justifyContent:'center'}}><Text style={{color:c.text}}>Loading Parent Plus…</Text></View>}><ParentApp /></React.Suspense></PrototypeFrame>;
  return <PrototypeFrame variant="coach"><SafeAreaProvider initialMetrics={FIRST_FRAME}><ErrorBoundary coach><FeedbackProvider><AuthProvider><V6Look><AuthGate render={exitPreview => <V6Shell earlier={v6 => <AppContent exitPreview={exitPreview} v6={v6} />} />} /></V6Look></AuthProvider></FeedbackProvider></ErrorBoundary></SafeAreaProvider></PrototypeFrame>;
}

const styles = StyleSheet.create({
  safe: { flex:1, backgroundColor:c.background }, shell:{flex:1,width:'100%',alignSelf:'center'},
  header:{paddingHorizontal:18,paddingTop:12,paddingBottom:6,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  brandRow:{flexDirection:'row',alignItems:'center',gap:9},brandIcon:{width:30,height:30,borderRadius:10,backgroundColor:c.white,alignItems:'center',justifyContent:'center'},
  brand:{fontSize:15,color:c.white,fontWeight:'800'},brandSub:{fontSize:10.5,color:c.muted,fontWeight:'700',marginTop:1},
  supportIcon:{width:40,height:40,borderRadius:14,backgroundColor:c.surface,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:c.outline},
  signOutDock:{paddingHorizontal:18,paddingBottom:8,paddingTop:6,borderTopWidth:1,borderTopColor:c.border,backgroundColor:c.background,flexShrink:0,zIndex:2},
  scrollContent:{paddingBottom:24},content:{paddingHorizontal:18,paddingTop:10,gap:12},
  proposedTag:{alignSelf:'flex-start',backgroundColor:c.grape,borderRadius:10,paddingHorizontal:8,paddingVertical:2,marginTop:-6},proposedTagText:{color:c.black,fontSize:11,fontWeight:'800'},
  
  eyebrow:{fontSize:10,fontWeight:'800',letterSpacing:1.5,color:c.sky,marginTop:10},heading:{fontSize:30,lineHeight:31.5,fontWeight:'700',letterSpacing:-1.2,color:c.white},
  subtitle:{fontSize:13,lineHeight:18.2,color:c.muted},needsYouHeading:{fontSize:15.5,fontWeight:'700',letterSpacing:-0.2,color:c.white,marginTop:10},needsYouError:{fontSize:12.5,lineHeight:19,color:c.rose,marginTop:6},
  button:{backgroundColor:c.white,paddingVertical:13,paddingHorizontal:16,minHeight:44,borderRadius:14,alignItems:'center',justifyContent:'center'},
  buttonLabel:{color:c.black,fontSize:13.5,fontWeight:'800'},secondary:{backgroundColor:c.raised},secondaryLabel:{color:c.white},pressed:{opacity:0.75},
  sectionTitle:{fontSize:15.5,fontWeight:'700',color:c.white,letterSpacing:-.2},small:{fontSize:13,lineHeight:20,color:c.muted},
  card:{backgroundColor:c.surface,borderWidth:1,borderColor:c.border,borderRadius:18,padding:14,gap:10},statusRow:{flexDirection:'row',justifyContent:'space-between',gap:10,flexWrap:'wrap'},
  statusLabel:{color:c.muted,fontSize:12},statusValue:{color:c.white,fontSize:12,fontWeight:'700'},caption:{color:c.muted,fontSize:11,lineHeight:17},
  devCard:{backgroundColor:c.surface,padding:14,borderRadius:18,gap:12,borderWidth:1,borderColor:c.border},notice:{padding:12,color:c.sky,backgroundColor:c.raised,lineHeight:20,borderRadius:14},
  report:{fontFamily:Platform.OS==='ios'?'Menlo':'monospace',fontSize:11,lineHeight:18,color:c.white},empty:{backgroundColor:c.surface,padding:18,borderRadius:18,gap:14,borderWidth:1,borderColor:c.border,marginTop:12},
  emptyBody:{color:c.muted,fontSize:13,lineHeight:20},footer:{color:c.dim,fontSize:10,textAlign:'center',paddingVertical:12},
});
