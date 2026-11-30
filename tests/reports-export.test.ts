// Pure rules for RP-01..04. Fictional data only.
import { describe, expect, it } from 'vitest';
import { csvForFile, REPORTS, attendanceReport, enrolmentReport, collectionReport, neutralise, toCsv, EXPORT_CAP } from '../src/reports/reportRules';

describe('reports', () => {
  it('RP-01 three reports each with a one-line definition', () => {
    expect(REPORTS.map(r => r.key)).toEqual(['Attendance', 'Enrolment', 'Collection']);
    for (const r of REPORTS) { expect(r.definition.length).toBeGreaterThan(10); expect(r.definition).not.toContain('\n'); }
  });
  const sessions = [{ id: 's1', batch_id: 'b', starts_at: '2026-11-10T10:00:00Z' }, { id: 's2', batch_id: 'b', starts_at: '2026-11-12T10:00:00Z' }];
  const students = [{ id: 'a', name: 'Fictional Ria' }, { id: 'z', name: '=HYPERLINK("x")' }];
  const batches = [{ id: 'b', name: 'Clay' }];
  it('RP-02 one row per mark; excused stays excused; tally matches the rows', () => {
    const marks = [{ session_id: 's1', student_id: 'a', status: 'present' }, { session_id: 's2', student_id: 'a', status: 'excused' }, { session_id: 's2', student_id: 'z', status: 'absent' }];
    const r = attendanceReport(sessions, marks, students, batches, 'Asia/Kolkata');
    expect(r.rows.length).toBe(4); expect(r.rows[0]).toEqual(['Date', 'Batch', 'Child', 'Mark']);
    expect(r.tally).toEqual({ present: 1, excused: 1, absent: 1 }); expect(Object.values(r.tally).reduce((a, b) => a + b, 0)).toBe(r.rows.length - 1);
  });
  it('RP-02 marks for unknown sessions or children are dropped, not shown as blanks', () => {
    const r = attendanceReport(sessions, [{ session_id: 'nope', student_id: 'a', status: 'present' }, { session_id: 's1', student_id: 'ghost', status: 'present' }], students, batches, 'Asia/Kolkata');
    expect(r.rows.length).toBe(1);
  });
  it('RP-01 enrolment: current enrolments only, one row per child per batch', () => {
    const r = enrolmentReport([{ student_id: 'a', batch_id: 'b', starts_on: '2026-01-01', ends_on: null }, { student_id: 'z', batch_id: 'b', starts_on: '2026-01-01', ends_on: '2026-06-01' }, { student_id: 'a', batch_id: 'b', starts_on: '2027-01-01', ends_on: null }], students.map(s => ({ ...s, archived_at: null })), batches, '2026-11-30');
    expect(r.rows).toEqual([['Child', 'Batch', 'Since'], ['Fictional Ria', 'Clay', '2026-01-01']]);
  });
  it('RP-03 collection: invoiced, paid and balance in rupees; never negative; empty is empty', () => {
    const inv = [{ id: 'i1', enrolment_id: 'e1', billing_month: '2026-11-01', amount_paise: 150000 }, { id: 'i2', enrolment_id: 'e1', billing_month: '2026-10-01', amount_paise: 100000 }];
    const pay = [{ invoice_id: 'i1', amount_paise: 50000 }, { invoice_id: 'i1', amount_paise: 25000 }, { invoice_id: 'i2', amount_paise: 130000 }];
    const r = collectionReport(inv, pay, { e1: 'Fictional Ria' });
    expect(r.rows[1]).toEqual(['Fictional Ria', '2026-11', '1500.00', '750.00', '750.00']);
    expect(r.rows[2]).toEqual(['Fictional Ria', '2026-10', '1000.00', '1300.00', '0.00']);
    expect(r.tally).toEqual({ 'Invoiced ₹': 2500, 'Paid ₹': 2050 });
    expect(collectionReport([], [], {}).rows.length).toBe(1);
  });
});
describe('csv export', () => {
  it('RP-04 formula-looking cells are neutralised', () => { for (const v of ['=1+1', '+1', '-1', '@x', '\tx', '\rx']) expect(neutralise(v)).toBe(`'${v}`); expect(neutralise('Clay')).toBe('Clay'); expect(neutralise(5)).toBe('5'); });
  it('RP-04 quotes, commas and newlines are escaped; rows end with CRLF', () => {
    expect(toCsv([['a', 'b,c', 'd"e', 'f\ng']])).toBe('a,"b,c","d""e","f\ng"\r\n');
  });
  it('RP-04 an export is capped at 5000 data rows and says so', () => {
    const rows: (string | number)[][] = [['H']]; for (let i = 0; i < EXPORT_CAP + 10; i++) rows.push([String(i)]);
    const out = toCsv(rows); expect(out.split('\r\n').length).toBe(EXPORT_CAP + 1 + 1 + 1); expect(out).toContain('Export limited to');
  });
});

describe('review fixes', () => {
  it('MED-2 file CSV starts with a UTF-8 byte-order mark so Excel shows ₹ and non-English names', () => { expect(csvForFile('a\r\n').charCodeAt(0)).toBe(0xFEFF); expect(csvForFile('a\r\n').slice(1)).toBe('a\r\n'); });
  it('MED-3 attendance definition says it covers the last 90 days', () => expect(REPORTS[0].definition).toContain('last 90 days'));
  it('LOW-7 marks on cancelled sessions are left out of the attendance report', () => {
    const r = attendanceReport([{ id: 's1', batch_id: 'b', starts_at: '2026-11-10T10:00:00Z', status: 'cancelled' }, { id: 's2', batch_id: 'b', starts_at: '2026-11-12T10:00:00Z', status: 'completed' }], [{ session_id: 's1', student_id: 'a', status: 'present' }, { session_id: 's2', student_id: 'a', status: 'present' }], [{ id: 'a', name: 'Fictional Ria' }], [{ id: 'b', name: 'Clay' }], 'Asia/Kolkata');
    expect(r.rows.length).toBe(2);
  });
});
