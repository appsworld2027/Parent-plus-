// P280 finding 22: once the week is saved it is no longer "Your week" to confirm or edit; the page snapshot still knows it. Fictional data only.
import { describe, expect, test, vi } from 'vitest';
vi.mock('../../src/v6/week/service', () => ({ loadCoachFacts: async () => null }));
vi.mock('expo-secure-store', () => ({ getItemAsync: async () => null, setItemAsync: async () => {}, deleteItemAsync: async () => {} }));
import { settle, setWeek, weekState } from '../../src/v6/week/store';
import { parseWeek } from '../../src/v6/week/week';

describe('the week between the four screens', () => {
  test('saving empties what is waiting and remembers what was saved', () => {
    const week = parseWeek('Mon 4pm Art, Tue 5pm Clay'); setWeek(week); settle(week, week);
    expect(weekState().week).toEqual([]); expect(weekState().saved).toEqual(week);
  });
  test('a class added afterwards waits on its own, and saving it keeps both', () => {
    const more = parseWeek('Sat 10am Craft'); setWeek(more); expect(weekState().week).toEqual(more); settle(more, more);
    expect(weekState().saved.map(s => s.name)).toEqual(['Art', 'Clay', 'Craft']);
  });
  test('saving the same sitting twice does not list it twice', () => { const again = parseWeek('Sat 10am Craft'); settle(again, again); expect(weekState().saved).toHaveLength(3); });
});
