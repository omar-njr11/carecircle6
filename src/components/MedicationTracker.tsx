import React, { useState, useEffect } from 'react';
import { Check as CheckIcon } from 'lucide-react';
import { MedicationReminder, MedicationDose, CareChecklistTemplate, CareChecklistCompletion } from '../types';
import { getTodayDateKey } from '../utils/checklistEngine';
import { syncReminderToChecklist } from '../utils/medicationSync';

interface MedicationTrackerProps {
  reminders: MedicationReminder[];
  careLogs?: any[];
  familyId: string;
  caregiverId: string;
  caregiverName: string;
  onUpdateReminders: (updated: MedicationReminder[]) => void;
  onTakeMedication?: (id: string) => void;
  templates?: CareChecklistTemplate[];
  completions?: CareChecklistCompletion[];
  onUpdateCompletions?: (newCompletions: CareChecklistCompletion[]) => void;
  lang?: 'en' | 'de';
}

function formatTime(timeStr: string | null | undefined): string {
  if (!timeStr) return '';
  if (timeStr.includes('AM') || timeStr.includes('PM')) {
    const match = timeStr.match(/\d{1,2}:\d{2}\s*(?:AM|PM)/i);
    if (match) return match[0];
  }
  if (timeStr.includes('T')) {
    try {
      const date = new Date(timeStr);
      if (!isNaN(date.getTime())) {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
    } catch (e) {}
  }
  return timeStr;
}

export default function MedicationTracker({
  reminders,
  familyId,
  caregiverId,
  caregiverName,
  onUpdateReminders,
  onTakeMedication,
  templates = [],
  completions = [],
  onUpdateCompletions,
  lang = 'en'
}: MedicationTrackerProps) {
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2000);
  };

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const todayStr = now.toISOString().split('T')[0];

  // Map reminders to MedicationDose objects
  const todayDoses: MedicationDose[] = reminders
    .filter(r => r.active !== false)
    .map(r => {
      const isTaken = Boolean(r.taken || r.status === 'done' || r.status === 'taken');
      
      let status: 'upcoming' | 'due' | 'overdue' | 'taken' | 'missed' = 'upcoming';
      if (isTaken) {
        status = 'taken';
      } else if (r.timeOfDay) {
        const [h, m] = r.timeOfDay.split(':').map(Number);
        if (!isNaN(h) && !isNaN(m)) {
          const medMinutes = h * 60 + m;
          const diffMinutes = currentMinutes - medMinutes;
          if (diffMinutes > 30) {
            status = 'overdue';
          } else if (diffMinutes >= -30 && diffMinutes <= 30) {
            status = 'due';
          } else {
            status = 'upcoming';
          }
        }
      }

      return {
        id: r.id,
        medicationId: r.id,
        medicationName: r.medName,
        dose: r.dose,
        scheduledTime: r.timeOfDay,
        scheduledDate: r.scheduledDate || todayStr,
        takenAt: isTaken ? (r.takenAt || r.loggedAt || '08:22 AM') : null,
        taken: isTaken,
        status,
        contextNote: r.contextNote
      };
    });

  // markDoseTaken — ONLY marks the specific dose as taken and syncs across app
  const markDoseTaken = (doseId: string) => {
    const target = todayDoses.find(d => d.id === doseId);
    if (!target) return;

    if (onTakeMedication) {
      onTakeMedication(doseId);
    } else {
      const nowIso = new Date().toISOString();
      const formattedNow = 'Today, ' + new Date().toLocaleTimeString(lang === 'de' ? 'de-DE' : 'en-US', { hour: '2-digit', minute: '2-digit' });

      // 1. Update local state / props — ONLY this specific dose changes!
      const updatedReminders = reminders.map(r => 
        r.id === doseId 
          ? { 
              ...r, 
              taken: true, 
              status: 'done' as const, 
              takenAt: nowIso, 
              loggedAt: formattedNow 
            }
          : r
      );
      onUpdateReminders(updatedReminders);

      // 2. Sync with checklist (bidirectional — match by medication name or ID)
      if (onUpdateCompletions && templates && completions) {
        const targetReminder = updatedReminders.find(r => r.id === doseId);
        if (targetReminder) {
          const newCompletions = syncReminderToChecklist(
            targetReminder,
            templates,
            completions,
            getTodayDateKey(),
            familyId,
            caregiverId
          );
          onUpdateCompletions(newCompletions);
        }
      }
    }

    // 3. Toast confirmation
    triggerToast(`${target.medicationName} marked as taken`);
  };

  // Preview tomorrow's schedule
  const tomorrowDoses = [
    { id: 'tom_1', scheduledTime: '08:15', medicationName: 'Donepezil', dose: '5mg', contextNote: 'Morning breakfast' },
    { id: 'tom_2', scheduledTime: '12:30', medicationName: 'Metformin', dose: '500mg', contextNote: 'Midday lunch' },
    { id: 'tom_3', scheduledTime: '17:00', medicationName: 'Ramipril', dose: '2.5mg', contextNote: 'Late afternoon' },
    { id: 'tom_4', scheduledTime: '19:00', medicationName: 'Amlodipine', dose: '5mg', contextNote: 'Evening dinner' }
  ];

  const takenCount = todayDoses.filter(d => d.taken).length;
  const totalCount = todayDoses.length;

  return (
    <div className="min-h-screen bg-[#F8FAF9] pb-20 font-sans text-left max-w-xl mx-auto">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-[#2F4F4F] text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg border border-white/20 animate-bounce flex items-center gap-2">
          <CheckIcon size={14} className="text-[#E0B16E]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <header className="px-4 pt-6 pb-4">
        <h1 className="text-2xl font-bold text-[#2F4F4F] tracking-tight">Medications</h1>
        <p className="text-sm font-medium text-[#52796F]">
          {takenCount} of {totalCount} taken today
        </p>
      </header>

      {/* Today's Dose List */}
      <div className="px-4 space-y-3">
        {todayDoses.length === 0 ? (
          <div className="bg-white p-6 rounded-2xl text-center border border-outline-variant/15 text-xs text-[#52796F]">
            No medication doses scheduled for today.
          </div>
        ) : (
          todayDoses.map(dose => {
            const [h, m] = dose.scheduledTime.split(':').map(Number);
            const medMinutes = (h || 0) * 60 + (m || 0);
            const diffMinutes = currentMinutes - medMinutes;
            const overdueMinutes = Math.max(0, diffMinutes);
            const minutesUntilDue = Math.max(0, -diffMinutes);

            return (
              <div 
                key={dose.id} 
                className={`bg-white rounded-2xl border border-outline-variant/15 p-4 shadow-xs flex items-center gap-4 transition-all ${
                  dose.taken ? 'opacity-60' : ''
                }`}
              >
                {/* Time column */}
                <div className="flex-shrink-0 w-14 text-right">
                  <p className={`text-sm font-semibold ${
                    dose.status === 'overdue' ? 'text-[#A5342A]' :
                    dose.status === 'due' ? 'text-[#A8650F]' :
                    dose.taken ? 'text-[#3E6B44]' : 'text-[#2F4F4F]'
                  }`}>
                    {dose.scheduledTime}
                  </p>
                </div>

                {/* Divider */}
                <div className={`w-0.5 h-10 rounded-full flex-shrink-0 ${
                  dose.taken ? 'bg-[#3E6B44]' :
                  dose.status === 'overdue' ? 'bg-[#A5342A]' :
                  dose.status === 'due' ? 'bg-[#A8650F]' : 'bg-[#A8C5BC]'
                }`} />

                {/* Medication info */}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold truncate ${
                    dose.taken ? 'line-through text-[#52796F]' : 'text-[#2F4F4F]'
                  }`}>
                    {dose.medicationName} {dose.dose}
                  </p>
                  <p className="text-xs text-[#52796F] mt-0.5">
                    {dose.taken ? (
                      `Taken at ${formatTime(dose.takenAt)}`
                    ) : dose.status === 'overdue' ? (
                      `Overdue by ${overdueMinutes}m`
                    ) : dose.status === 'due' ? (
                      'Due now'
                    ) : (
                      `Due in ${minutesUntilDue}m`
                    )}
                  </p>
                </div>

                {/* Action */}
                {!dose.taken ? (
                  <button 
                    onClick={() => markDoseTaken(dose.id)}
                    className="bg-[#2F4F4F] hover:bg-[#23423E] text-white px-4 py-2 text-sm font-bold rounded-xl flex-shrink-0 active:scale-95 transition-all cursor-pointer shadow-xs"
                  >
                    Done
                  </button>
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#3E6B44]/20 flex items-center justify-center flex-shrink-0">
                    <CheckIcon className="w-5 h-5 text-[#3E6B44]" />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Tomorrow's preview */}
      <div className="px-4 mt-6">
        <h2 className="text-base font-bold text-[#2F4F4F] mb-1">Tomorrow</h2>
        <p className="text-xs font-medium text-[#52796F]">
          {tomorrowDoses.length} doses scheduled
        </p>
        <div className="mt-2.5 space-y-2">
          {tomorrowDoses.map(dose => (
            <div key={dose.id} className="bg-white/80 rounded-xl border border-outline-variant/15 p-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-3">
                <span className="font-semibold text-[#52796F] w-12 text-right">{dose.scheduledTime}</span>
                <span className="font-medium text-[#2F4F4F]">{dose.medicationName} {dose.dose}</span>
              </div>
              <span className="text-[11px] text-[#717878]">{dose.contextNote}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

