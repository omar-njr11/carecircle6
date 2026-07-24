import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  Check, 
  Award,
  Sparkles
} from 'lucide-react';
import { MILESTONE_DEFINITIONS, evaluateMilestones } from '../utils/journeyEngine';
import { CareLogEntry, FamilyMember, Message, TriageSession, Verdict } from '../types';

interface CareJourneyViewProps {
  onBackToHome?: () => void;
  careLogs?: CareLogEntry[];
  familyMembers?: FamilyMember[];
  messages?: Message[];
}

export default function CareJourneyView({
  onBackToHome,
  careLogs = [],
  familyMembers = [],
  messages = []
}: CareJourneyViewProps) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.removeItem('carecircle_milestones_johnes_family');
    } catch (e) {}
  }, []);

  // Compute live evaluation based on actual care logs, triage messages, and family members
  const triageSessions: TriageSession[] = messages
    .filter(m => m.triageVerdict || m.triageExplanation)
    .map(m => ({
      id: m.id,
      familyId: m.familyId,
      caregiverId: m.senderId,
      symptomCategoryId: 'general_symptom',
      symptomDisplayName: 'Symptom Check',
      answers: {},
      verdict: (m.triageVerdict as Verdict) || 'CALL_NURSE',
      triggeredRuleId: 'rule_1',
      treeVersion: '1.0',
      createdAt: m.createdAt,
      loggedToCareLog: true
    }));

  // Start all milestones clean from 0
  const familyCreated = new Date(); // Created now, so 0 days active

  const { progressList, newlyUnlocked } = evaluateMilestones({
    familyId: 'johnes_family',
    familyCreatedAt: familyCreated,
    careLogs: [], // start at 0
    triageSessions: [], // start at 0
    weeklySummaryCount: 0,
    familyMemberCount: 1, // 1 member (self)
    checklistStreakDays: 0,
    now: new Date()
  });

  useEffect(() => {
    if (newlyUnlocked.length > 0) {
      const first = newlyUnlocked[0];
      const def = MILESTONE_DEFINITIONS[first.milestone_type];
      if (def) {
        setToastMessage(`Milestone Unlocked: ${def.title}! 🎉`);
        const t = setTimeout(() => setToastMessage(null), 4000);
        return () => clearTimeout(t);
      }
    }
  }, [newlyUnlocked]);

  const milestonesData = progressList.map(item => {
    const def = MILESTONE_DEFINITIONS[item.type];
    return {
      type: item.type,
      def,
      current: item.currentValue,
      target: item.targetValue,
      achieved: item.isAchieved,
      progressPercent: item.progressPercent
    };
  });

  const totalAchieved = milestonesData.filter(m => m.achieved).length;

  return (
    <div className="space-y-6 pb-28 animate-fade-in text-left max-w-2xl mx-auto font-sans">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 bg-[#2F4F4F] text-white px-5 py-2.5 rounded-full shadow-lg z-50 flex items-center gap-2 text-xs font-semibold animate-bounce">
          <Sparkles className="w-4 h-4 text-[#E0B16E]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Navigation Header */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onBackToHome}
          className="flex items-center gap-1.5 font-sans text-xs font-bold text-[#2F4F4F] hover:underline cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Back to Care Home</span>
        </button>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0B16E]/20 border border-[#E0B16E]/40 text-[#2F4F4F] text-xs font-bold">
          <Award size={14} className="text-[#A05C1C]" />
          <span>{totalAchieved} of {milestonesData.length} Milestones Achieved</span>
        </div>
      </div>

      {/* Main Requirement Header */}
      <div className="space-y-1 bg-white p-6 rounded-3xl border border-[#A8C5BC]/30 shadow-xs relative overflow-hidden">
        <h1 className="font-bold text-[28px] text-[#2F4F4F] tracking-tight leading-tight">
          Care Journey
        </h1>
        <p className="font-medium text-[15px] text-[#3F6E68] leading-relaxed">
          Your caregiving milestones
        </p>
        <p className="font-sans text-xs text-[#52796F] pt-1">
          Track care progress and celebrate daily milestones as your family care routine builds strength.
        </p>
      </div>

      {/* Active Timeline UI */}
      <div className="space-y-4 relative pt-2">
        {milestonesData.map((m, index) => (
          <div key={m.type} className="flex gap-4 items-start relative">
            
            {/* Vertical Connecting Line */}
            {index < milestonesData.length - 1 && (
              <div 
                className="absolute left-5 top-10 bottom-0 w-0.5 bg-[#A8C5BC]/30 -z-0" 
                style={{ height: 'calc(100% + 1rem)' }}
              />
            )}

            {/* Timeline Icon Badge */}
            <div className="relative z-10 flex-shrink-0">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center border transition-colors ${
                m.achieved 
                  ? 'bg-[#E0B16E] border-[#A05C1C] text-[#2F4F4F] shadow-sm' 
                  : 'bg-[#F2F7F5] border-[#A8C5BC]/50 text-[#52796F]'
              }`}>
                {m.achieved ? (
                  <Check size={18} strokeWidth={3} className="text-[#2F4F4F]" />
                ) : (
                  <span className="text-base">{m.def.icon}</span>
                )}
              </div>
            </div>

            {/* Milestone Card */}
            <div className={`flex-1 bg-white p-4.5 rounded-2xl border transition-all ${
              m.achieved 
                ? 'border-[#E0B16E]/60 shadow-sm' 
                : 'border-[#A8C5BC]/30 opacity-90 hover:opacity-100'
            }`}>
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-semibold text-sm text-[#2F4F4F] leading-snug">
                  {m.def.title}
                </h3>
                {m.achieved ? (
                  <span className="px-2.5 py-0.5 bg-[#E0B16E]/20 text-[#A05C1C] rounded-full text-[11px] font-bold">
                    Unlocked
                  </span>
                ) : (
                  <span className="text-[11px] text-[#52796F] font-medium">
                    In Progress
                  </span>
                )}
              </div>

              <p className="font-sans text-xs text-[#52796F] mb-3">
                {m.def.description}
              </p>

              {/* Progress Bar & Counter */}
              <div className="space-y-1">
                <div className="h-2 bg-[#F2F7F5] rounded-full overflow-hidden border border-[#A8C5BC]/20">
                  <div 
                    className="h-full bg-[#E0B16E] transition-all duration-500 rounded-full"
                    style={{ width: `${m.progressPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between pt-0.5">
                  <span className="font-sans text-[11px] font-semibold text-[#3F6E68]">
                    {m.current} / {m.target} {m.def.unitLabel}
                  </span>
                  <span className="font-sans text-[10px] text-[#52796F]">
                    {m.progressPercent}%
                  </span>
                </div>
              </div>
            </div>

          </div>
        ))}
      </div>

    </div>
  );
}

export function MilestoneCelebrationModal() {
  return null;
}
