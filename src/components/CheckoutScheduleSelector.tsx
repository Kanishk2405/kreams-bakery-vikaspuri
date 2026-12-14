import { useMemo, useRef, useState } from 'react';
import { Calendar, CalendarClock, ChevronDown, Clock, Zap } from 'lucide-react';
import type { FulfillmentMode } from '../types/store';
import {
  DEFAULT_TOMORROW_MINUTES,
  formatScheduledSlotLabel,
  getScheduleDateOptions,
  getTimeSlotOptions,
  getTodayOffsetSlotMinutes,
  type QuickSchedulePreset,
} from '../utils/scheduling';

interface CheckoutScheduleSelectorProps {
  fulfillment: FulfillmentMode;
  isScheduled: boolean;
  scheduledDate: string;
  scheduledTimeMinutes: number;
  scheduledSlot: string;
  scheduleError?: string;
  onModeChange: (isScheduled: boolean) => void;
  onScheduleChange: (next: {
    isoDate: string;
    minutes: number;
    slotLabel: string;
  }) => void;
}

export function CheckoutScheduleSelector({
  fulfillment,
  isScheduled,
  scheduledDate,
  scheduledTimeMinutes,
  scheduledSlot,
  scheduleError,
  onModeChange,
  onScheduleChange,
}: CheckoutScheduleSelectorProps) {
  const [activePreset, setActivePreset] =
    useState<QuickSchedulePreset>('in_2_hours');
  const dateSelectRef = useRef<HTMLSelectElement | null>(null);

  const now = useMemo(() => new Date(), [isScheduled, scheduledDate]);
  const dateOptions = useMemo(() => getScheduleDateOptions(now), [now]);
  const timeSlots = useMemo(
    () => getTimeSlotOptions(scheduledDate, now),
    [scheduledDate, now]
  );

  const in2HoursMinutes = useMemo(() => getTodayOffsetSlotMinutes(2, now), [now]);
  const in4HoursMinutes = useMemo(() => getTodayOffsetSlotMinutes(4, now), [now]);

  const todayOption = dateOptions[0];
  const tomorrowOption = dateOptions[1];

  const hasValidSlotForDate = useMemo(
    () =>
      timeSlots.some(
        (slot) => slot.minutes === scheduledTimeMinutes && !slot.disabled
      ),
    [timeSlots, scheduledTimeMinutes]
  );

  const handleSelectPreset = (preset: QuickSchedulePreset) => {
    setActivePreset(preset);
    const freshNow = new Date();
    const freshDates = getScheduleDateOptions(freshNow);

    if (preset === 'in_2_hours') {
      const m = getTodayOffsetSlotMinutes(2, freshNow);
      if (m === null) return;
      const iso = freshDates[0].isoDate;
      onScheduleChange({
        isoDate: iso,
        minutes: m,
        slotLabel: formatScheduledSlotLabel(iso, m, freshNow),
      });
      return;
    }

    if (preset === 'in_4_hours') {
      const m = getTodayOffsetSlotMinutes(4, freshNow);
      if (m === null) return;
      const iso = freshDates[0].isoDate;
      onScheduleChange({
        isoDate: iso,
        minutes: m,
        slotLabel: formatScheduledSlotLabel(iso, m, freshNow),
      });
      return;
    }

    if (preset === 'tomorrow') {
      const iso = freshDates[1].isoDate;
      const m = DEFAULT_TOMORROW_MINUTES;
      onScheduleChange({
        isoDate: iso,
        minutes: m,
        slotLabel: formatScheduledSlotLabel(iso, m, freshNow),
      });
      return;
    }

    // Custom Date & Time
    dateSelectRef.current?.focus();
  };

  const handleDateSelect = (nextIsoDate: string) => {
    setActivePreset('custom');
    const freshNow = new Date();
    const nextSlots = getTimeSlotOptions(nextIsoDate, freshNow);
    const currentStillValid = nextSlots.some(
      (s) => s.minutes === scheduledTimeMinutes && !s.disabled
    );
    const firstAvailable = nextSlots.find((s) => !s.disabled);
    const resolvedMinutes = currentStillValid
      ? scheduledTimeMinutes
      : (firstAvailable?.minutes ?? scheduledTimeMinutes);

    onScheduleChange({
      isoDate: nextIsoDate,
      minutes: resolvedMinutes,
      slotLabel: firstAvailable || currentStillValid
        ? formatScheduledSlotLabel(nextIsoDate, resolvedMinutes, freshNow)
        : '',
    });
  };

  const handleTimeSelect = (nextMinutes: number) => {
    setActivePreset('custom');
    const freshNow = new Date();
    onScheduleChange({
      isoDate: scheduledDate,
      minutes: nextMinutes,
      slotLabel: formatScheduledSlotLabel(scheduledDate, nextMinutes, freshNow),
    });
  };

  const isIn2HoursActive =
    activePreset === 'in_2_hours' &&
    scheduledDate === todayOption.isoDate &&
    in2HoursMinutes !== null &&
    scheduledTimeMinutes === in2HoursMinutes;

  const isIn4HoursActive =
    activePreset === 'in_4_hours' &&
    scheduledDate === todayOption.isoDate &&
    in4HoursMinutes !== null &&
    scheduledTimeMinutes === in4HoursMinutes;

  const isTomorrowActive =
    activePreset === 'tomorrow' && scheduledDate === tomorrowOption.isoDate;

  const isCustomActive =
    !isIn2HoursActive && !isIn4HoursActive && !isTomorrowActive;

  return (
    <div className="space-y-3" aria-label="Order timing">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#6D544C]">
          Order Timing
        </span>
        <span className="text-[11px] font-medium text-[#6D544C]">
          10:30 AM – 11:00 PM
        </span>
      </div>

      {/* Timing Mode Toggle */}
      <div
        className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        role="radiogroup"
        aria-label="Choose instant or scheduled timing"
      >
        {/* Option 1 (Default): Instant / Standard */}
        <button
          type="button"
          role="radio"
          aria-checked={!isScheduled}
          onClick={() => onModeChange(false)}
          className={`flex min-h-[54px] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
            !isScheduled
              ? 'border-[#D32F2F] bg-white ring-1 ring-[#D32F2F]'
              : 'border-[#EADFD4] bg-white hover:border-[#3E2723]/30'
          }`}
        >
          <Zap
            className={`h-4 w-4 shrink-0 ${
              !isScheduled ? 'text-[#D32F2F]' : 'text-[#6D544C]'
            }`}
            aria-hidden="true"
          />
          <div className="leading-tight">
            <p className="text-xs font-semibold text-[#3E2723]">
              Instant / Standard
            </p>
            <p className="mt-0.5 text-[11px] text-[#6D544C]">
              {fulfillment === 'delivery'
                ? 'In 30–40 mins'
                : 'Ready in 15–20 mins'}
            </p>
          </div>
        </button>

        {/* Option 2: Schedule for Later */}
        <button
          type="button"
          role="radio"
          aria-checked={isScheduled}
          onClick={() => onModeChange(true)}
          className={`flex min-h-[54px] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
            isScheduled
              ? 'border-[#4F46E5] bg-[#EEF2FF]/60 ring-1 ring-[#4F46E5]'
              : 'border-[#EADFD4] bg-white hover:border-[#3E2723]/30'
          }`}
        >
          <CalendarClock
            className={`h-4 w-4 shrink-0 ${
              isScheduled ? 'text-[#4F46E5]' : 'text-[#6D544C]'
            }`}
            aria-hidden="true"
          />
          <div className="leading-tight">
            <p className="text-xs font-semibold text-[#3E2723]">
              Schedule for Later
            </p>
            <p className="mt-0.5 text-[11px] text-[#6D544C]">
              Cakes &amp; party orders
            </p>
          </div>
        </button>
      </div>

      {/* Smart Scheduling Options Panel */}
      {isScheduled && (
        <div className="space-y-3 rounded-2xl border border-[#C7D2FE] bg-[#F5F3FF]/60 p-3.5">
          {/* Quick-Pick Chips */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={in2HoursMinutes === null}
              onClick={() => handleSelectPreset('in_2_hours')}
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                in2HoursMinutes === null
                  ? 'border-[#EADFD4] bg-[#F5EFE9] text-[#A8968E] cursor-not-allowed'
                  : isIn2HoursActive
                    ? 'border-[#4F46E5] bg-[#4F46E5] text-white cursor-pointer'
                    : 'border-[#DDD6FE] bg-white text-[#3E2723] hover:border-[#4F46E5]/60 cursor-pointer'
              }`}
            >
              In 2 Hours
            </button>

            <button
              type="button"
              disabled={in4HoursMinutes === null}
              onClick={() => handleSelectPreset('in_4_hours')}
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                in4HoursMinutes === null
                  ? 'border-[#EADFD4] bg-[#F5EFE9] text-[#A8968E] cursor-not-allowed'
                  : isIn4HoursActive
                    ? 'border-[#4F46E5] bg-[#4F46E5] text-white cursor-pointer'
                    : 'border-[#DDD6FE] bg-white text-[#3E2723] hover:border-[#4F46E5]/60 cursor-pointer'
              }`}
            >
              In 4 Hours
            </button>

            <button
              type="button"
              onClick={() => handleSelectPreset('tomorrow')}
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                isTomorrowActive
                  ? 'border-[#4F46E5] bg-[#4F46E5] text-white'
                  : 'border-[#DDD6FE] bg-white text-[#3E2723] hover:border-[#4F46E5]/60'
              }`}
            >
              Tomorrow
            </button>

            <button
              type="button"
              onClick={() => handleSelectPreset('custom')}
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                isCustomActive
                  ? 'border-[#4F46E5] bg-[#4F46E5] text-white'
                  : 'border-[#DDD6FE] bg-white text-[#3E2723] hover:border-[#4F46E5]/60'
              }`}
            >
              Custom Date &amp; Time
            </button>
          </div>

          {/* Date & Time Slot Selectors */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="schedule-date"
                className="block text-[11px] font-semibold text-[#3E2723]"
              >
                Select Date
              </label>
              <div className="relative mt-1">
                <Calendar
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#4F46E5]"
                  aria-hidden="true"
                />
                <select
                  ref={dateSelectRef}
                  id="schedule-date"
                  value={scheduledDate}
                  onChange={(e) => handleDateSelect(e.target.value)}
                  className="w-full min-h-[40px] appearance-none rounded-xl border border-[#DDD6FE] bg-white pr-8 pl-8 text-xs font-semibold text-[#3E2723] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 cursor-pointer"
                >
                  {dateOptions.map((opt) => (
                    <option key={opt.isoDate} value={opt.isoDate}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6D544C]"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="schedule-time"
                className="block text-[11px] font-semibold text-[#3E2723]"
              >
                Time Slot (30-min intervals)
              </label>
              <div className="relative mt-1">
                <Clock
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#4F46E5]"
                  aria-hidden="true"
                />
                <select
                  id="schedule-time"
                  value={hasValidSlotForDate ? scheduledTimeMinutes : ''}
                  onChange={(e) => handleTimeSelect(Number(e.target.value))}
                  className="w-full min-h-[40px] appearance-none rounded-xl border border-[#DDD6FE] bg-white pr-8 pl-8 text-xs font-semibold text-[#3E2723] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 cursor-pointer"
                >
                  {!hasValidSlotForDate && (
                    <option value="" disabled>
                      No remaining slots today — pick Tomorrow
                    </option>
                  )}
                  {timeSlots.map((slot) => (
                    <option
                      key={slot.minutes}
                      value={slot.minutes}
                      disabled={slot.disabled}
                    >
                      {slot.label}
                      {slot.disabled ? ' (Passed)' : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6D544C]"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          {/* Crisp Confirmation Badge */}
          {hasValidSlotForDate && scheduledSlot ? (
            <div className="flex items-center gap-2 rounded-xl border border-[#818CF8]/50 bg-[#EEF2FF] px-3 py-2 text-xs font-bold text-[#3730A3]">
              <span aria-hidden="true">🗓️</span>
              <span>Scheduled for: {scheduledSlot}</span>
            </div>
          ) : (
            <div className="rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] px-3 py-2 text-xs font-medium text-[#92400E]">
              All slots for today have passed. Please choose Tomorrow or another
              upcoming date.
            </div>
          )}

          {scheduleError && (
            <p className="text-xs font-medium text-[#D32F2F]">{scheduleError}</p>
          )}
        </div>
      )}
    </div>
  );
}
