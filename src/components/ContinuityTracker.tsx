import React, { useState } from 'react';
import { Heart, Clock, MessageSquare, ShieldCheck, Repeat } from 'lucide-react';
import { calculateContinuityInfo, DurationInfo } from '../utils/continuityEngine';
import { CaregiverProfileStatusBadge } from './NurseConfidenceIndicator';

interface ContinuityTrackerProps {
  assignedAt?: string;
  nurseName?: string;
  nursePhoto?: string;
  agencyName?: string;
  variant?: 'caregiver_profile' | 'nurse_portal_header' | 'compact';
  averageResponseTime?: string;
  onMessageNurse?: () => void;
}

export default function ContinuityTracker({
  assignedAt = '2026-01-22T08:00:00Z',
  nurseName = 'Nurse Sarah Meyer',
  nursePhoto = 'https://lh3.googleusercontent.com/aida-public/AB6AXuBJNjRpfhxMuP0qnfT3byPe9EWqbuT5e1q0GWbxx2S2JyGjc0tXG8OdDCOIsjspd_Ez7r4ifPtQvxCmK4s7dYLM6R2SbLMDVPKDjR0L2rmCBk8munNOr2OrbLGYeT6-OnYkTjL6BEuA1TqQU5n35ghUVmproOAJr-vwrrOTqui9qTVROowmU17QtUewo32lvhf2r0veo5mJellVQClzSx8AZM4wL1BWX4P-u6SHfXDjKHIMsQscJHely23hFm7fLmajcGncfelzjA',
  agencyName = 'Berlin Care Partners',
  variant = 'caregiver_profile',
  averageResponseTime = '15 mins',
  onMessageNurse
}: ContinuityTrackerProps) {
  const [formatMode, setFormatMode] = useState<'duration' | 'since'>('duration');

  const continuity: DurationInfo = calculateContinuityInfo(assignedAt, new Date(), nurseName);

  // Variant B: Nurse portal family detail header
  if (variant === 'nurse_portal_header') {
    return (
      <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="space-y-0.5 text-left">
          <div className="font-mono text-xs text-outline font-semibold">
            Family since {continuity.formattedFamilySince}
          </div>
          <div className="font-sans text-sm font-extrabold text-[#2F4F4F] flex items-center gap-1.5">
            <span>Working together for {continuity.totalMonths >= 1 ? `${continuity.totalMonths} months` : continuity.formattedDuration}</span>
            <Heart size={14} className="fill-[#E0B16E] text-[#E0B16E] shrink-0" />
          </div>
        </div>
      </div>
    );
  }

  // Variant A: Caregiver app - Professional Profile Card
  return (
    <div className="bg-[#F2F4F3] rounded-3xl p-6 border border-outline-variant/30 shadow-md space-y-6 text-left relative overflow-hidden">
      
      {/* Header section */}
      <div className="space-y-1">
        <h3 className="font-light text-[22px] text-[#3F6E68] tracking-tight">
          Your Nurse
        </h3>

        <h2 className="font-bold text-[32px] sm:text-[40px] text-[#2F4F4F] leading-tight tracking-tight">
          {nurseName}
        </h2>
      </div>

      {/* Nurse Avatar with PERMANENT PRESENCE RING */}
      <div className="flex items-center justify-between pt-1">
        <div className="space-y-1.5">
          <div className="font-normal text-base text-[#2F4F4F] flex items-center gap-1.5">
            <span>Licensed Nurse</span>
            <span className="text-outline">·</span>
            <span className="font-semibold">{agencyName}</span>
            <ShieldCheck size={18} className="text-[#3E6B44] shrink-0 inline ml-0.5" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high border border-outline-variant/40">
            <Clock size={12} className="text-[#3F6E68]" />
            <span className="font-sans text-xs font-semibold text-[#3F6E68]">
              Average response: {averageResponseTime}
            </span>
          </div>
        </div>

        {/* Presence Ring Container */}
        <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 mr-1 p-[3px] border-[3px] border-[#E0B16E] shadow-[0_0_12px_rgba(224,177,110,0.5)] rounded-full">
          <div className="w-full h-full rounded-full overflow-hidden">
            <img 
              src={nursePhoto} 
              alt={nurseName}
              className="w-full h-full object-cover" 
            />
          </div>
        </div>
      </div>

      {/* Nurse Confidence Status Badge */}
      <CaregiverProfileStatusBadge familyId="johnes_family" nurseName={nurseName} />

      {/* Continuity Block */}
      <div className="bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant/20 shadow-2xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-normal text-base text-[#3F6E68]">
            Supporting your family
          </span>

          <button
            type="button"
            onClick={() => setFormatMode(formatMode === 'duration' ? 'since' : 'duration')}
            className="text-[10px] font-mono text-outline hover:text-[#2F4F4F] flex items-center gap-1 p-1 rounded hover:bg-surface transition-colors cursor-pointer"
            title="Toggle format"
          >
            <Repeat size={11} />
            <span>Toggle</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="font-bold text-[24px] sm:text-[28px] text-[#2F4F4F] leading-none">
            {formatMode === 'duration' ? continuity.formattedDuration : continuity.formattedSince}
          </span>
          <Heart size={22} className="fill-[#E0B16E] text-[#E0B16E] shrink-0" />
        </div>
      </div>

      {/* "Message [Name]" button */}
      <button
        type="button"
        onClick={onMessageNurse}
        className="w-full h-[56px] min-h-[56px] bg-[#2F4F4F] hover:bg-[#253f3f] text-white font-sans text-base font-bold rounded-2xl flex items-center justify-center gap-2.5 shadow-md active:scale-[0.99] transition-all cursor-pointer"
      >
        <MessageSquare size={18} />
        <span>Message {nurseName.split(' ')[1] || nurseName}</span>
      </button>

    </div>
  );
}
