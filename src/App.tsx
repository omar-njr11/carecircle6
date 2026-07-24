import React, { useState, useEffect } from 'react';
import { 
  Menu,
  Home, 
  History, 
  Users, 
  Settings, 
  LogOut,
  Stethoscope,
  Check,
  ListTodo,
  Trophy,
  User,
  Bell,
  Pill
} from 'lucide-react';
import { 
  CareLogEntry, 
  Message, 
  MedicationReminder, 
  FamilyMember, 
  CareProfile,
  CareChecklistTemplate,
  CareChecklistCompletion
} from './types';
import { createDefaultChecklistTemplates } from './data/defaultChecklists';
import { getTodayDateKey } from './utils/checklistEngine';
import { recalculateAllSmartReminders } from './utils/medicationSmartEngine';
import { syncChecklistTemplatesWithReminders, syncReminderToChecklist } from './utils/medicationSync';
import Login from './components/Login';
import HomeDashboard from './components/HomeDashboard';
import SymptomTriage from './components/SymptomTriage';
import CareLog from './components/CareLog';
import PatientProfile from './components/PatientProfile';
import FamilySharing from './components/FamilySharing';
import NursePortal from './components/NursePortal';
import ExportReport from './components/ExportReport';
import SettingsTab from './components/SettingsTab';
import DailyCareChecklist from './components/DailyCareChecklist';
import NurseWorkloadDashboard from './components/NurseWorkloadDashboard';
import NurseProfile from './components/NurseProfile';
import CareJourneyView, { MilestoneCelebrationModal } from './components/CareJourneyView';
import UserProfile from './components/UserProfile';
import HamburgerDrawer from './components/HamburgerDrawer';
import MedicationTracker from './components/MedicationTracker';
import { CareCircleLogo, translations } from './lib/constants';

// Initial Mock Seed Data
const initialProfile: CareProfile = {
  patientId: 'patient_1',
  familyId: 'johnes_family',
  patientName: 'Clara Johnes',
  patientAge: 78,
  chronicConditions: ['Mild-to-Moderate Dementia', 'Hypertension (Stable)', 'Osteoarthritis'],
  allergies: ['Penicillin', 'Sulfa Drugs'],
  medications: [
    { name: 'Donepezil', dose: '5mg', frequency: 'Once daily (morning)' },
    { name: 'Amlodipine', dose: '5mg', frequency: 'Once daily (evening)' },
    { name: 'Calcium + D3', dose: '600mg', frequency: 'Once daily' }
  ],
  medicalFiles: [
    { id: 'f_1', name: 'Brain MRI Scan - Neurologist Berlin.pdf', date: '14.01.2026', type: 'MRI Scan' },
    { id: 'f_2', name: 'Thyroid Blood Panel Results.pdf', date: '05.05.2026', type: 'Lab Report' },
    { id: 'f_3', name: 'GP Cardiology Discharger Letter.pdf', date: '22.06.2026', type: 'Clinical Letter' }
  ]
};

const todayIsoDate = new Date().toISOString().split('T')[0];
const takenTimeSeed = new Date();
takenTimeSeed.setHours(8, 22, 0, 0);

const initialRemindersRaw: MedicationReminder[] = [
  { 
    id: 'rem_1', 
    familyId: 'johnes_family', 
    medName: 'Donepezil', 
    dose: '5mg', 
    timeOfDay: '08:15', 
    scheduledDate: todayIsoDate,
    status: 'upcoming',
    taken: false,
    takenAt: null,
    contextNote: 'Take with morning breakfast',
    active: true
  },
  { 
    id: 'rem_2', 
    familyId: 'johnes_family', 
    medName: 'Metformin', 
    dose: '500mg', 
    timeOfDay: '12:30', 
    scheduledDate: todayIsoDate,
    status: 'due',
    taken: false,
    takenAt: null,
    contextNote: 'Take midday with lunch',
    active: true
  },
  { 
    id: 'rem_3', 
    familyId: 'johnes_family', 
    medName: 'Ramipril', 
    dose: '2.5mg', 
    timeOfDay: '17:00', 
    scheduledDate: todayIsoDate,
    status: 'upcoming',
    taken: false,
    takenAt: null,
    contextNote: 'Take in late afternoon',
    active: true
  },
  { 
    id: 'rem_4', 
    familyId: 'johnes_family', 
    medName: 'Amlodipine', 
    dose: '5mg', 
    timeOfDay: '19:00', 
    scheduledDate: todayIsoDate,
    status: 'upcoming',
    taken: false,
    takenAt: null,
    contextNote: 'Take with evening dinner',
    active: true
  }
];

// Helper to generate 14 days of realistic historical medication log entries
const generateSeedMedicationLogs = (): CareLogEntry[] => {
  const logs: CareLogEntry[] = [];
  const now = new Date();

  for (let i = 1; i <= 12; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(8, 15, 0, 0); // 08:15 AM
    logs.push({
      id: `log_seed_med_${i}`,
      familyId: 'johnes_family',
      caregiverId: 'joanna_user',
      caregiverName: 'Joanna (Primary)',
      entryType: 'medication',
      title: 'Medication: Donepezil',
      content: 'Donepezil 5mg taken',
      createdAt: d.toISOString()
    });
  }

  for (let i = 1; i <= 8; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(19, 0, 0, 0); // 19:00 PM
    logs.push({
      id: `log_seed_aml_${i}`,
      familyId: 'johnes_family',
      caregiverId: 'joanna_user',
      caregiverName: 'Joanna (Primary)',
      entryType: 'medication',
      title: 'Medication: Amlodipine',
      content: 'Amlodipine 5mg taken',
      createdAt: d.toISOString()
    });
  }

  return logs;
};

