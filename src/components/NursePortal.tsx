import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, 
  CheckCircle, 
  Clock, 
  ShieldCheck, 
  Send, 
  MessageSquare, 
  Check, 
  Award,
  BookOpen,
  FolderLock,
  Image as ImageIcon,
  Paperclip,
  Mic,
  Play,
  Pause,
  ArrowLeft,
  ChevronRight,
  ChevronDown,
  Sparkles,
  FileText,
  Plus,
  Search,
  Filter,
  Eye,
  Calendar,
  Lock,
  Edit2,
  X,
  Tag,
  AlertTriangle
} from 'lucide-react';
import { CareLogEntry, Message, Role, NoteVisibility, NurseNoteCategory, AuditLogEntry } from '../types';
import ContinuityTracker from './ContinuityTracker';
import { NurseConfidenceSelector } from './NurseConfidenceIndicator';
import { NurseMilestonesSummary } from './NurseMilestonesSummary';
import { 
  filterEntriesForNurse, 
  CATEGORY_DEFINITIONS, 
  createAuditLogEntry,
  formatReadableCareLogDate
} from '../utils/privateNurseNotes';

import ChatBubble from './chat/ChatBubble';
import ChatInput from './chat/ChatInput';
import LightboxModal from './chat/LightboxModal';

interface NursePortalProps {
  entries: CareLogEntry[];
  onAcknowledgeEntry: (
    id: string, 
    assessmentIndicator?: 'looks_okay' | 'monitor_closely' | 'please_contact',
    nurseNote?: string
  ) => void;
  onSaveNurseNote?: (entry: CareLogEntry, auditLog: AuditLogEntry) => void;
  messages: Message[];
  onSendMessage: (
    text: string, 
    attachmentType?: 'photo' | 'file' | 'voice', 
    attachmentName?: string,
    voiceDuration?: number,
    extraData?: any
  ) => void;
  onLogout: () => void;
  notifications?: any[];
  onClearNotification?: (id: string) => void;
  lang?: 'en' | 'de';
}

