// P296 round 8: the S1 and S2 the report still lists as open, on v6/batch-dec24h at 4716ad913. WRITTEN AND COMMITTED BEFORE THE RUN. Expected = the "Expected" column of each row in testing/QA_SESSION_STATE.md.
// 13739, 13740 and 13741 are P280's to judge.
export const OLD = {
  'QA-DEF-13701': 'A child typed in one script and named in the other: refused or asked, both ways, by the app and by the database; the lines of the finding',
  'QA-DEF-13702': 'Bengali endings on names in -জিৎ, and ज्योत्सना for ज्योत्स्ना: refused or asked',
  'QA-DEF-13719': 'Last names of three letters in the other script (दास, राव, सेन, राय, দের): refused or asked; दस is not',
  'QA-DEF-13720': 'Urdu against Devanagari and between other Indian scripts: refused or asked, both ways',
  'QA-DEF-13583': 'At most a few in a hundred everyday sentences refused, each only for a word that is exactly the name; the screen shows the word',
  'QA-DEF-13616': 'As in rounds 4 and 5: the shown lesson stays when the class begins; after it began it is also saved (NRTY-02, 13736)',
  'QA-DEF-13415': 'As in round 5: words by coach type stand in their places',
  'QA-DEF-12905': 'V6 off: Schedule, repeat a class weekly, Create: the class stands in the list of the day without another tap; V6: a class added in Classes stands there at once',
  'QA-DEF-13003': 'V6 off: "Classes at my place" chosen: contrast of 4.5 to 1 or more; V6 has its own page screen',
  'QA-DEF-6205': 'V6 off: Mark this day as a holiday, cancel_class refused: a message stays, the class is still listed as on',
  'QA-DEF-4101': 'V6: the answer to Students is held back or fails: a message with a way to try again, nothing stays locked; the same while saving a student',
  'QA-DEF-2001, 2702, 502, 5211, 5505, 5805, 5901': 'Earlier evidence is opened and read, the code is still there; what can be asked of the local services is asked again',
} as const;