const initialLogs: CareLogEntry[] = [
  ...generateSeedMedicationLogs(),
  {
    id: 'log_1',
    familyId: 'johnes_family',
    caregiverId: 'joanna_user',
    caregiverName: 'Joanna (Primary)',
    entryType: 'routine',
    title: 'Morning Routine Complete',
    content: 'Mom woke up in a pleasant mood. Assisted her with light stretching and walking to the dining table. Vital signs recorded as stable.',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    acknowledgedByNurseId: 'sarah_nurse',
    acknowledgedAt: '08:45 AM'
  },
  {
    id: 'log_2',
    familyId: 'johnes_family',
    caregiverId: 'joanna_user',
    caregiverName: 'Joanna (Primary)',
    entryType: 'symptom',
    title: 'Mild Disorientation observed',
    content: 'Mom had a brief moment of disorientation asking if her sister Clara was visiting today. Resolved after gentle redirection and some sips of water.',
    createdAt: new Date(Date.now() - 1800000).toISOString(),
    urgent: true
  }
];

const initialReminders: MedicationReminder[] = recalculateAllSmartReminders(initialRemindersRaw, initialLogs);

const initialMessages: Message[] = [
  {
    id: 'msg_1',
    familyId: 'johnes_family',
    senderId: 'joanna_user',
    senderName: 'Joanna',
    senderRole: 'caregiver',
    type: 'text',
    content: 'Hi Nurse Sarah, Clara slept well last night and took her morning breakfast.',
    createdAt: 'Today, 08:35 AM'
  },
  {
    id: 'msg_voice_caregiver',
    familyId: 'johnes_family',
    senderId: 'joanna_user',
    senderName: 'Joanna',
    senderRole: 'caregiver',
    type: 'voice',
    content: 'Voice message: Morning vitals and hydration update',
    mediaUrl: 'data:audio/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwEAAAAAABy4AJ1mA2fssC64AJuCAU30gU21gU24AE24AJe3gQF13AG3ABy4AJ1mA2fssA==',
    duration: 7,
    voiceDuration: 7,
    waveform: [40, 65, 90, 75, 50, 80, 95, 60, 40, 70, 55, 85, 45, 65],
    attachmentType: 'voice',
    createdAt: 'Today, 08:37 AM'
  },
  {
    id: 'msg_photo_nurse',
    familyId: 'johnes_family',
    senderId: 'sarah_nurse',
    senderName: 'Nurse Sarah',
    senderRole: 'nurse',
    type: 'photo',
    content: 'Updated medication schedule chart for Clara this week.',
    caption: 'Updated medication schedule chart for Clara this week.',
    mediaUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=600',
    attachmentType: 'photo',
    attachmentUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=600',
    createdAt: 'Today, 08:40 AM'
  },
  {
    id: 'msg_text_caregiver',
    familyId: 'johnes_family',
    senderId: 'joanna_user',
    senderName: 'Joanna',
    senderRole: 'caregiver',
    type: 'text',
    content: 'Thank you Nurse Sarah, Clara is feeling much better after taking her medication.',
    createdAt: 'Today, 08:42 AM'
  },
  {
    id: 'msg_2',
    familyId: 'johnes_family',
    senderId: 'sarah_nurse',
    senderName: 'Nurse Sarah',
    senderRole: 'nurse',
    type: 'text',
    content: "Good morning Joanna! That's wonderful news. Keep an eye on her hydration today, as dehydration is a common trigger for morning fatigue.",
    createdAt: 'Today, 08:45 AM',
    readAt: 'Today, 08:47 AM'
  }
];

const initialFamily: FamilyMember[] = [
  { id: 'fam_1', name: 'Joanna Johnes', relationship: 'Daughter (Primary)', email: 'joanna@carecircle.com', role: 'primary', status: 'active' },
  { id: 'fam_2', name: 'David Johnes', relationship: 'Son (Sibling)', email: 'david@carecircle.com', role: 'secondary', status: 'active' },
  { id: 'fam_3', name: 'Clara Miller', relationship: 'Sister (Aunt)', email: 'clara@carecircle.com', role: 'secondary', status: 'invited' }
];

