import React from 'react';
import { 
  Stethoscope,
  ChevronRight
} from 'lucide-react';
import { MedicationReminder, CareLogEntry } from '../types';
import { translations } from '../lib/constants';
import SmartMedicationStrip from './SmartMedicationStrip';
import { AttentionBanner } from './NurseConfidenceIndicator';

interface HomeDashboardProps {
  onStartTriage: () => void;
  onNavigateToTab: (tab: string) => void;
  reminders: MedicationReminder[];
  onUpdateReminders: (updatedReminders: MedicationReminder[]) => void;
  onTakeMedication: (id: string) => void;
  lastSeenText: string;
  lang: 'en' | 'de';
  careLogs: CareLogEntry[];
  onAddCareLogEntry: (entry: CareLogEntry) => void;
  userName?: string;
}

export default function HomeDashboard({
  onStartTriage,
  onNavigateToTab,
  reminders,
  onUpdateReminders,
  onTakeMedication,
  lastSeenText,
  lang,
  careLogs,
  onAddCareLogEntry,
  userName = 'Joanna'
}: HomeDashboardProps) {
  const t = translations[lang];

  const [nurseStats, setNurseStats] = React.useState<{ avgResponseTimeMinutes: number; formatted: string }>({
    avgResponseTimeMinutes: 83,
    formatted: '1h 23m'
  });

  React.useEffect(() => {
    let isMounted = true;
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/nurses/response-time?nurseId=sarah_nurse');
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.formatted) {
            setNurseStats(data);
          }
        }
      } catch (e) {}
    };

    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="flex flex-col justify-between space-y-2 sm:space-y-3 pb-20 animate-fade-in text-left max-w-xl mx-auto">
      
      {/* Top Header & Greeting */}
      <div>
        {/* Persistent Attention Notification Banner */}
        <AttentionBanner familyId="johnes_family" nurseName="Nurse Sarah Meyer" />

        {/* Greeting — compact */}
        <div className="px-1 pt-1 pb-1">
          <h1 className="text-xl sm:text-2xl font-light text-[#2F4F4F]">
            {lang === 'en' ? `Good morning, ${userName}` : `Guten Morgen, ${userName}`}
          </h1>
          <div className="flex items-center gap-2 mt-0.5">
            <div className="w-2 h-2 rounded-full bg-[#3E6B44] animate-pulse" />
            <p className="text-xs font-medium text-[#52796F]">
              {lang === 'en' ? 'All care vitals steady' : 'Alle Pflegewerte stabil'}
            </p>
          </div>
        </div>

        {/* Medication strip — slim, if active */}
        <div className="mt-2">
          <SmartMedicationStrip
            reminders={reminders}
            careLogs={careLogs}
            familyId="johnes_family"
            caregiverId="joanna_user"
            caregiverName="Joanna (Primary)"
            onUpdateReminders={onUpdateReminders}
            onTakeMedication={onTakeMedication}
            onAddCareLogEntry={onAddCareLogEntry}
            lang={lang}
          />
        </div>
      </div>

      {/* PRIMARY CTA — COMPACT BUT STILL DOMINANT (Fits iPhone SE without scrolling) */}
      <div className="px-1 py-1 my-1">
        <button 
          onClick={onStartTriage}
          className="w-full py-4 sm:py-5 bg-[#2F4F4F] rounded-2xl shadow-md flex flex-col items-center justify-center gap-1.5 hover:scale-[1.01] active:scale-[0.98] transition-all duration-200 cursor-pointer border border-[#2F4F4F]/20 relative overflow-hidden group"
        >
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/10 flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
            <Stethoscope className="w-5 h-5 sm:w-6 sm:h-6 text-white" strokeWidth={2} />
          </div>
          <span className="text-white font-semibold text-lg sm:text-xl tracking-tight">
            {t.whatsWrong || "What's wrong?"}
          </span>
          <span className="text-white/70 text-xs font-medium">
            {lang === 'en' ? 'Start a symptom check' : 'Symptom-Prüfung starten'}
          </span>
        </button>
      </div>

      {/* Nurse chip — compact, below CTA */}
      <div className="px-1 pb-2">
        <div 
          onClick={() => {
            if (typeof window !== 'undefined' && window.history) {
              try { window.history.pushState(null, '', '/app/nurse-profile'); } catch (e) {}
            }
            onNavigateToTab('nurse_profile');
          }}
          className="flex items-center justify-between gap-3 p-3.5 bg-white rounded-2xl shadow-sm hover:bg-[#F2F7F5] transition-colors cursor-pointer border border-[#A8C5BC]/30 group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative flex-shrink-0">
              <div className="w-10 h-10 rounded-full overflow-hidden border border-[#A8C5BC]/40">
                <img 
                  src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200" 
                  alt="Nurse Sarah Meyer" 
                  className="w-full h-full object-cover" 
                />
              </div>
              <div 
                className="absolute -inset-1 rounded-full border-2 border-[#E0B16E]" 
                style={{ boxShadow: '0 0 8px rgba(224,177,110,0.4)' }} 
              />
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="font-sans font-bold text-xs text-[#2F4F4F] truncate">
                Your nurse: Nurse Sarah Meyer
              </p>
              <p className="font-sans text-[11px] text-[#52796F] truncate mt-0.5">
                Usually replies within {nurseStats.formatted || '1h 23m'} • Active
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#52796F] group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
        </div>
      </div>

    </div>
  );
}

