import React, { useState } from 'react';
import { 
  Plus, 
  Clock, 
  CheckCircle2, 
  Calendar, 
  Smile, 
  Activity, 
  FileText, 
  User, 
  PlusCircle, 
  Sparkles,
  Download,
  Eye,
  BookOpen,
  Users,
  RotateCcw,
  Pill
} from 'lucide-react';
import { CareLogEntry, CareLogType, NurseNoteCategory } from '../types';
import NurseAcknowledgement from './NurseAcknowledgement';
import ExportButton from './ExportButton';
import { filterEntriesForCaregiver, CATEGORY_DEFINITIONS, formatReadableCareLogDate } from '../utils/privateNurseNotes';
import { CareLogStatusHeader } from './NurseConfidenceIndicator';

interface CareLogProps {
  entries: CareLogEntry[];
  onAddEntry: (type: CareLogType, title: string, content: string, urgent: boolean) => void;
  onTriggerExport: () => void;
  onResetLogs?: () => void;
  lang?: 'en' | 'de';
}

export default function CareLog({ entries, onAddEntry, onTriggerExport, onResetLogs, lang = 'en' }: CareLogProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [logType, setLogType] = useState<CareLogType>('symptom');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [activeTooltipId, setActiveTooltipId] = useState<string | null>(null);

  // Requirement 4: Nurse-only entries are COMPLETELY HIDDEN from caregiver view
  const visibleEntries = filterEntriesForCaregiver(entries);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    onAddEntry(logType, title, content, isUrgent);
    
    // Reset form
    setTitle('');
    setContent('');
    setIsUrgent(false);
    setShowAddModal(false);
  };

  const handleResetClick = () => {
    if (window.confirm(lang === 'en' ? 'Are you sure you want to reset all care logs?' : 'Möchten Sie wirklich alle Pflege-Protokolle zurücksetzen?')) {
      if (onResetLogs) {
        onResetLogs();
      }
    }
  };

  const getTypeIcon = (type: CareLogType) => {
    switch (type) {
      case 'medication':
        return <span className="material-symbols-outlined text-primary text-xl">medication</span>;
      case 'mood':
        return <Smile size={18} className="text-secondary" />;
      case 'symptom':
        return <Activity size={18} className="text-er-signal" />;
      case 'appointment':
        return <Calendar size={18} className="text-primary" />;
      default:
        return <FileText size={18} className="text-outline" />;
    }
  };

  const getCategoryIcon = (category: NurseNoteCategory) => {
    switch (category) {
      case 'observation':
        return <Eye size={16} className="text-[#7FAAA2]" />;
      case 'follow_up':
        return <Calendar size={16} className="text-[#7FAAA2]" />;
      case 'education_needed':
        return <BookOpen size={16} className="text-[#7FAAA2]" />;
      case 'family_dynamic':
        return <Users size={16} className="text-[#7FAAA2]" />;
      default:
        return <Eye size={16} className="text-[#7FAAA2]" />;
    }
  };

  return (
    <div className="space-y-6 pb-28 animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-center gap-2">
        <div>
          <h2 className="font-sans text-2xl font-extrabold text-[#2F4F4F]">Care Log</h2>
          <p className="font-sans text-xs text-[#3F6E68]">Traceable record of daily care activities</p>
        </div>
        <div className="flex items-center gap-2">
          {onResetLogs && visibleEntries.length > 0 && (
            <button 
              onClick={handleResetClick}
              title={lang === 'en' ? 'Reset Care Logs' : 'Protokolle zurücksetzen'}
              className="bg-[#E1E8E5] hover:bg-[#d0ded8] text-[#2F4F4F] px-3 py-2 rounded-2xl font-bold font-sans text-xs flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all cursor-pointer"
            >
              <RotateCcw size={14} />
              <span className="hidden sm:inline">{lang === 'en' ? 'Reset Logs' : 'Zurücksetzen'}</span>
            </button>
          )}
          <button 
            onClick={() => setShowAddModal(true)}
            className="bg-[#2F4F4F] hover:bg-[#253f3f] text-white px-4 py-2.5 rounded-2xl font-bold font-sans text-sm flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer"
          >
            <Plus size={16} strokeWidth={2.5} />
            Log Activity
          </button>
        </div>
      </div>

      {/* Status shown in care log header */}
      <CareLogStatusHeader familyId="johnes_family" nurseName="Nurse Sarah Meyer" />

      {/* Requirement 5: Export Button at the TOP of Care Log (below header, above timeline) */}
      <div className="pt-1">
        <ExportButton lang={lang} onClick={onTriggerExport} />
      </div>

      {/* Timeline List / Empty State */}
      {visibleEntries.length === 0 ? (
        <div className="bg-white p-8 rounded-3xl border border-[#A8C5BC]/30 text-center space-y-3 shadow-xs my-4 animate-fade-in">
          <div className="w-16 h-16 bg-[#F0F4F2] text-[#2F4F4F] rounded-full flex items-center justify-center mx-auto shadow-inner">
            <FileText size={32} />
          </div>
          <h3 className="font-sans text-base font-bold text-[#2F4F4F]">
            {lang === 'en' ? 'No entries yet' : 'Noch keine Einträge'}
          </h3>
          <p className="font-sans text-xs text-[#52796F] max-w-xs mx-auto leading-relaxed">
            {lang === 'en' ? 'No entries yet. Log your first care note.' : 'Noch keine Einträge. Loggen Sie Ihre erste Pflege-Notiz.'}
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-3 inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#2F4F4F] text-white rounded-xl font-bold font-sans text-xs shadow-xs hover:bg-[#253f3f] active:scale-95 transition-all cursor-pointer"
          >
            <Plus size={14} strokeWidth={2.5} />
            {lang === 'en' ? 'Log your first care note' : 'Erste Pflege-Notiz erstellen'}
          </button>
        </div>
      ) : (
        <div className="relative border-l-2 border-[#A8C5BC]/40 pl-6 ml-3 space-y-4">
          {visibleEntries.map((entry) => {
            const category = entry.nurse_note_type ?? entry.nurseNoteType;
            const categoryMeta = category ? CATEGORY_DEFINITIONS[category] : null;
            const isMedication = entry.entryType === 'medication' || (entry as any).nurse_note_type === 'medication';

            if (isMedication) {
              return (
                <div key={entry.id} className="relative group animate-slide-in">
                  {/* Compact medication dot */}
                  <div className="absolute -left-[35px] top-1.5 w-5 h-5 rounded-full bg-[#E1E8E5] border border-[#A8C5BC] flex items-center justify-center text-[#2F4F4F]">
                    <Pill size={11} />
                  </div>

                  {/* Small, compact medication entry bar - no nurse acknowledgment required */}
                  <div className="bg-[#F2F4F3]/90 hover:bg-[#F2F4F3] px-3.5 py-2 rounded-xl border border-[#A8C5BC]/30 flex items-center justify-between gap-2 shadow-2xs transition-all">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[10px] text-[#3F6E68] bg-white px-2 py-0.5 rounded-md border border-[#A8C5BC]/20 font-medium shrink-0">
                        {formatReadableCareLogDate(entry.createdAt, lang)}
                      </span>
                      <span className="font-sans text-xs font-bold text-[#2F4F4F] truncate">
                        {entry.title}
                      </span>
                      {entry.content && entry.content !== entry.title && (
                        <span className="font-sans text-[11px] text-[#52796F] truncate hidden sm:inline">
                          — {entry.content}
                        </span>
                      )}
                    </div>
                    <span className="font-sans text-[10px] font-semibold text-[#3F6E68] shrink-0 bg-white/70 px-2 py-0.5 rounded-full border border-[#A8C5BC]/20">
                      {entry.caregiverName ? `Logged by ${entry.caregiverName}` : 'Auto-synced'}
                    </span>
                  </div>
                </div>
              );
            }

            return (
              <div key={entry.id} className="relative group animate-slide-in">
                {/* Timeline dot */}
                <div className="absolute -left-[35px] top-1 w-6 h-6 rounded-full bg-surface border-2 border-light-sage flex items-center justify-center shadow-xs">
                  {getTypeIcon(entry.entryType)}
                </div>

                {/* Entry Card */}
                <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 shadow-xs group-hover:border-primary/20 transition-all space-y-2">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full font-medium">
                          {formatReadableCareLogDate(entry.createdAt, lang)}
                        </span>
                        {category && categoryMeta && (
                          <div className="relative inline-block">
                            <button
                              type="button"
                              onClick={() => setActiveTooltipId(activeTooltipId === entry.id ? null : entry.id)}
                              onMouseEnter={() => setActiveTooltipId(entry.id)}
                              onMouseLeave={() => setActiveTooltipId(null)}
                              className="p-1 rounded-full hover:bg-light-sage/20 transition-colors cursor-pointer flex items-center gap-1"
                              title={`Nurse noted: ${categoryMeta.label}`}
                            >
                              {getCategoryIcon(category)}
                            </button>
                            {activeTooltipId === entry.id && (
                              <div className="absolute left-0 bottom-full mb-1 z-30 bg-[#2F4F4F] text-white text-[11px] font-sans font-bold px-3 py-1.5 rounded-xl shadow-md whitespace-nowrap animate-fade-in flex items-center gap-1">
                                <span className="text-[#7FAAA2]">Nurse noted:</span> {categoryMeta.label}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <h4 className="font-sans text-sm font-extrabold text-primary mt-1.5">
                        {entry.title}
                      </h4>
                    </div>

                    {entry.urgent && (
                      <span className="bg-er-signal/10 text-er-signal text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-er-signal/20 flex-shrink-0 animate-pulse">
                        Alert
                      </span>
                    )}
                  </div>

                  <p className="font-sans text-xs text-on-surface-variant leading-relaxed">
                    {entry.content}
                  </p>

                  {/* Verified Badge ("Seen by Nurse") */}
                  <div className="pt-2 border-t border-outline-variant/10 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-sans text-[10px] text-outline font-bold uppercase tracking-wider">
                        Logged by {entry.caregiverName}
                      </span>
                    </div>
                    
                    <NurseAcknowledgement entry={entry} lang={lang} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Entry Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/45 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-surface-container-lowest rounded-3xl p-6 max-w-sm w-full border border-outline-variant/30 shadow-lg space-y-4">
            <h3 className="font-sans text-lg font-bold text-primary flex items-center gap-2">
              <PlusCircle className="text-alert-amber" size={20} />
              Log Activity
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4 text-left">
              {/* Type Select */}
              <div className="space-y-1">
                <label className="font-sans text-xs font-semibold text-on-surface-variant block">Activity Type</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['medication', 'mood', 'symptom', 'appointment'] as CareLogType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setLogType(t)}
                      className={`py-2 rounded-xl font-sans text-[11px] font-bold border transition-all cursor-pointer ${
                        logType === t 
                          ? 'bg-primary border-primary text-white shadow-xs' 
                          : 'border-outline-variant/40 hover:bg-surface text-on-surface-variant'
                      }`}
                    >
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title Input */}
              <div className="space-y-1">
                <label className="font-sans text-xs font-semibold text-on-surface-variant block">Headline</label>
                <input 
                  type="text" 
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Logged Afternoon Donepezil"
                  className="w-full bg-surface border border-outline-variant rounded-xl px-3 py-2 font-sans text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>

              {/* Content Input */}
              <div className="space-y-1">
                <label className="font-sans text-xs font-semibold text-on-surface-variant block">Details / Notes</label>
                <textarea 
                  required
                  rows={3}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="e.g., Mom took medication with fruit puree. Swallowed without issues."
                  className="w-full bg-surface border border-outline-variant rounded-xl px-3 py-2 font-sans text-xs text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>

              {/* Urgent Flag Toggle */}
              <div className="flex items-center justify-between py-1 bg-surface-container-low px-3 rounded-xl">
                <span className="font-sans text-xs text-on-surface font-semibold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-er-signal animate-pulse"></span>
                  Flag as Urgent Nurse Alert
                </span>
                <input 
                  type="checkbox"
                  checked={isUrgent}
                  onChange={(e) => setIsUrgent(e.target.checked)}
                  className="rounded text-primary focus:ring-primary border-outline-variant h-4 w-4"
                />
              </div>

              {/* Form buttons */}
              <div className="flex gap-2.5 pt-2">
                <button 
                  type="button" 
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 border-2 border-outline-variant/40 text-on-surface-variant font-semibold rounded-xl py-2.5 font-sans text-sm hover:bg-surface active:scale-95 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-grow bg-primary hover:bg-primary-container text-white font-bold rounded-xl py-2.5 font-sans text-sm shadow-sm active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1"
                >
                  <Sparkles size={14} />
                  Publish Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
