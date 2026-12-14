export interface ScheduleDateOption {
  isoDate: string; // YYYY-MM-DD in local time
  offsetDays: number;
  dayPrefix: string; // 'Today', 'Tomorrow', or weekday like 'Wed'
  dateShort: string; // e.g., '16 Dec'
  label: string; // e.g., 'Tomorrow, 16 Dec'
}

export interface TimeSlotOption {
  minutes: number; // minutes from midnight, e.g., 630 = 10:30 AM
  label: string; // e.g., '10:30 AM'
  disabled: boolean;
}

export type QuickSchedulePreset = 'in_2_hours' | 'in_4_hours' | 'tomorrow' | 'custom';

// Kream's Bakery operating hours: 10:30 AM (630) to 11:00 PM (1380)
export const BAKERY_OPEN_MINUTES = 10 * 60 + 30; // 10:30 AM
export const BAKERY_CLOSE_MINUTES = 23 * 60; // 11:00 PM
export const SLOT_STEP_MINUTES = 30;
export const DEFAULT_TOMORROW_MINUTES = 18 * 60 + 30; // 6:30 PM

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toLocalIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const hours24 = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${pad2(mins)} ${period}`;
}

/**
 * Generates Today + next 7 days (8 selectable dates total).
 */
export function getScheduleDateOptions(now: Date = new Date()): ScheduleDateOption[] {
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const options: ScheduleDateOption[] = [];

  for (let offset = 0; offset <= 7; offset += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + offset);
    const isoDate = toLocalIsoDate(d);
    const dateShort = d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    });
    const dayPrefix =
      offset === 0
        ? 'Today'
        : offset === 1
          ? 'Tomorrow'
          : d.toLocaleDateString('en-IN', { weekday: 'short' });

    options.push({
      isoDate,
      offsetDays: offset,
      dayPrefix,
      dateShort,
      label: `${dayPrefix}, ${dateShort}`,
    });
  }

  return options;
}

/**
 * Generates 30-minute time slots strictly within 10:30 AM – 11:00 PM.
 * Disables past times when Today is selected.
 */
export function getTimeSlotOptions(
  selectedIsoDate: string,
  now: Date = new Date()
): TimeSlotOption[] {
  const todayIso = toLocalIsoDate(now);
  const isToday = selectedIsoDate === todayIso;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const slots: TimeSlotOption[] = [];
  for (
    let m = BAKERY_OPEN_MINUTES;
    m <= BAKERY_CLOSE_MINUTES;
    m += SLOT_STEP_MINUTES
  ) {
    const disabled = isToday && m <= nowMinutes;
    slots.push({
      minutes: m,
      label: formatMinutesToTime(m),
      disabled,
    });
  }
  return slots;
}

/**
 * Rounds up a target minute-of-day to the next 30-minute operating slot on Today,
 * or returns null if it falls past 11:00 PM closing.
 */
export function getTodayOffsetSlotMinutes(
  hoursAhead: number,
  now: Date = new Date()
): number | null {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const targetRaw = nowMinutes + hoursAhead * 60;
  const roundedUp = Math.ceil(targetRaw / SLOT_STEP_MINUTES) * SLOT_STEP_MINUTES;
  const clampedStart = Math.max(BAKERY_OPEN_MINUTES, roundedUp);
  if (clampedStart > BAKERY_CLOSE_MINUTES) {
    return null;
  }
  return clampedStart;
}

export function formatScheduledSlotLabel(
  isoDate: string,
  minutes: number,
  now: Date = new Date()
): string {
  const dateOptions = getScheduleDateOptions(now);
  const match = dateOptions.find((d) => d.isoDate === isoDate);
  const dateLabel = match ? match.label : isoDate;
  return `${dateLabel} at ${formatMinutesToTime(minutes)}`;
}

/**
 * Computes a sensible initial future schedule slot:
 * - Tries "In 2 Hours" today if within 10:30 AM – 11:00 PM
 * - Else falls back to earliest available future slot today
 * - Else defaults to Tomorrow at 6:30 PM
 */
export function getDefaultScheduleSelection(now: Date = new Date()): {
  isoDate: string;
  minutes: number;
  slotLabel: string;
  preset: QuickSchedulePreset;
} {
  const dates = getScheduleDateOptions(now);
  const today = dates[0];
  const tomorrow = dates[1];

  const in2Hours = getTodayOffsetSlotMinutes(2, now);
  if (in2Hours !== null) {
    return {
      isoDate: today.isoDate,
      minutes: in2Hours,
      slotLabel: formatScheduledSlotLabel(today.isoDate, in2Hours, now),
      preset: 'in_2_hours',
    };
  }

  const todaySlots = getTimeSlotOptions(today.isoDate, now);
  const firstOpenToday = todaySlots.find((s) => !s.disabled);
  if (firstOpenToday) {
    return {
      isoDate: today.isoDate,
      minutes: firstOpenToday.minutes,
      slotLabel: formatScheduledSlotLabel(
        today.isoDate,
        firstOpenToday.minutes,
        now
      ),
      preset: 'custom',
    };
  }

  return {
    isoDate: tomorrow.isoDate,
    minutes: DEFAULT_TOMORROW_MINUTES,
    slotLabel: formatScheduledSlotLabel(
      tomorrow.isoDate,
      DEFAULT_TOMORROW_MINUTES,
      now
    ),
    preset: 'tomorrow',
  };
}