export default function NursePortal({
  entries,
  onAcknowledgeEntry,
  onSaveNurseNote,
  messages,
  onSendMessage,
  onLogout,
  notifications = [],
  onClearNotification = () => {},
  lang = 'en'
}: NursePortalProps) {
  const [selectedFamily, setSelectedFamily] = useState('johnes_family');

  // Adjustable column widths
  const [queueWidth, setQueueWidth] = useState(280);
  const [chatWidth, setChatWidth] = useState(360);
  const [mobileTab, setMobileTab] = useState<'queue' | 'carelog' | 'chat'>('carelog');

  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Review inputs for unacknowledged entries
  const [reviewAssessments, setReviewAssessments] = useState<Record<string, 'looks_okay' | 'monitor_closely' | 'please_contact'>>({});
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  // Private Nurse Notes: Search & Filtering state
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'nurse_only' | 'family_visible'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | NurseNoteCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [dateRange, setDateRange] = useState<'all' | 'today' | '7d' | '30d'>('all');

  // Add/Edit Note Modal
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteCategory, setNoteCategory] = useState<NurseNoteCategory>('observation');
  const [visibleToFamily, setVisibleToFamily] = useState(false);

  // Column Resizing Handler
  const startResize = (e: React.MouseEvent, panel: 'queue' | 'chat') => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = panel === 'queue' ? queueWidth : chatWidth;

    const handleMove = (moveEvent: MouseEvent) => {
      const delta = panel === 'queue' 
        ? moveEvent.clientX - startX 
        : startX - moveEvent.clientX;
      const newWidth = panel === 'queue'
        ? Math.max(180, Math.min(450, startWidth + delta))
        : Math.max(260, Math.min(500, startWidth + delta));

      if (panel === 'queue') setQueueWidth(newWidth);
      else setChatWidth(newWidth);
    };

    const handleUp = () => {
      document.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseup', handleUp);
      document.body.style.cursor = 'default';
      document.body.style.userSelect = '';
    };

    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  // Filter nurse entries
  const filteredEntries = filterEntriesForNurse(entries, {
    visibilityFilter,
    categoryFilter,
    searchQuery,
    dateRange
  });

  // CRITICAL RULE: Medication entries filtered OUT of nurse care log!
  const careLogEntries = filteredEntries.filter(entry => entry.entryType !== 'medication');

  const unacknowledgedCount = entries.filter(e => !e.acknowledgedByNurseId).length;

  const defaultFamilies = [
    {
      id: 'johnes_family',
      familyId: 'johnes_family',
      patientName: 'Clara Johnes',
      patientPhoto: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200',
      patientAge: 78,
      gender: 'Female',
      bloodType: 'A+',
      weight: '62 kg',
      caregiverName: 'Joanna Johnes',
      chronicConditions: ['Hypertension', 'Osteoarthritis', 'Type 2 Diabetes'],
      allergies: 'Penicillin, Sulfa drugs',
      status: 'attention' as const,
      lastIssue: 'Symptom report: Increased fatigue & dizziness',
      unacknowledged: unacknowledgedCount,
      slaMinutes: 18,
      medications: [
        { id: 'm1', name: 'Donepezil', dose: '5mg', frequency: 'Daily at 08:00' },
        { id: 'm2', name: 'Metformin', dose: '500mg', frequency: 'Twice daily with meals' },
        { id: 'm3', name: 'Ramipril', dose: '2.5mg', frequency: 'Daily morning' }
      ],
      emergencyContact: {
        name: 'Joanna Johnes',
        relationship: 'Daughter / Primary Caregiver',
        phone: '+49 171 5550192'
      },
      careNotes: 'Patient experiences occasional morning dizziness. Preferred routine includes mild garden walking before noon. High fall prevention priority.'
    },
    {
      id: 'weber_family',
      familyId: 'weber_family',
      patientName: 'Heinrich Weber',
      patientPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
      patientAge: 82,
      gender: 'Male',
      bloodType: 'O-',
      weight: '74 kg',
      caregiverName: 'Markus Weber',
      chronicConditions: ['Type 2 Diabetes (Stable)', 'Heart Failure (Stage II)'],
      allergies: 'Aspirin, Iodine Contrast',
      status: 'stable' as const,
      lastIssue: 'Daily routine checklist completed',
      unacknowledged: 0,
      slaMinutes: 42,
      medications: [
        { id: 'm4', name: 'Insulin Glargine', dose: '14 units', frequency: 'Bedtime' },
        { id: 'm5', name: 'Torsemide', dose: '10mg', frequency: 'Daily morning' }
      ],
      emergencyContact: {
        name: 'Markus Weber',
        relationship: 'Son',
        phone: '+49 172 5550881'
      },
      careNotes: 'Daily fluid intake and weight checks are logged by Markus every evening.'
    },
    {
      id: 'schmidt_family',
      familyId: 'schmidt_family',
      patientName: 'Martha Schmidt',
      patientPhoto: 'https://images.unsplash.com/photo-1566616213894-2d4e1baee5d8?auto=format&fit=crop&q=80&w=200',
      patientAge: 75,
      gender: 'Female',
      bloodType: 'B+',
      weight: '58 kg',
      caregiverName: 'Elena Schmidt',
      chronicConditions: ['Dementia (Early Stage)', 'Osteoporosis'],
      allergies: 'Latex',
      status: 'urgent' as const,
      lastIssue: 'Medication double dose alert',
      unacknowledged: 2,
      slaMinutes: 8,
      medications: [
        { id: 'm6', name: 'Memantine', dose: '10mg', frequency: 'Twice daily' },
        { id: 'm7', name: 'Alendronate', dose: '70mg', frequency: 'Weekly on Sunday' }
      ],
      emergencyContact: {
        name: 'Elena Schmidt',
        relationship: 'Niece',
        phone: '+49 173 5550334'
      },
      careNotes: 'Requires smart medication strip lock. High risk of confusion during medication dosing.'
    }
  ];

  const [assignedFamilies, setAssignedFamilies] = useState<any[]>(defaultFamilies);
  const [chatMessages, setChatMessages] = useState<Message[]>(messages);

  // Poll for assigned families from backend
  useEffect(() => {
    let isMounted = true;
    const fetchFamilies = async () => {
      try {
        const res = await fetch('/api/nurse/families');
        if (res.ok) {
          const apiFamilies = await res.json();
          if (isMounted && Array.isArray(apiFamilies) && apiFamilies.length > 0) {
            setAssignedFamilies(apiFamilies);
          }
        }
      } catch (e) {}
    };

    fetchFamilies();
    const interval = setInterval(fetchFamilies, 3000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Poll for chat messages of the selected family
  useEffect(() => {
    let isMounted = true;
    const fetchFamilyMessages = async () => {
      if (!selectedFamily) return;
      try {
        const res = await fetch(`/api/messages?familyId=${selectedFamily}`);
        if (res.ok) {
          const apiMsgs = await res.json();
          if (isMounted && Array.isArray(apiMsgs)) {
            setChatMessages(apiMsgs);
          }
        }
      } catch (e) {}
    };

    fetchFamilyMessages();
    const interval = setInterval(fetchFamilyMessages, 3000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [selectedFamily]);

  const currentFamilyObj = assignedFamilies.find(f => f.id === selectedFamily || f.familyId === selectedFamily) || assignedFamilies[0] || defaultFamilies[0];

  const handleOpenAddNote = () => {
    setEditingEntryId(null);
    setNoteTitle('');
    setNoteContent('');
    setNoteCategory('observation');
    setVisibleToFamily(false);
    setIsNoteModalOpen(true);
  };

  const handleOpenEditNote = (entry: CareLogEntry) => {
    setEditingEntryId(entry.id);
    setNoteTitle(entry.title || '');
    setNoteContent(entry.content || '');
    const category = entry.nurse_note_type ?? entry.nurseNoteType ?? 'observation';
    setNoteCategory(category);
    setVisibleToFamily(entry.visibility === 'family_visible');
    setIsNoteModalOpen(true);
  };

  const handleSaveNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;

    const categoryDef = CATEGORY_DEFINITIONS[noteCategory];
    const visibility: NoteVisibility = visibleToFamily ? 'family_visible' : 'nurse_only';
    
    const entryId = editingEntryId || `nurse_note_${Date.now()}`;
    const newEntry: CareLogEntry = {
      id: entryId,
      familyId: selectedFamily,
      caregiverId: 'sarah_nurse',
      caregiverName: 'Sarah Meyer, RN',
      entryType: 'note',
      title: noteTitle.trim() || `Nurse Note: ${categoryDef.label}`,
      content: noteContent.trim(),
      createdAt: 'Today, ' + new Date().toLocaleTimeString(lang === 'en' ? 'en-US' : 'de-DE', { hour: '2-digit', minute: '2-digit' }),
      acknowledgedByNurseId: 'sarah_nurse',
      visibility,
      nurse_note_type: noteCategory,
      nurseNoteType: noteCategory
    };

    const auditLog = createAuditLogEntry({
      userId: 'sarah_nurse',
      userRole: 'nurse',
      action: editingEntryId ? 'NURSE_NOTE_EDITED' : 'NURSE_NOTE_CREATED',
      entityId: entryId,
      details: {
        category: noteCategory,
        visibility,
        title: newEntry.title
      }
    });

    if (onSaveNurseNote) {
      onSaveNurseNote(newEntry, auditLog);
    }

    setIsNoteModalOpen(false);
  };

  const handleChatSend = async (
    text: string, 
    type: 'text' | 'photo' | 'voice' | 'file', 
    mediaUrl?: string, 
    extraData?: any
  ) => {
    const msgData = {
      familyId: selectedFamily,
      senderId: 'sarah_nurse',
      senderName: 'Nurse Sarah Meyer',
      senderRole: 'nurse' as const,
      type: type,
      content: text,
      mediaUrl: mediaUrl || extraData?.mediaUrl,
      duration: extraData?.duration,
      fileName: extraData?.fileName,
      fileSize: extraData?.fileSize,
      waveform: extraData?.waveform
    };

    // Trigger parent callback (which updates state and persists to /api/messages)
    onSendMessage(
      text, 
      type === 'text' ? undefined : type, 
      mediaUrl, 
      extraData?.duration, 
      extraData
    );
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#F8FAF9] text-left overflow-hidden font-sans fixed inset-0 z-40">
      
      {/* Lightbox Modal */}
      <LightboxModal imageUrl={lightboxUrl} onClose={() => setLightboxUrl(null)} />

      {/* Top Console Bar */}
      <header className="bg-[#2F4F4F] text-white px-4 py-3 flex items-center justify-between flex-shrink-0 z-30 shadow-sm border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#E0B16E] text-[#2F4F4F] flex items-center justify-center font-bold text-sm">
            RN
          </div>
          <div>
            <h1 className="text-sm font-bold leading-tight">Clinical Console — Sarah Meyer, RN</h1>
            <p className="text-[10px] text-white/70">Berlin Pflegedienst Nord-West · Active Duty</p>
          </div>
        </div>

        {/* Mobile Navigation Tabs (<1024px) */}
        <div className="flex lg:hidden bg-white/10 p-1 rounded-xl gap-1 text-xs">
          <button 
            onClick={() => setMobileTab('queue')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              mobileTab === 'queue' ? 'bg-[#E0B16E] text-[#2F4F4F]' : 'text-white'
            }`}
          >
            Queue ({assignedFamilies.length})
          </button>
          <button 
            onClick={() => setMobileTab('carelog')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              mobileTab === 'carelog' ? 'bg-[#E0B16E] text-[#2F4F4F]' : 'text-white'
            }`}
          >
            Care Log
          </button>
          <button 
            onClick={() => setMobileTab('chat')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              mobileTab === 'chat' ? 'bg-[#E0B16E] text-[#2F4F4F]' : 'text-white'
            }`}
          >
            Chat
          </button>
        </div>

        <button 
          onClick={onLogout}
          className="bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
        >
          Sign Out
        </button>
      </header>

      {/* 3-COLUMN DESKTOP / TABBED MOBILE BODY */}
      <div className="flex-1 flex overflow-hidden relative" id="nurse-dashboard">
        
        {/* COLUMN 1: QUEUE (left) */}
        <div 
          id="queue-panel"
          className={`h-full flex-col bg-white border-r border-[#A8C5BC]/30 flex-shrink-0 ${
            mobileTab === 'queue' ? 'flex w-full' : 'hidden lg:flex'
          }`}
          style={{ width: typeof window !== 'undefined' && window.innerWidth >= 1024 ? queueWidth : '100%', minWidth: 180, maxWidth: 450 }}
        >
          <div className="p-4 border-b border-[#A8C5BC]/30 bg-[#F8FAF9]">
            <h2 className="text-base font-bold text-[#2F4F4F]">Priority Care Queue</h2>
            <p className="text-xs text-[#52796F]">{assignedFamilies.length} assigned families</p>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#A8C5BC]/20">
            {assignedFamilies.map(family => (
              <div 
                key={family.id}
                onClick={() => {
                  setSelectedFamily(family.id);
                  setMobileTab('carelog');
                }}
                className={`p-4 cursor-pointer hover:bg-[#F8FAF9] transition-colors relative ${
                  selectedFamily === family.id ? 'bg-[#F8FAF9] border-l-4 border-l-[#E0B16E]' : ''
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-bold text-sm text-[#2F4F4F]">{family.patientName}</p>
                    <p className="text-xs text-[#52796F]">Caregiver: {family.caregiverName}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    family.status === 'urgent' ? 'bg-[#A5342A]/10 text-[#A5342A]' :
                    family.status === 'attention' ? 'bg-[#E0B16E]/20 text-[#B87A28]' :
                    'bg-[#3E6B44]/10 text-[#3E6B44]'
                  }`}>
                    {family.status}
                  </span>
                </div>

                <p className="text-xs text-[#52796F] mt-1 line-clamp-1">{family.lastIssue}</p>

                <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#A8C5BC]/15">
                  <div className="flex items-center gap-1.5">
                    {family.unacknowledged > 0 && (
                      <span className="px-2 py-0.5 bg-[#A5342A] text-white text-[10px] rounded-full font-bold animate-pulse">
                        {family.unacknowledged} New
                      </span>
                    )}
                  </div>
                  <span className={`text-[11px] font-mono font-bold flex items-center gap-1 ${
                    family.slaMinutes < 30 ? 'text-[#A5342A]' : family.slaMinutes < 60 ? 'text-[#B87A28]' : 'text-[#52796F]'
                  }`}>
                    <Clock size={11} /> {family.slaMinutes}m SLA
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RESIZER 1 (Desktop only) */}
        <div 
          className="hidden lg:block w-1 bg-[#A8C5BC]/40 hover:bg-[#E0B16E] cursor-col-resize transition-colors relative z-20 flex-shrink-0"
          onMouseDown={(e) => startResize(e, 'queue')}
        />

        {/* COLUMN 2: CARE LOG & PATIENT INFO (center) */}
        <div className={`flex-1 flex-col min-w-[280px] overflow-y-auto bg-white ${
          mobileTab === 'carelog' ? 'flex w-full' : 'hidden lg:flex'
        }`}>
          
          {/* Patient Details Header (sticky top of center column) */}
          <div className="sticky top-0 bg-white border-b border-[#A8C5BC]/30 p-4 z-10 flex-shrink-0 shadow-2xs">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full overflow-hidden bg-[#A8C5BC]/20 border border-[#A8C5BC]/30 flex-shrink-0">
                  <img src={currentFamilyObj.patientPhoto} alt={currentFamilyObj.patientName} className="w-full h-full object-cover" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#2F4F4F]">{currentFamilyObj.patientName}</h2>
                  <p className="text-xs text-[#52796F]">
                    {currentFamilyObj.patientAge} years · {currentFamilyObj.gender} · ID: {currentFamilyObj.id}
                  </p>
                </div>
              </div>
              <div className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                currentFamilyObj.status === 'stable' ? 'bg-[#3E6B44]/10 text-[#3E6B44]' :
                currentFamilyObj.status === 'attention' ? 'bg-[#E0B16E]/20 text-[#B87A28]' :
                'bg-[#A5342A]/10 text-[#A5342A]'
              }`}>
                {currentFamilyObj.status}
              </div>
            </div>
            
            {/* Quick info grid */}
            <div className="grid grid-cols-2 gap-2 mb-3">
              <div className="p-2 bg-[#F8FAF9] rounded-xl border border-[#A8C5BC]/20">
                <p className="text-[11px] text-[#52796F]">Blood Type</p>
                <p className="text-xs font-semibold text-[#2F4F4F]">{currentFamilyObj.bloodType || 'Unknown'}</p>
              </div>
              <div className="p-2 bg-[#F8FAF9] rounded-xl border border-[#A8C5BC]/20">
                <p className="text-[11px] text-[#52796F]">Weight</p>
                <p className="text-xs font-semibold text-[#2F4F4F]">{currentFamilyObj.weight || '—'}</p>
              </div>
            </div>
            
            {/* Allergies — prominent if present */}
            {currentFamilyObj.allergies && (
              <div className="p-2.5 bg-[#A5342A]/5 border border-[#A5342A]/20 rounded-xl mb-2 flex items-center gap-2">
                <AlertTriangle className="text-[#A5342A] flex-shrink-0" size={16} />
                <p className="text-xs text-[#A5342A] font-semibold">
                  ⚠ Allergies: {Array.isArray(currentFamilyObj.allergies) ? (currentFamilyObj.allergies as string[]).join(', ') : String(currentFamilyObj.allergies)}
                </p>
              </div>
            )}
            
            {/* Expandable full details */}
            <details className="group" open>
              <summary className="text-xs font-bold text-[#2F4F4F] cursor-pointer flex items-center gap-2 select-none hover:text-[#23423E]">
                <span>View full patient details</span>
                <ChevronDown className="w-4 h-4 group-open:rotate-180 transition-transform text-[#52796F]" />
              </summary>
              <div className="mt-3 space-y-3 border-t border-[#A8C5BC]/30 pt-3 text-xs">
                <div>
                  <p className="font-semibold text-[#2F4F4F]">Chronic Conditions</p>
                  <p className="text-[#52796F]">
                    {Array.isArray(currentFamilyObj.chronicConditions) 
                      ? currentFamilyObj.chronicConditions.join(', ') 
                      : currentFamilyObj.chronicConditions || 'None recorded'}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#2F4F4F]">Current Medications</p>
                  <ul className="list-disc list-inside text-[#52796F] space-y-0.5 mt-0.5">
                    {currentFamilyObj.medications?.map(med => (
                      <li key={med.id}>{med.name} {med.dose} · {med.frequency}</li>
                    )) || <li>None recorded</li>}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#2F4F4F]">Emergency Contact</p>
                  <p className="text-[#52796F]">
                    {currentFamilyObj.emergencyContact?.name} ({currentFamilyObj.emergencyContact?.relationship})<br/>
                    {currentFamilyObj.emergencyContact?.phone}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#2F4F4F]">Care Notes</p>
                  <p className="text-[#52796F]">{currentFamilyObj.careNotes || 'No notes'}</p>
                </div>
              </div>
            </details>
          </div>

          {/* Care Log & Clinical Tools Scroll Area */}
          <div className="p-4 space-y-6">
            
            {/* Continuity Tracker Header */}
            <ContinuityTracker
              assignedAt="2026-01-22T08:00:00Z"
              nurseName="Nurse Sarah Meyer"
              variant="nurse_portal_header"
            />

            {/* Confidence Status Selector */}
            <NurseConfidenceSelector
              familyId={selectedFamily}
              assignedNurseId="sarah_nurse"
              nurseId="sarah_nurse"
              nurseName="Nurse Sarah Meyer"
              nurseRole="nurse"
            />

            {/* Care Log Timeline Block */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#A8C5BC]/20 pb-3">
                <div>
                  <h3 className="text-base font-bold text-[#2F4F4F]">Patient Care Logs</h3>
                  <p className="text-xs text-[#52796F]">
                    Review symptom reports and record private nurse observations ({careLogEntries.length} entries)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenAddNote}
                  className="bg-[#2F4F4F] hover:bg-[#23423E] text-white font-bold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95 transition-transform"
                >
                  <Plus size={16} /> Add Private Note
                </button>
              </div>

              {/* Search & Filters */}
              <div className="bg-[#F8FAF9] p-3 rounded-2xl border border-[#A8C5BC]/30 space-y-2">
                <div className="flex gap-2 items-center">
                  <div className="relative flex-1">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#52796F]" />
                    <input 
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search log or nurse note..."
                      className="w-full bg-white border border-[#A8C5BC]/40 rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#2F4F4F] focus:outline-none focus:border-[#2F4F4F]"
                    />
                  </div>
                  <select
                    value={visibilityFilter}
                    onChange={(e) => setVisibilityFilter(e.target.value as any)}
                    className="bg-white border border-[#A8C5BC]/40 rounded-xl px-2.5 py-1.5 text-xs text-[#2F4F4F] font-bold"
                  >
                    <option value="all">All Notes</option>
                    <option value="nurse_only">🔒 Staff Only</option>
                    <option value="family_visible">👁 Family Visible</option>
                  </select>
                </div>
              </div>

              {/* Care Log List (MEDICATION ENTRIES EXCLUDED) */}
              {careLogEntries.length === 0 ? (
                <div className="bg-[#F8FAF9] p-8 rounded-2xl text-center text-xs text-[#52796F] border border-[#A8C5BC]/20 italic">
                  No care log entries match the current filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {careLogEntries.map((entry) => {
                    const isUnack = !entry.acknowledgedByNurseId;
                    const isNurseNote = entry.entryType === 'note';

                    return (
                      <div 
                        key={entry.id} 
                        className={`p-4 rounded-2xl border transition-all ${
                          isNurseNote 
                            ? 'bg-[#A8C5BC]/15 border-[#3F6E68]/30' 
                            : isUnack 
                            ? 'bg-white border-[#E0B16E] shadow-xs' 
                            : 'bg-white border-[#A8C5BC]/30'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-[#2F4F4F]">{entry.title}</span>
                              <span className="text-[10px] font-mono text-[#52796F]">{formatReadableCareLogDate(entry.createdAt, lang)}</span>
                              {entry.visibility === 'nurse_only' && (
                                <span className="bg-[#2F4F4F] text-white text-[9px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                                  <Lock size={9} /> Staff Only
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#2F4F4F] mt-1 leading-relaxed">{entry.content}</p>
                            <p className="text-[10px] text-[#52796F] mt-1">Logged by {entry.caregiverName}</p>
                          </div>

                          {/* Acknowledge Button or Status */}
                          {isUnack && !isNurseNote ? (
                            <button 
                              type="button"
                              onClick={() => onAcknowledgeEntry(entry.id, 'looks_okay', 'Reviewed by nurse')}
                              className="bg-[#2F4F4F] hover:bg-[#23423E] text-white px-3 py-1.5 rounded-xl text-xs font-bold active:scale-95 transition-transform cursor-pointer shadow-xs flex-shrink-0"
                            >
                              Acknowledge
                            </button>
                          ) : (
                            <div className="flex items-center gap-1.5 text-[11px] text-[#3E6B44] font-bold flex-shrink-0">
                              <CheckCircle size={14} /> Seen
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

            </div>
          </div>
        </div>

        {/* RESIZER 2 (Desktop only) */}
        <div 
          className="hidden lg:block w-1 bg-[#A8C5BC]/40 hover:bg-[#E0B16E] cursor-col-resize transition-colors relative z-20 flex-shrink-0"
          onMouseDown={(e) => startResize(e, 'chat')}
        />

        {/* COLUMN 3: CHAT (right) */}
        <div 
          id="chat-panel"
          className={`h-full flex-col bg-white border-l border-[#A8C5BC]/30 flex-shrink-0 ${
            mobileTab === 'chat' ? 'flex w-full' : 'hidden lg:flex'
          }`}
          style={{ width: typeof window !== 'undefined' && window.innerWidth >= 1024 ? chatWidth : '100%', minWidth: 260, maxWidth: 500 }}
        >
          {/* Header */}
          <div className="p-4 border-b border-[#A8C5BC]/30 bg-[#F8FAF9] flex items-center justify-between flex-shrink-0">
            <div>
              <h2 className="text-base font-bold text-[#2F4F4F]">{currentFamilyObj.patientName} Chat</h2>
              <p className="text-xs text-[#52796F]">Caregiver: {currentFamilyObj.caregiverName}</p>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-[#3E6B44] animate-pulse" title="Live thread" />
          </div>

          {/* Messages Thread */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAF9]/50">
            {chatMessages.length === 0 ? (
              <div className="text-center py-12 text-[#52796F] text-xs italic">
                No past chat history with {currentFamilyObj.caregiverName}. Start typing below.
              </div>
            ) : (
              chatMessages.map(msg => (
                <ChatBubble 
                  key={msg.id} 
                  message={msg} 
                  isNurse={true} 
                  onOpenLightbox={(url) => setLightboxUrl(url)} 
                />
              ))
            )}
          </div>

          {/* Chat Input Footer */}
          <div className="p-3 border-t border-[#A8C5BC]/30 bg-white flex-shrink-0">
            <ChatInput 
              onSend={handleChatSend} 
              familyId={selectedFamily} 
              placeholder={`Message ${currentFamilyObj.caregiverName}...`} 
            />
          </div>
        </div>

      </div>

      {/* PRIVATE NURSE NOTE MODAL */}
      {isNoteModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#A8C5BC]/30">
            <div className="flex justify-between items-center border-b border-[#A8C5BC]/20 pb-3">
              <h3 className="font-bold text-base text-[#2F4F4F]">
                {editingEntryId ? 'Edit Private Nurse Note' : 'Add Private Nurse Note'}
              </h3>
              <button onClick={() => setIsNoteModalOpen(false)} className="text-[#52796F] hover:text-[#2F4F4F]">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveNoteSubmit} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-[#2F4F4F] block mb-1">Category</label>
                <select 
                  value={noteCategory} 
                  onChange={(e) => setNoteCategory(e.target.value as any)}
                  className="w-full bg-[#F8FAF9] border border-[#A8C5BC]/40 rounded-xl p-2.5 text-xs text-[#2F4F4F] font-bold"
                >
                  <option value="observation">Observation</option>
                  <option value="follow_up">Follow-up needed</option>
                  <option value="education_needed">Education needed</option>
                  <option value="family_dynamic">Family dynamic</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#2F4F4F] block mb-1">Note Title</label>
                <input 
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="e.g. Dizziness observation & hydration advice"
                  className="w-full bg-[#F8FAF9] border border-[#A8C5BC]/40 rounded-xl p-2.5 text-xs text-[#2F4F4F]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#2F4F4F] block mb-1">Clinical Details</label>
                <textarea 
                  required
                  rows={4}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Enter confidential observation details..."
                  className="w-full bg-[#F8FAF9] border border-[#A8C5BC]/40 rounded-xl p-2.5 text-xs text-[#2F4F4F] resize-none"
                />
              </div>

              <div className="flex items-center justify-between p-3 bg-[#F8FAF9] rounded-xl border border-[#A8C5BC]/20">
                <span className="text-xs font-bold text-[#2F4F4F]">Visible to family</span>
                <button 
                  type="button" 
                  onClick={() => setVisibleToFamily(!visibleToFamily)}
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                    visibleToFamily ? 'bg-[#2F4F4F]' : 'bg-[#A8C5BC]'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                    visibleToFamily ? 'translate-x-6' : 'translate-x-1'
                  }`} />
                </button>
              </div>

              <button 
                type="submit"
                className="w-full py-3 bg-[#2F4F4F] hover:bg-[#23423E] text-white font-bold text-sm rounded-xl cursor-pointer"
              >
                Save Note
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      <LightboxModal imageUrl={lightboxUrl} onClose={() => setLightboxUrl(null)} />

    </div>
  );
}
