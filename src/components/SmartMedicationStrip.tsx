import React, { useState } from 'react';
import { Pill, Check, Info, X, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { MedicationReminder, CareLogEntry, SmartConfidence } from '../types';
import { 
  getReminderDisplayInfo, 
  markMedicationDone, 
  snoozeMedicationReminder,
  ReminderDisplayInfo 
} from '../utils/medicationSmartEngine';

interface SmartMedicationStripProps {
  reminders: MedicationReminder[];
  careLogs: CareLogEntry[];
  familyId: string;
  caregiverId: string;
  caregiverName: string;
  onUpdateReminders: (updated: MedicationReminder[]) => void;
  onTakeMedication?: (id: string) => void;
  onAddCareLogEntry: (entry: CareLogEntry) => void;
  lang?: 'en' | 'de';
}

export default function SmartMedicationStrip({
  reminders,
  careLogs,
  familyId,
  caregiverId,
  caregiverName,
  onUpdateReminders,
  onTakeMedication,
  onAddCareLogEntry,
  lang = 'en'
}: SmartMedicationStripProps) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [whyThisTimeModalItem, setWhyThisTimeModalItem] = useState<{
    reminder: MedicationReminder;
    info: ReminderDisplayInfo;
  } | null>(null);
  const [expandedAll, setExpandedAll] = useState(false);

  const now = new Date();

  // Helper for floating toast
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 1500);
  };

  // Compute display info for all active reminders
  const evaluatedReminders = reminders
    .filter(r => r.active !== false)
    .map(reminder => ({
      reminder,
      info: getReminderDisplayInfo(reminder, careLogs, now)
    }));

  // Separate active (upcoming/due/overdue) vs completed today
  const activeEvaluated = evaluatedReminders.filter(item => item.info.status !== 'done');
  const doneEvaluated = evaluatedReminders.filter(item => item.info.status === 'done');

  // Sort active: overdue first, then due, then upcoming
  activeEvaluated.sort((a, b) => {
    const priority = { overdue: 0, due: 1, upcoming: 2, done: 3 };
    return priority[a.info.status] - priority[b.info.status];
  });

  // Max 2 visible on home screen unless expanded
  const visibleItems = expandedAll ? activeEvaluated : activeEvaluated.slice(0, 2);
  const hiddenCount = Math.max(0, activeEvaluated.length - 2);

  // Handle ONE-TAP DONE Action
  const handleDone = (reminder: MedicationReminder) => {
    if (onTakeMedication) {
      onTakeMedication(reminder.id);
    } else {
      const updatedReminder: MedicationReminder = {
        ...reminder,
        status: 'done',
        loggedAt: now.toISOString()
      };

      // Update reminder list state
      const updatedList = reminders.map(r => r.id === reminder.id ? updatedReminder : r);
      onUpdateReminders(updatedList);
    }

    triggerToast(lang === 'de' ? 'Medikament erfasst' : 'Medication logged');
  };

  // Handle SNOOZE 15 MIN Action
  const handleSnooze = (reminder: MedicationReminder) => {
    const snoozed = snoozeMedicationReminder(reminder, 15, now);
    const updatedList = reminders.map(r => r.id === reminder.id ? snoozed : r);
    onUpdateReminders(updatedList);

    triggerToast(lang === 'de' ? 'Um 15 Min. erinnert' : 'Snoozed 15 min');
  };

  if (activeEvaluated.length === 0) {
    return (
      <div className="w-full max-w-sm mx-auto min-h-[44px] px-4 py-2 bg-white/60 border border-[#7FAAA2]/20 rounded-2xl flex items-center justify-between shadow-3xs mb-4">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[#3E6B44]" />
          <span className="font-sans text-xs font-semibold text-[#2F4F4F]">
            {lang === 'de' ? 'Alle Medikamente heute eingenommen' : 'All medications logged for today'}
          </span>
        </div>
        {doneEvaluated.length > 0 && (
          <span className="font-sans text-[11px] font-medium text-[#717878]">
            ({doneEvaluated.length} {lang === 'de' ? 'erledigt' : 'done'})
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm mx-auto space-y-2 mb-4 text-left">

      {/* Floating 1.5s Toast */}
      {toastMessage && (
        <div className="fixed top-6 left-1/2 transform -translate-x-1/2 z-50 bg-[#2F4F4F] text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2.5 animate-bounce border border-[#7FAAA2]/30">
          <div className="w-5 h-5 rounded-full bg-[#E0B16E] text-[#2F4F4F] flex items-center justify-center font-bold">
            <Check size={12} strokeWidth={3} />
          </div>
          <span className="font-sans text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Visible Slim Reminder Strips (max 56px height per strip) */}
      {visibleItems.map(({ reminder, info }) => {
        const isDue = info.status === 'due';
        const isOverdue = info.status === 'overdue';
        const isUpcoming = info.status === 'upcoming';

        return (
          <div
            key={reminder.id}
            className={`w-full min-h-[52px] max-h-[56px] px-3.5 py-2 rounded-2xl border flex items-center justify-between transition-all relative overflow-hidden ${
              isDue 
                ? 'bg-[#E0B16E]/10 border-[#E0B16E]/40 shadow-2xs' 
                : isOverdue 
                ? 'bg-[#A5342A]/10 border-[#A5342A]/40 shadow-2xs' 
                : 'bg-white/80 border-[#7FAAA2]/30'
            }`}
          >
            {/* Left Column: Indicator dot + Medication info + Context note */}
            <div className="flex items-center gap-2.5 min-w-0 pr-2 flex-1">
              
              {/* Dot Indicator */}
              {isDue && (
                <div className="w-2.5 h-2.5 rounded-full bg-[#E0B16E] flex-shrink-0 animate-pulse" />
              )}
              {isOverdue && (
                <div className="w-2.5 h-2.5 rounded-full bg-[#A5342A] flex-shrink-0" />
              )}
              {isUpcoming && (
                <div className="w-2.5 h-2.5 rounded-full bg-[#7FAAA2] flex-shrink-0" />
              )}

              <Pill size={15} className={`flex-shrink-0 ${
                isDue ? 'text-[#A8650F]' : isOverdue ? 'text-[#A5342A]' : 'text-[#7FAAA2]'
              }`} />

              <div className="min-w-0 flex-1 leading-tight">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-sans text-xs font-bold text-[#2F4F4F] truncate">
                    {reminder.medName} <span className="font-normal text-[#717878]">({reminder.dose})</span>
                  </span>

                  {/* Status label tag */}
                  <span className={`font-sans text-[11px] font-semibold ${
                    isDue ? 'text-[#A8650F]' : isOverdue ? 'text-[#A5342A]' : 'text-[#7FAAA2]'
                  }`}>
                    • {info.labelText}
                  </span>
                </div>

                {/* Context Note or "Why this time?" text link */}
                <div className="flex items-center gap-2 mt-0.5">
                  {info.contextNote ? (
                    <span className="font-sans text-[11px] font-normal text-[#717878] truncate">
                      {info.contextNote}
                    </span>
                  ) : null}

                  {(reminder.suggestedTime || info.confidence) && (
                    <button
                      onClick={() => setWhyThisTimeModalItem({ reminder, info })}
                      className="font-sans text-[11px] font-bold text-[#2F4F4F] underline hover:text-[#7FAAA2] cursor-pointer flex-shrink-0"
                    >
                      {lang === 'de' ? 'Warum diese Uhrzeit?' : 'Why this time?'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Actions (Plain text Snooze + Primary Done Button) */}
            <div className="flex items-center gap-2 flex-shrink-0">
              
              {/* Plain text Snooze button (No color, no icon) */}
              <button
                onClick={() => handleSnooze(reminder)}
                className="font-sans text-[11px] font-semibold text-[#717878] hover:text-[#2F4F4F] px-1 py-1 transition-colors cursor-pointer"
                title={lang === 'de' ? 'Um 15 Minuten verschieben' : 'Snooze 15 minutes'}
              >
                {lang === 'de' ? '15m Pause' : 'Snooze 15 min'}
              </button>

              {/* Primary ONE-TAP DONE Button */}
              <button
                onClick={() => handleDone(reminder)}
                className="min-h-[36px] px-3 bg-[#2F4F4F] hover:bg-[#2F4F4F]/90 text-white font-sans text-xs font-bold rounded-xl flex items-center gap-1 shadow-xs cursor-pointer active:scale-95 transition-all"
              >
                <Check size={14} strokeWidth={3} />
                {lang === 'de' ? 'Erledigt' : 'Done'}
              </button>
            </div>

          </div>
        );
      })}

      {/* "+ X more" expand button if more than 2 active */}
      {!expandedAll && hiddenCount > 0 && (
        <button
          onClick={() => setExpandedAll(true)}
          className="w-full text-center py-1 font-sans text-xs font-bold text-[#2F4F4F] hover:underline cursor-pointer flex items-center justify-center gap-1"
        >
          +{hiddenCount} {lang === 'de' ? 'weitere Erinnerungen' : 'more reminders'}
          <ChevronDown size={14} />
        </button>
      )}

      {expandedAll && hiddenCount > 0 && (
        <button
          onClick={() => setExpandedAll(false)}
          className="w-full text-center py-1 font-sans text-xs font-bold text-[#717878] hover:underline cursor-pointer flex items-center justify-center gap-1"
        >
          {lang === 'de' ? 'Weniger anzeigen' : 'Show less'}
          <ChevronUp size={14} />
        </button>
      )}

      {/* MODAL / BOTTOM SHEET: "Why this time?" Pattern Explanation */}
      {whyThisTimeModalItem && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl border border-[#7FAAA2]/30 space-y-4 text-left">
            
            <div className="flex items-center justify-between pb-2 border-b border-[#7FAAA2]/20">
              <div className="flex items-center gap-2">
                <Sparkles size={20} className="text-[#E0B16E]" />
                <h3 className="font-sans font-bold text-lg text-[#2F4F4F]">
                  {lang === 'de' ? 'Warum diese Uhrzeit?' : 'Why this time?'}
                </h3>
              </div>
              <button
                onClick={() => setWhyThisTimeModalItem(null)}
                className="w-8 h-8 rounded-full bg-[#F2F4F3] flex items-center justify-center text-[#717878] hover:text-[#2F4F4F] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <p className="font-sans text-sm text-[#2F4F4F] leading-relaxed">
                {lang === 'de'
                  ? `Basierend darauf, wann Sie "${whyThisTimeModalItem.reminder.medName}" in den letzten 2 Wochen im Pfagetagebuch erfasst haben, schlagen wir `
                  : `Based on when you've logged "${whyThisTimeModalItem.reminder.medName}" over the last 2 weeks, we suggest `}
                <strong className="text-[#2F4F4F] font-bold">
                  {whyThisTimeModalItem.reminder.suggestedTime || whyThisTimeModalItem.info.targetTimeStr}
                </strong>
                {lang === 'de'
                  ? ' vor. Je öfter Sie dokumentieren, desto genauer wird die Empfehlung.'
                  : '. The more you log, the better the suggestion gets.'}
              </p>

              {/* Reassurance Badge */}
              <div className="bg-[#A8C5BC]/20 p-3.5 rounded-2xl border border-[#7FAAA2]/30 flex items-start gap-3">
                <Info size={18} className="text-[#2F4F4F] flex-shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-sans font-bold text-[#2F4F4F]">
                    {lang === 'de' ? 'Echte Muster aus Ihren Daten' : 'Real patterns from your logs'}
                  </p>
                  <p className="font-sans text-[#717878] leading-normal">
                    {lang === 'de'
                      ? 'Diese Empfehlung basiert auf Ihren echten Eingaben im Pfagetagebuch — keine spekulativen KI-Schätzungen.'
                      : 'This suggestion comes directly from your logged routine history — not AI guessing.'}
                  </p>
                </div>
              </div>

              {/* Confidence Data Summary */}
              {whyThisTimeModalItem.info.confidence && (
                <div className="flex items-center justify-between text-xs font-semibold px-2 py-1 text-[#717878]">
                  <span>{lang === 'de' ? 'Genauigkeit:' : 'Suggestion Confidence:'}</span>
                  <span className={`px-2.5 py-0.5 rounded-full uppercase font-bold text-[10px] ${
                    whyThisTimeModalItem.info.confidence === 'high' 
                      ? 'bg-[#3E6B44]/20 text-[#3E6B44]' 
                      : 'bg-[#E0B16E]/20 text-[#A8650F]'
                  }`}>
                    {whyThisTimeModalItem.info.confidence} confidence
                  </span>
                </div>
              )}
            </div>

            <div className="pt-2">
              <button
                onClick={() => setWhyThisTimeModalItem(null)}
                className="w-full min-h-[48px] bg-[#2F4F4F] text-white font-sans font-bold text-xs rounded-2xl cursor-pointer hover:bg-[#2F4F4F]/90 transition-all"
              >
                {lang === 'de' ? 'Verstanden' : 'Got it'}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
