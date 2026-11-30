import { Bell, Clock } from 'lucide-react';
import { computeReminderTime } from '../../utils/date';

interface ReminderTimingFieldsProps {
  startTime: string;
  endTime: string;
  reminderOffset: number | null;
  onChangeStartTime: (val: string) => void;
  onChangeEndTime: (val: string) => void;
  onChangeReminderOffset: (val: number | null) => void;
}

const REMINDER_OPTIONS: { label: string; value: number | null }[] = [
  { label: 'At time of event', value: 0 },
  { label: '5 mins before', value: 5 },
  { label: '15 mins before', value: 15 },
  { label: '30 mins before', value: 30 },
  { label: 'No reminder', value: null },
];

export function ReminderTimingFields({
  startTime,
  endTime,
  reminderOffset,
  onChangeStartTime,
  onChangeEndTime,
  onChangeReminderOffset,
}: ReminderTimingFieldsProps) {
  const triggerPreview = computeReminderTime(startTime, reminderOffset);

  return (
    <div className="space-y-3">
      {/* Start Time & Optional End Time */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-zinc-500">
            Start Time
          </label>
          <div className="relative flex items-center">
            <Clock className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="time"
              value={startTime}
              onChange={(e) => onChangeStartTime(e.target.value)}
              aria-label="Start time"
              className="w-full rounded-2xl bg-[#F5F6F8] py-2 pr-2.5 pl-8 text-xs font-medium text-[#1E2022] outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-zinc-500">
            End Time (optional)
          </label>
          <div className="relative flex items-center">
            <Clock className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="time"
              value={endTime}
              onChange={(e) => onChangeEndTime(e.target.value)}
              aria-label="End time"
              className="w-full rounded-2xl bg-[#F5F6F8] py-2 pr-2.5 pl-8 text-xs font-medium text-[#1E2022] outline-none"
            />
          </div>
        </div>
      </div>

      {/* Reminder Timing Pill Selector */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500">
            <Bell className="h-3 w-3" />
            Reminder Timing
          </span>
          {triggerPreview && (
            <span className="text-[11px] font-bold text-[#1E2022] tabular-nums">
              Alerts at {triggerPreview}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {REMINDER_OPTIONS.map((opt) => {
            const active = reminderOffset === opt.value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => onChangeReminderOffset(opt.value)}
                className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-all active:scale-95 ${
                  active
                    ? 'bg-[#1E2022] text-white'
                    : 'bg-[#F5F6F8] text-zinc-600 hover:bg-zinc-200/70'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