export default function App() {
  // Authentication State
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [userEmail, setUserEmail] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<any>(() => {
    const saved = localStorage.getItem('carecircle_current_user');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return {
      name: 'Joanna Johnes',
      email: 'joanna@carecircle.com',
      photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'
    };
  });

  // Preference Settings States
  const [lang, setLang] = useState<'en' | 'de'>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Navigation / Views states
  const [currentViewMode, setCurrentViewMode] = useState<'caregiver' | 'nurse_portal' | 'workload_dashboard'>('caregiver');
  const [activeTab, setActiveTab] = useState<string>('home');
  const [isTriaging, setIsTriaging] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [showProfile, setShowProfile] = useState<boolean>(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(true);
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [initialNurseMessage, setInitialNurseMessage] = useState<string>('');

  // App-wide Mock Data States with Multi-Patient Support
  const [profiles, setProfiles] = useState<CareProfile[]>([
    { ...initialProfile, patientId: 'patient_1' },
    {
      familyId: 'johnes_family',
      patientId: 'patient_2',
      patientName: 'Heinrich Johnes',
      patientAge: 82,
      patientAvatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDQq0nK8pP74D4T4M9H9N9P9Q9R9S9T9U9V9W9X9Y9Z',
      chronicConditions: ['Type 2 Diabetes (Stable)', 'Mild Heart Failure (NYHA Class I)'],
      allergies: ['Aspirin', 'Iodine Contrast'],
      medications: [
        { name: 'Metformin', dose: '1000mg', frequency: 'Twice daily with meals' },
        { name: 'Ramipril', dose: '2.5mg', frequency: 'Once daily (evening)' }
      ],
      medicalFiles: []
    }
  ]);
  const [activePatientId, setActivePatientId] = useState<string>('patient_1');
  const careProfile = profiles.find(p => p.patientId === activePatientId) || profiles[0];

  const [reminders, setReminders] = useState<MedicationReminder[]>(initialReminders);
  const [careLogs, setCareLogs] = useState<CareLogEntry[]>(initialLogs);
  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = localStorage.getItem('chat_backup_johnes_family');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const hasPhoto = parsed.some(m => m.type === 'photo' || m.attachmentType === 'photo');
          if (hasPhoto) return parsed;
        }
      } catch (e) {}
    }
    return initialMessages;
  });

  useEffect(() => {
    localStorage.setItem('chat_backup_johnes_family', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const activeFamilyId = localStorage.getItem('carecircle_family_id') || careProfile?.familyId || 'johnes_family';
        const res = await fetch(`/api/messages?familyId=${activeFamilyId}`);
        if (res.ok) {
          const apiMsgs = await res.json();
          if (Array.isArray(apiMsgs) && apiMsgs.length > 0) {
            setMessages(apiMsgs);
          }
        }
      } catch (e) {}
    };

    fetchMessages();
    const interval = setInterval(fetchMessages, 3000);
    return () => clearInterval(interval);
  }, [activePatientId]);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>(initialFamily);

  // Daily Care Checklist State & Persistence
  const [checklistTemplates, setChecklistTemplates] = useState<CareChecklistTemplate[]>(() => {
    const defaultTpls = createDefaultChecklistTemplates('johnes_family');
    const saved = localStorage.getItem('carecircle_checklist_templates');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return syncChecklistTemplatesWithReminders(parsed, initialReminders);
      } catch (e) {}
    }
    return syncChecklistTemplatesWithReminders(defaultTpls, initialReminders);
  });

  const [checklistCompletions, setChecklistCompletions] = useState<CareChecklistCompletion[]>(() => {
    // Reset completions on sync update so checklist starts completely clean
    localStorage.removeItem('carecircle_checklist_completions');
    return [];
  });

  // Keep checklist templates synced whenever medication reminders change
  useEffect(() => {
    setChecklistTemplates(prev => syncChecklistTemplatesWithReminders(prev, reminders));
  }, [reminders]);

  useEffect(() => {
    localStorage.setItem('carecircle_checklist_templates', JSON.stringify(checklistTemplates));
  }, [checklistTemplates]);

  useEffect(() => {
    localStorage.setItem('carecircle_checklist_completions', JSON.stringify(checklistCompletions));
  }, [checklistCompletions]);

  // Real-time Nurse Notifications State
  const [nurseNotifications, setNurseNotifications] = useState<any[]>([
    {
      id: 'n_1',
      patientId: 'patient_1',
      patientName: 'Clara Johnes',
      message: 'Caregiver connected. Active care circle is live.',
      timestamp: 'Today, 08:30 AM',
      read: false
    }
  ]);

  // Caregiver Notifications State & Persistence (Requirement A)
  const [caregiverNotifications, setCaregiverNotifications] = useState<any[]>(() => {
    const saved = localStorage.getItem('carecircle_caregiver_notifications');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [
      {
        id: 'cg_notif_1',
        title: 'Medication due',
        message: 'Donepezil 5mg is due now',
        createdAt: 'Today, 08:15 AM',
        read: false,
        type: 'medication'
      },
      {
        id: 'cg_notif_2',
        title: 'Nurse acknowledged',
        message: 'Nurse Sarah Meyer reviewed your care log entry',
        createdAt: 'Today, 08:45 AM',
        read: false,
        type: 'nurse_ack'
      },
      {
        id: 'cg_notif_3',
        title: 'Status update',
        message: "Your family's status changed to Monitoring",
        createdAt: 'Yesterday, 04:30 PM',
        read: true,
        type: 'status_update'
      },
      {
        id: 'cg_notif_4',
        title: 'Weekly summary',
        message: 'Your weekly summary is ready',
        createdAt: '3 days ago',
        read: true,
        type: 'summary'
      }
    ];
  });

  useEffect(() => {
    localStorage.setItem('carecircle_caregiver_notifications', JSON.stringify(caregiverNotifications));
  }, [caregiverNotifications]);

  const unreadCount = caregiverNotifications.filter(n => !n.read).length;

  const markAllRead = () => {
    setCaregiverNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const markNotificationRead = (id: string) => {
    setCaregiverNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const t = translations[lang];

  // Helper: Trigger notification to assigned nurse
  const notifyNurse = (messageText: string) => {
    const newNotif = {
      id: `notif_${Date.now()}`,
      patientId: careProfile.patientId,
      patientName: careProfile.patientName,
      message: messageText,
      timestamp: 'Today, ' + new Date().toLocaleTimeString(lang === 'en' ? 'en-US' : 'de-DE', { hour: '2-digit', minute: '2-digit' }),
      read: false
    };
    setNurseNotifications(prev => [newNotif, ...prev]);
  };

  // Apply dark/light theme classes to document root
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Synchronize initial URL path to direct nurse portal routing or checklist path
  useEffect(() => {
    const path = window.location.pathname;
    if (path.startsWith('/partner') || path.startsWith('/ops')) {
      setCurrentViewMode('workload_dashboard');
      setIsLoggedIn(true);
      setActiveTab('workload_dashboard');
    } else if (path.startsWith('/nurse')) {
      // Auto-log in as Nurse Sarah for a frictionless developer/user experience!
      setUserEmail('sarah.meyer@berlin-care.de');
      setCurrentViewMode('nurse_portal');
      setIsLoggedIn(true);
      setActiveTab('nurse_portal');
    } else if (path.includes('/nurse-profile') || path.includes('/app/nurse-profile')) {
      setCurrentViewMode('caregiver');
      setIsLoggedIn(true);
      setActiveTab('nurse_profile');
    } else if (path.includes('/checklist')) {
      setActiveTab('checklist');
    }
  }, []);

  // Handler: Handle login event
  const handleLogin = (
    role: 'caregiver' | 'nurse_portal' | 'workload_dashboard', 
    email: string, 
    name?: string, 
    extraData?: any
  ) => {
    setUserEmail(email);
    setCurrentViewMode(role);
    setIsLoggedIn(true);

    if (extraData?.caregiver) {
      const updatedUser = {
        name: extraData.caregiver.name || name || 'Joanna Johnes',
        email: extraData.caregiver.email || email,
        phone: extraData.caregiver.phone || '',
        photoUrl: extraData.caregiver.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'
      };
      setCurrentUser(updatedUser);
      localStorage.setItem('carecircle_current_user', JSON.stringify(updatedUser));
    } else if (name) {
      const updatedUser = { ...currentUser, name, email };
      setCurrentUser(updatedUser);
      localStorage.setItem('carecircle_current_user', JSON.stringify(updatedUser));
    }

    // Refresh custom patient profiles from localStorage if available
    const customProfilesRaw = localStorage.getItem('carecircle_custom_profiles');
    if (customProfilesRaw) {
      try {
        const customProfiles = JSON.parse(customProfilesRaw);
        if (Array.isArray(customProfiles) && customProfiles.length > 0) {
          setProfiles(prev => {
            const merged = [...prev];
            customProfiles.forEach(cp => {
              const idx = merged.findIndex(p => p.patientId === cp.patientId);
              if (idx >= 0) merged[idx] = cp;
              else merged.unshift(cp);
            });
            return merged;
          });
          const activeId = localStorage.getItem('carecircle_active_patient_id') || customProfiles[0].patientId;
          setActivePatientId(activeId);
        }
      } catch (e) {}
    }

    // Route to appropriate initial screen
    if (role === 'nurse_portal') {
      setActiveTab('nurse_portal');
    } else if (role === 'workload_dashboard') {
      setActiveTab('workload_dashboard');
    } else {
      setActiveTab('home');
    }
  };

  const handleUpdateCaregiverPhoto = (newPhotoUrl: string) => {
    const updated = { ...currentUser, photoUrl: newPhotoUrl };
    setCurrentUser(updated);
    localStorage.setItem('carecircle_current_user', JSON.stringify(updated));
  };

  // Handler: Handle logout event
  const handleLogout = () => {
    setIsLoggedIn(false);
    setUserEmail('');
    setIsTriaging(false);
    setIsExporting(false);
    setShowProfile(false);
  };

  // Handler: Caregiver logs medication alert (with bidirectional checklist sync)
  const handleTakeMedication = (id: string) => {
    const targetRem = reminders.find(r => r.id === id);
    const timeNowStr = 'Today, ' + new Date().toLocaleTimeString(lang === 'en' ? 'en-US' : 'de-DE', { hour: '2-digit', minute: '2-digit' });

    setReminders(prev => prev.map(r => r.id === id ? { ...r, status: 'done', taken: true, loggedAt: timeNowStr, lastTakenAt: new Date().toISOString() } : r));

    if (targetRem) {
      const updatedReminder: MedicationReminder = {
        ...targetRem,
        status: 'done',
        taken: true,
        loggedAt: timeNowStr,
        lastTakenAt: new Date().toISOString()
      };

      // Bidirectional sync: mark matching item in Daily Care Checklist as complete
      const newCompletions = syncReminderToChecklist(
        updatedReminder,
        checklistTemplates,
        checklistCompletions,
        getTodayDateKey(),
        'johnes_family',
        'joanna_user'
      );
      setChecklistCompletions(newCompletions);

      // Auto-create log entry of type 'medication'
      const newEntry: CareLogEntry = {
        id: `log_med_${Date.now()}`,
        familyId: 'johnes_family',
        caregiverId: 'joanna_user',
        caregiverName: 'Joanna (Primary)',
        entryType: 'medication',
        title: lang === 'en' ? `Logged Medication: ${targetRem.medName}` : `Medikament protokolliert: ${targetRem.medName}`,
        content: lang === 'en' 
          ? `Administered daily scheduled dose of ${targetRem.medName} (${targetRem.dose}) to Clara Johnes. Swallowed successfully.`
          : `Tägliche geplante Dosis von ${targetRem.medName} (${targetRem.dose}) an Clara Johnes verabreicht. Erfolgreich eingenommen.`,
        createdAt: timeNowStr
      };
      setCareLogs(prev => [newEntry, ...prev]);
    }
  };

  // Handler: Caregiver manual log activity
  const handleAddCareLogEntry = (
    type: 'medication' | 'mood' | 'symptom' | 'appointment' | 'routine', 
    title: string, 
    content: string, 
    urgent: boolean
  ) => {
    const newEntry: CareLogEntry = {
      id: `log_custom_${Date.now()}`,
      familyId: 'johnes_family',
      caregiverId: 'joanna_user',
      caregiverName: 'Joanna (Primary)',
      entryType: type,
      title: title,
      content: content,
      createdAt: 'Today, ' + new Date().toLocaleTimeString(lang === 'en' ? 'en-US' : 'de-DE', { hour: '2-digit', minute: '2-digit' }),
      urgent: urgent
    };
    setCareLogs(prev => [newEntry, ...prev]);
  };

  // Handler: Nurse acknowledges caregiver care log
  const handleAcknowledgeEntry = (
    id: string, 
    assessmentIndicator?: 'looks_okay' | 'monitor_closely' | 'please_contact',
    nurseNote?: string
  ) => {
    setCareLogs(prev => prev.map(log => {
      if (log.id === id) {
        return {
          ...log,
          acknowledgedByNurseId: 'sarah_nurse',
          acknowledgedAt: 'Today, ' + new Date().toLocaleTimeString(lang === 'en' ? 'en-US' : 'de-DE', { hour: '2-digit', minute: '2-digit' }),
          nurseName: 'Sarah Meyer, RN',
          nursePhoto: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200',
          assessmentIndicator: assessmentIndicator || 'looks_okay',
          nurseNote: nurseNote
        };
      }
      return log;
    }));

    // Write the acknowledgement as an AuditLogEntry with action='NURSE_ACKNOWLEDGED'
    const savedAuditLogs = localStorage.getItem('carecircle_audit_logs');
    let currentLogs = [];
    if (savedAuditLogs) {
      try {
        currentLogs = JSON.parse(savedAuditLogs);
      } catch (e) {}
    }
    const targetEntry = careLogs.find(l => l.id === id);
    const newAuditLog = {
      id: `audit_${Date.now()}`,
      familyId: targetEntry?.familyId || 'johnes_family',
      action: 'NURSE_ACKNOWLEDGED',
      description: `Nurse Sarah reviewed log entry "${targetEntry?.title || 'Care Log'}" and set signal to [${assessmentIndicator || 'looks_okay'}]. Note: ${nurseNote || 'None'}.`,
      timestamp: new Date().toLocaleString(),
      nurseName: 'Sarah Meyer, RN',
      assessmentIndicator: assessmentIndicator || 'looks_okay'
    };
    currentLogs.unshift(newAuditLog);
    localStorage.setItem('carecircle_audit_logs', JSON.stringify(currentLogs));
  };

  // Handler: Save or edit private nurse note and record audit log entry
  const handleSaveNurseNote = (entry: CareLogEntry, auditLog: any) => {
    setCareLogs(prev => {
      const existingIdx = prev.findIndex(e => e.id === entry.id);
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = entry;
        return updated;
      }
      return [entry, ...prev];
    });

    const savedAuditLogs = localStorage.getItem('carecircle_audit_logs');
    let currentLogs = [];
    if (savedAuditLogs) {
      try {
        currentLogs = JSON.parse(savedAuditLogs);
      } catch (e) {}
    }
    currentLogs.unshift(auditLog);
    localStorage.setItem('carecircle_audit_logs', JSON.stringify(currentLogs));
  };

  // Handler: Send direct chat message with full attachment, media, and triage compatibility
  const handleSendMessage = (
    text: string, 
    typeOrAttachmentType?: any, 
    mediaUrlOrAttachmentName?: string,
    voiceDuration?: number,
    extraData?: any
  ) => {
    let msgType: 'text' | 'photo' | 'voice' | 'file' = 'text';
    if (typeOrAttachmentType === 'photo' || typeOrAttachmentType === 'voice' || typeOrAttachmentType === 'file') {
      msgType = typeOrAttachmentType;
    }

    const mediaUrl = typeof mediaUrlOrAttachmentName === 'string' && (mediaUrlOrAttachmentName.startsWith('data:') || mediaUrlOrAttachmentName.startsWith('http') || mediaUrlOrAttachmentName.startsWith('blob:'))
      ? mediaUrlOrAttachmentName
      : extraData?.mediaUrl;

    const currentFamilyId = localStorage.getItem('carecircle_family_id') || careProfile?.familyId || 'johnes_family';

    const newMsg: Message = {
      id: `msg_${Date.now()}`,
      familyId: currentFamilyId,
      senderId: currentViewMode === 'caregiver' ? 'joanna_user' : 'sarah_nurse',
      senderName: currentViewMode === 'caregiver' ? (currentUser?.name ? currentUser.name.trim() : 'Caregiver') : 'Nurse Sarah',
      senderRole: currentViewMode === 'caregiver' ? 'caregiver' : 'nurse',
      content: text || (msgType === 'photo' ? 'Photo attachment' : msgType === 'voice' ? 'Voice message' : 'File attachment'),
      type: msgType,
      mediaUrl: mediaUrl,
      attachmentType: msgType === 'text' ? undefined : msgType,
      attachmentUrl: mediaUrl,
      attachmentName: extraData?.fileName || (typeof mediaUrlOrAttachmentName === 'string' && !mediaUrl ? mediaUrlOrAttachmentName : undefined),
      fileName: extraData?.fileName || (typeof mediaUrlOrAttachmentName === 'string' && !mediaUrl ? mediaUrlOrAttachmentName : undefined),
      fileSize: extraData?.fileSize,
      duration: voiceDuration || extraData?.duration,
      voiceDuration: voiceDuration || extraData?.duration,
      waveform: extraData?.waveform,
      triageVerdict: extraData?.triageVerdict,
      triageExplanation: extraData?.triageExplanation,
      createdAt: new Date().toLocaleTimeString(lang === 'en' ? 'en-US' : 'de-DE', { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, newMsg]);

    // Send to backend endpoint for persistence and cross-tab/role sync
    fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newMsg)
    }).catch(() => {});

    // Integrate direct logging into Care logs for urgent symptoms or clinical assets!
    if (currentViewMode === 'caregiver') {
      const lower = text.toLowerCase();
      const isUrgent = lower.includes('pain') || lower.includes('fall') || lower.includes('fever') || lower.includes('headache') || lower.includes('confusion') || lower.includes('sturz') || lower.includes('schmerz');
      
      if (isUrgent || msgType !== 'text') {
        const titleText = msgType !== 'text'
          ? (lang === 'en' ? `Symptom Attachment: ${msgType}` : `Symptom-Anhang: ${msgType}`)
          : (lang === 'en' ? `Symptom: ${text.substring(0, 30)}...` : `Symptom: ${text.substring(0, 30)}...`);

        const newEntry: CareLogEntry = {
          id: `log_symptom_${Date.now()}`,
          familyId: 'johnes_family',
          caregiverId: 'joanna_user',
          caregiverName: 'Joanna (Primary)',
          entryType: 'symptom',
          title: titleText,
          content: text || `Attached ${msgType}`,
          createdAt: 'Today, ' + new Date().toLocaleTimeString(lang === 'en' ? 'en-US' : 'de-DE', { hour: '2-digit', minute: '2-digit' }),
          urgent: isUrgent
        };
        setCareLogs(prev => [newEntry, ...prev]);
      }
    }
  };

  // Handler: Invite sibling
  const handleInviteMember = (name: string, email: string, relationship: string) => {
    const newMember: FamilyMember = {
      id: `fam_${Date.now()}`,
      name: name,
      email: email,
      relationship: `${relationship} (${t.invited})`,
      role: 'secondary',
      status: 'invited'
    };
    setFamilyMembers(prev => [...prev, newMember]);
  };

  // Handler: Update an existing patient profile
  const handleUpdateProfile = (updated: CareProfile) => {
    let changeMsg = `Edited medical details for ${updated.patientName}`;
    const old = profiles.find(p => p.patientId === updated.patientId);
    if (old) {
      if (old.patientName !== updated.patientName) {
        changeMsg = `Patient name changed from ${old.patientName} to ${updated.patientName}.`;
      } else if ((old.medicalFiles?.length || 0) !== (updated.medicalFiles?.length || 0)) {
        const addedFile = updated.medicalFiles?.[0];
        changeMsg = `Uploaded document: "${addedFile?.name || 'New file'}" (${addedFile?.type || 'General Document'})`;
      } else if (old.chronicConditions.length !== updated.chronicConditions.length) {
        changeMsg = `Medical history & conditions updated for ${updated.patientName}`;
      } else if (old.allergies.length !== updated.allergies.length) {
        changeMsg = `Allergy entries modified for ${updated.patientName}`;
      }
    }
    setProfiles(prev => prev.map(p => p.patientId === updated.patientId ? updated : p));
    notifyNurse(changeMsg);
  };

  // Handler: Add a brand new patient profile
  const handleAddPatientProfile = (newProfile: CareProfile) => {
    setProfiles(prev => [...prev, newProfile]);
    setActivePatientId(newProfile.patientId);
    
    // Add custom seed reminder for the new patient to prevent blank screens
    const newRem: MedicationReminder = {
      id: `rem_${Date.now()}`,
      familyId: 'johnes_family',
      medName: 'Multivitamin',
      dose: '1 tab',
      timeOfDay: 'Morning',
      status: 'due'
    };
    setReminders(prev => [newRem, ...prev]);

    // Send immediate alert notification to nurse console
    const newNotif = {
      id: `notif_${Date.now()}`,
      patientId: newProfile.patientId,
      patientName: newProfile.patientName,
      message: `Created new patient profile: ${newProfile.patientName}`,
      timestamp: 'Today, ' + new Date().toLocaleTimeString(lang === 'en' ? 'en-US' : 'de-DE', { hour: '2-digit', minute: '2-digit' }),
      read: false
    };
    setNurseNotifications(prev => [newNotif, ...prev]);
  };

  // Handler: Add new medication reminder
  const handleAddReminder = (reminder: Omit<MedicationReminder, 'id' | 'familyId' | 'status'>) => {
    const newReminder: MedicationReminder = {
      ...reminder,
      id: `rem_${Date.now()}`,
      familyId: 'johnes_family',
      status: 'due'
    };
    setReminders(prev => [newReminder, ...prev]);

    // Sync medicine list on care profile
    const updatedMeds = [...careProfile.medications, { name: reminder.medName, dose: reminder.dose, frequency: reminder.timeOfDay }];
    const updatedProfile = { ...careProfile, medications: updatedMeds };
    setProfiles(prev => prev.map(p => p.patientId === careProfile.patientId ? updatedProfile : p));

    notifyNurse(`Added medication reminder: ${reminder.medName} (${reminder.dose})`);
  };

  // Text computed for active seen badge
  const unacknowledgedLogs = careLogs.filter(e => !e.acknowledgedByNurseId);
  const lastSeenText = unacknowledgedLogs.length > 0 
    ? (lang === 'en' 
        ? `Last seen by Nurse Sarah 10m ago • ${unacknowledgedLogs.length} updates pending`
        : `Zuletzt online Schwester Sarah vor 10m • ${unacknowledgedLogs.length} offen`)
    : (lang === 'en'
        ? `Last seen by Nurse Sarah 10m ago • All logs acknowledged`
        : `Zuletzt online Schwester Sarah vor 10m • Alle geprüft`);

  // Unauthenticated Flow
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-background text-on-surface flex flex-col items-center justify-center">
        <Login onLogin={handleLogin} lang={lang} />
      </div>
    );
  }

  // Authenticated Flow: Standalone Nurse Workload Dashboard
  if (currentViewMode === 'workload_dashboard') {
    return (
      <NurseWorkloadDashboard
        careLogs={careLogs}
        messages={messages}
        lang={lang}
        onLogout={handleLogout}
      />
    );
  }

  // Authenticated Flow: Standalone Nurse Dashboard Web Page (Bypasses the Mobile Wrapper)
  if (currentViewMode === 'nurse_portal') {
    return (
      <div className="min-h-screen w-full bg-surface-container-lowest text-on-surface select-none antialiased flex flex-col">
        <NursePortal 
          entries={careLogs} 
          onAcknowledgeEntry={handleAcknowledgeEntry}
          onSaveNurseNote={handleSaveNurseNote}
          messages={messages}
          onSendMessage={handleSendMessage}
          onLogout={handleLogout}
          notifications={nurseNotifications}
          onClearNotification={(id) => setNurseNotifications(prev => prev.filter(n => n.id !== id))}
          lang={lang}
        />
      </div>
    );
  }

  const dueMedsCount = reminders.filter(r => r.active !== false && (r.status === 'due' || r.status === 'overdue')).length;

  // Authenticated Flow: Sleek Caregiver Mobile Application Layout
  return (
    <div className="min-h-screen bg-background text-on-surface font-sans flex flex-col items-center select-none antialiased">
      
      {/* Sleek Mobile Device Wrapper */}
      <div className="w-full max-w-lg min-h-screen flex flex-col bg-surface shadow-2xl relative border-x border-outline-variant/10">
        
        {/* Top AppBar */}
        {currentViewMode === 'caregiver' && !isTriaging && !isExporting && (
          <header className="fixed top-0 w-full max-w-lg z-40 flex items-center justify-between px-5 h-14 bg-surface/95 backdrop-blur-md border-b border-outline-variant/10">
            {/* Left: Hamburger menu icon (3 lines) */}
            <button 
              onClick={() => setIsDrawerOpen(true)}
              className="text-[#2F4F4F] hover:text-primary-container p-2 rounded-full hover:bg-surface-container-high transition-colors cursor-pointer active:scale-95 flex items-center justify-center"
              title="Open Navigation Menu"
            >
              <Menu size={22} />
            </button>

            {/* Center: CareCircle lockup logo (small) */}
            <div 
              className="flex items-center gap-1.5 cursor-pointer" 
              onClick={() => { setActiveTab('home'); setIsTriaging(false); }}
            >
              <CareCircleLogo className="w-5 h-5 text-[#2F4F4F]" />
              <span className="font-sans text-lg font-black text-[#2F4F4F] tracking-tight">
                {t.appName}
              </span>
            </div>

            {/* Right: Notification bell button with unread count badge */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#A8C5BC]/20 transition-colors cursor-pointer active:scale-95 text-[#2F4F4F] relative"
                title="Notifications"
              >
                <Bell className="w-5 h-5 text-[#2F4F4F]" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-[#A5342A] text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-2xs">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification dropdown */}
              {showNotifications && (
                <div className="absolute right-0 top-12 w-80 max-w-[90vw] bg-white rounded-2xl shadow-xl border border-[#A8C5BC]/30 z-50 max-h-96 overflow-y-auto animate-fade-in text-left">
                  <div className="p-3 border-b border-[#A8C5BC]/20 flex items-center justify-between bg-[#F8FAF9] rounded-t-2xl">
                    <h3 className="font-sans text-xs font-bold text-[#2F4F4F]">Notifications</h3>
                    <button 
                      onClick={markAllRead} 
                      className="text-[11px] font-semibold text-[#2F4F4F] underline hover:text-[#23423E] cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  {caregiverNotifications.length === 0 ? (
                    <p className="p-4 text-xs text-[#52796F] text-center">No notifications</p>
                  ) : (
                    caregiverNotifications.map(n => (
                      <div 
                        key={n.id} 
                        onClick={() => markNotificationRead(n.id)}
                        className={`p-3 border-b border-[#A8C5BC]/15 hover:bg-[#F2F7F5] cursor-pointer transition-colors ${!n.read ? 'bg-[#E0B16E]/15' : ''}`}
                      >
                        <div className="flex items-center justify-between">
                          <p className="font-sans font-bold text-xs text-[#2F4F4F]">{n.title}</p>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-[#A5342A]" />}
                        </div>
                        <p className="font-sans text-xs text-[#3F6E68] mt-0.5">{n.message}</p>
                        <p className="font-sans text-[10px] text-[#7FAAA2] mt-1">{n.createdAt}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </header>
        )}

        {/* Hamburger Slide-out Drawer */}
        <HamburgerDrawer 
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          onNavigate={(tab) => {
            setActiveTab(tab);
            setIsTriaging(false);
          }}
          onTriggerExport={() => setIsExporting(true)}
          onLogout={handleLogout}
          userEmail={currentUser.email || userEmail || 'joanna@carecircle.com'}
          userName={currentUser.name || 'Joanna Johnes'}
          userAvatarUrl={currentUser.photoUrl}
          onUpdateCaregiverPhoto={handleUpdateCaregiverPhoto}
          onOpenPatientProfile={() => setShowProfile(true)}
          lang={lang}
        />

        {/* Content Area with Top Header offset */}
        <main className={`flex-grow px-6 pt-6 pb-28 ${currentViewMode === 'caregiver' && !isTriaging && !isExporting ? 'mt-14' : ''}`}>
          
          {/* Simulated EHR Export Sheet Overlay */}
          {isExporting ? (
            <ExportReport 
              onClose={() => setIsExporting(false)} 
              careProfile={careProfile} 
              entries={careLogs}
              lang={lang}
            />
          ) : isTriaging ? (
            /* Symptom Triage Assessment View Mode - Unified Chat and Triage Media Room */
            <SymptomTriage 
              onBackToHome={() => setIsTriaging(false)}
              messages={messages}
              onSendMessage={handleSendMessage}
              lang={lang}
              theme={theme}
              onTriggerExport={() => setIsExporting(true)}
            />
          ) : (
            /* Caregiver Tab Navigation routing */
            <>
              {activeTab === 'home' && (
                <HomeDashboard 
                  onStartTriage={() => setIsTriaging(true)}
                  onNavigateToTab={(tab) => setActiveTab(tab)}
                  reminders={reminders}
                  onUpdateReminders={setReminders}
                  onTakeMedication={handleTakeMedication}
                  lastSeenText={lastSeenText}
                  lang={lang}
                  careLogs={careLogs}
                  onAddCareLogEntry={(entry) => setCareLogs(prev => [entry, ...prev])}
                  userName={currentUser?.name ? currentUser.name.split(' ')[0] : 'Caregiver'}
                />
              )}

              {activeTab === 'checklist' && (
                <DailyCareChecklist 
                  familyId="johnes_family"
                  caregiverId="joanna_user"
                  caregiverName="Joanna (Primary)"
                  templates={checklistTemplates}
                  onUpdateTemplates={setChecklistTemplates}
                  completions={checklistCompletions}
                  onUpdateCompletions={setChecklistCompletions}
                  onAddCareLogEntry={(entry) => setCareLogs(prev => [entry, ...prev])}
                  onRemoveCareLogEntry={(logId) => setCareLogs(prev => prev.filter(l => l.id !== logId))}
                  onNavigateToCareLog={() => setActiveTab('log')}
                  reminders={reminders}
                  onUpdateReminders={setReminders}
                  lang={lang}
                />
              )}

              {activeTab === 'log' && (
                <CareLog 
                  entries={careLogs} 
                  onAddEntry={handleAddCareLogEntry}
                  onTriggerExport={() => setIsExporting(true)}
                  onResetLogs={() => setCareLogs([])}
                  lang={lang}
                />
              )}

              {activeTab === 'medication' && (
                <MedicationTracker 
                  reminders={reminders}
                  careLogs={careLogs}
                  familyId="johnes_family"
                  caregiverId="joanna_user"
                  caregiverName="Joanna (Primary)"
                  onUpdateReminders={setReminders}
                  onTakeMedication={handleTakeMedication}
                  templates={checklistTemplates}
                  completions={checklistCompletions}
                  onUpdateCompletions={setChecklistCompletions}
                  lang={lang}
                />
              )}

              {activeTab === 'family' && (
                <FamilySharing 
                  members={familyMembers}
                  onInviteMember={handleInviteMember}
                  careProfile={careProfile}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsTab 
                  lang={lang}
                  setLang={setLang}
                  theme={theme}
                  setTheme={setTheme}
                  onLogout={handleLogout}
                />
              )}

              {activeTab === 'nurse_profile' && (
                <NurseProfile 
                  onBackToHome={() => setActiveTab('home')}
                  messages={messages}
                  onSendMessage={handleSendMessage}
                  initialMessageText={initialNurseMessage}
                  onClearInitialMessage={() => setInitialNurseMessage('')}
                />
              )}

              {activeTab === 'journey' && (
                <CareJourneyView 
                  onBackToHome={() => setActiveTab('home')}
                  careLogs={careLogs}
                  familyMembers={familyMembers}
                  messages={messages}
                />
              )}

              {(activeTab === 'profile' || activeTab === 'help') && (
                <UserProfile 
                  onBackToHome={() => setActiveTab('home')}
                  messages={messages}
                  onSendMessage={handleSendMessage}
                  careLogs={careLogs}
                  triageSessions={[]}
                  familyMembers={familyMembers}
                  onTriggerExport={() => setIsExporting(true)}
                  lang={lang}
                  onToggleLang={() => setLang(l => l === 'en' ? 'de' : 'en')}
                />
              )}
            </>
          )}
        </main>

        {/* Patient Profile Overlay Drawer */}
        {showProfile && (
          <PatientProfile 
            onClose={() => setShowProfile(false)}
            profiles={profiles}
            activePatientId={activePatientId}
            onSetActivePatientId={setActivePatientId}
            onAddPatientProfile={handleAddPatientProfile}
            onUpdateProfile={handleUpdateProfile}
            onAddReminder={handleAddReminder}
            lang={lang}
          />
        )}

        {/* Fixed Bottom Navigation Ribbon: Order = Clara | Home | Checklist | Care Log | Medication */}
        {currentViewMode === 'caregiver' && !isTriaging && !isExporting && (
          <nav className="fixed bottom-0 w-full max-w-lg z-40 flex justify-around items-center px-3 py-2.5 bg-surface/95 backdrop-blur-md rounded-t-3xl shadow-lg border-t border-outline-variant/15 min-h-[56px] pb-safe">
            {/* 1. Clara Avatar Button (Far Left) */}
            <button 
              onClick={() => setShowProfile(true)}
              className="flex flex-col items-center justify-center transition-all duration-200 cursor-pointer text-outline hover:text-primary active:scale-95 min-h-[48px] px-1"
              title={lang === 'en' ? 'Patient Profile & Files' : 'Patientenakte & Dateien'}
            >
              <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-[#2F4F4F]/35 hover:border-[#2F4F4F] transition-all shadow-inner bg-surface-container-high">
                <img 
                  className="w-full h-full object-cover animate-pulse-subtle" 
                  src={careProfile.patientAvatarUrl || "https://lh3.googleusercontent.com/aida-public/AB6AXuBPN52kn35YyMyWcsoOHmZS6zXYRPmfxTo06ZDbcBitsODhQgdhxjV86sleckPw8zPb-P1nH58WTSjciz7qFkFM_O5caC46xEe4gDGAuCIrRl_BwfOhNYVAUN_wqZuAcR_avoFu72onv7txJFo_bGOwi5H-X63HgJp14RSvLEYg4FDw2nn_JBT_yYnOcoVQN76-anDcNvnIzc27FzYFevuDAQB_4IjZl1u4GtSFvIG-ny4ELyrTgSUOdzh3us3bsyJ2jlUgueLKqA"}
                  alt={careProfile.patientName} 
                />
              </div>
              <span className="font-sans text-[10px] font-bold text-[#2F4F4F] max-w-[56px] truncate mt-0.5">
                {careProfile.patientName.split(' ')[0]}
              </span>
            </button>

            {/* 2. Home Tab */}
            <button 
              onClick={() => {
                setActiveTab('home');
                setIsTriaging(false);
              }}
              className={`flex flex-col items-center justify-center transition-all duration-200 cursor-pointer min-h-[48px] ${
                activeTab === 'home' 
                  ? 'bg-[#2F4F4F] text-white font-bold px-3.5 py-1.5 rounded-2xl' 
                  : 'text-[#52796F] hover:text-[#2F4F4F] p-2'
              }`}
            >
              <Home size={18} className={activeTab === 'home' ? 'text-white' : ''} />
              <span className="font-sans text-[10px] mt-0.5">{t.home || 'Home'}</span>
            </button>

            {/* 3. Checklist Tab */}
            <button 
              onClick={() => {
                setActiveTab('checklist');
                setIsTriaging(false);
              }}
              className={`flex flex-col items-center justify-center transition-all duration-200 cursor-pointer min-h-[48px] ${
                activeTab === 'checklist' 
                  ? 'bg-[#2F4F4F] text-white font-bold px-3.5 py-1.5 rounded-2xl' 
                  : 'text-[#52796F] hover:text-[#2F4F4F] p-2'
              }`}
            >
              <ListTodo size={18} className={activeTab === 'checklist' ? 'text-white' : ''} />
              <span className="font-sans text-[10px] mt-0.5">{lang === 'de' ? 'Checkliste' : 'Checklist'}</span>
            </button>

            {/* 4. Care Log Tab */}
            <button 
              onClick={() => {
                setActiveTab('log');
                setIsTriaging(false);
              }}
              className={`flex flex-col items-center justify-center transition-all duration-200 cursor-pointer min-h-[48px] ${
                activeTab === 'log' 
                  ? 'bg-[#2F4F4F] text-white font-bold px-3.5 py-1.5 rounded-2xl' 
                  : 'text-[#52796F] hover:text-[#2F4F4F] p-2'
              }`}
            >
              <History size={18} className={activeTab === 'log' ? 'text-white' : ''} />
              <span className="font-sans text-[10px] mt-0.5">{t.careLog}</span>
            </button>

            {/* 5. Medication Tab */}
            <button 
              onClick={() => {
                setActiveTab('medication');
                setIsTriaging(false);
              }}
              className={`flex flex-col items-center justify-center transition-all duration-200 cursor-pointer relative min-h-[48px] ${
                activeTab === 'medication' 
                  ? 'bg-[#2F4F4F] text-white font-bold px-3.5 py-1.5 rounded-2xl' 
                  : 'text-[#52796F] hover:text-[#2F4F4F] p-2'
              }`}
            >
              <div className="relative flex items-center justify-center">
                <Pill size={18} className={activeTab === 'medication' ? 'text-white' : ''} />
                {dueMedsCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 bg-[#A5342A] text-white font-extrabold text-[9px] w-4 h-4 rounded-full flex items-center justify-center border border-white shadow-xs">
                    {dueMedsCount}
                  </span>
                )}
              </div>
              <span className="font-sans text-[10px] mt-0.5">Medication</span>
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
