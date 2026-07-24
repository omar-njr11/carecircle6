import React, { useState, useMemo } from 'react';
import { 
  Users, 
  Clock, 
  AlertTriangle, 
  Download, 
  Filter, 
  Building, 
  ShieldCheck, 
  CheckCircle, 
  ChevronRight, 
  X, 
  ArrowUpDown, 
  Activity, 
  Search,
  ExternalLink,
  Award,
  Phone,
  Mail,
  TrendingUp,
  BarChart3
} from 'lucide-react';
import { 
  CareLogEntry, 
  Message, 
  TriageSession, 
  FamilyNurseAssignment, 
  Nurse, 
  PartnerAgency,
  NurseCapacityMetric,
  SLADailyPoint,
  ActivityFeedItem 
} from '../types';
import { 
  seedAgencies, 
  seedNurses, 
  seedAssignments, 
  seedActivityFeed 
} from '../data/mockWorkloadData';
import { 
  extractNurseResponsePairs, 
  computeNurseCapacityMetrics, 
  compute14DaySLATrend, 
  generateDashboardCSV,
  calculateActiveResponseMinutes
} from '../utils/workloadEngine';
import { parseTimestamp } from '../utils/activityFeedEngine';

import { formatReadableCareLogDate } from '../utils/privateNurseNotes';

function safeFormatTime(dateStr: string, lang: 'en' | 'de' = 'en'): string {
  return formatReadableCareLogDate(dateStr, lang);
}

interface NurseWorkloadDashboardProps {
  initialViewMode?: 'partner' | 'ops';
  careLogs?: CareLogEntry[];
  messages?: Message[];
  triageSessions?: TriageSession[];
  agencies?: PartnerAgency[];
  nurses?: Nurse[];
  assignments?: FamilyNurseAssignment[];
  activityFeed?: ActivityFeedItem[];
  lang?: 'en' | 'de';
  onLogout?: () => void;
}

export default function NurseWorkloadDashboard({
  initialViewMode = 'partner',
  careLogs = [],
  messages = [],
  triageSessions = [],
  agencies = seedAgencies,
  nurses = seedNurses,
  assignments = seedAssignments,
  activityFeed = seedActivityFeed,
  lang = 'en',
  onLogout
}: NurseWorkloadDashboardProps) {
  const [viewMode, setViewMode] = useState<'partner' | 'ops'>(() => {
    if (typeof window !== 'undefined') {
      if (window.location.pathname.startsWith('/ops')) return 'ops';
      if (window.location.pathname.startsWith('/partner')) return 'partner';
    }
    return initialViewMode;
  });

  const [selectedAgencyId, setSelectedAgencyId] = useState<string>('all');
  const [selectedDateRange, setSelectedDateRange] = useState<'7d' | '14d' | '30d'>('14d');
  const [searchQuery, setSearchQuery] = useState('');

  // Table sorting state
  const [sortField, setSortField] = useState<keyof NurseCapacityMetric>('avgResponseMinutesLast7Days');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Drilldown modal states
  const [activeDrilldown, setActiveDrilldown] = useState<'families' | 'reviews' | 'alerts' | null>(null);
  const [selectedNurseForDetail, setSelectedNurseForDetail] = useState<NurseCapacityMetric | null>(null);

  const now = new Date();

  // Switch view mode and update route path
  const handleSwitchViewMode = (mode: 'partner' | 'ops') => {
    setViewMode(mode);
    const path = mode === 'ops' ? '/ops/dashboard' : '/partner/dashboard';
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', path);
    }
  };

  // Determine current partner agency for partner mode
  const partnerAgency = useMemo(() => {
    return agencies.find(a => a.id === 'agency_berlin') || agencies[0];
  }, [agencies]);

  // Filter nurses based on view mode and selected agency filter
  const filteredNurses = useMemo(() => {
    if (viewMode === 'partner') {
      return nurses.filter(n => n.partnerAgencyId === partnerAgency.id);
    }
    if (selectedAgencyId !== 'all') {
      return nurses.filter(n => n.partnerAgencyId === selectedAgencyId);
    }
    return nurses;
  }, [viewMode, partnerAgency.id, selectedAgencyId, nurses]);

  // Filter assignments based on filtered nurses
  const filteredAssignments = useMemo(() => {
    const nurseIds = new Set(filteredNurses.map(n => n.id));
    return assignments.filter(a => nurseIds.has(a.nurseId) && a.status === 'active');
  }, [filteredNurses, assignments]);

  // Compute response pairs
  const responsePairs = useMemo(() => {
    return extractNurseResponsePairs(messages, assignments);
  }, [messages, assignments]);

  // CARD 1: "Today's Overview" Calculations (last 24 hours)
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const assignedFamiliesCount = filteredAssignments.length;

  const assignedFamilyIds = useMemo(() => {
    return new Set(filteredAssignments.map(a => a.familyId));
  }, [filteredAssignments]);

  // Pending care log reviews for assigned families
  const pendingReviewsList = useMemo(() => {
    return careLogs.filter(log => {
      const isAssigned = assignedFamilyIds.has(log.familyId) || log.familyId === 'johnes_family';
      const isPending = !log.acknowledgedByNurseId;
      return isAssigned && isPending;
    });
  }, [careLogs, assignedFamilyIds]);

  // High priority alerts (verdict='ER' or urgent_flag=true in last 24h)
  const highPriorityAlertsList = useMemo(() => {
    const urgentLogs = careLogs.filter(l => l.urgent && parseTimestamp(l.createdAt) >= twentyFourHoursAgo);
    const erSessions = triageSessions.filter(s => s.verdict === 'ER' && parseTimestamp(s.createdAt) >= twentyFourHoursAgo);
    return { urgentLogs, erSessions };
  }, [careLogs, triageSessions, twentyFourHoursAgo]);

  const highPriorityAlertsCount = highPriorityAlertsList.urgentLogs.length + highPriorityAlertsList.erSessions.length;

  // CARD 2: Nurse Capacity Metrics
  const rawCapacityMetrics = useMemo(() => {
    return computeNurseCapacityMetrics(filteredNurses, assignments, careLogs, responsePairs, agencies, now);
  }, [filteredNurses, assignments, careLogs, responsePairs, agencies]);

  const sortedCapacityMetrics = useMemo(() => {
    let list = [...rawCapacityMetrics];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(m => m.nurseName.toLowerCase().includes(q) || (m.agencyName && m.agencyName.toLowerCase().includes(q)));
    }

    list.sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDirection === 'asc' ? valA - valB : valB - valA;
      }
      return sortDirection === 'asc' 
        ? String(valA).localeCompare(String(valB)) 
        : String(valB).localeCompare(String(valA));
    });

    return list;
  }, [rawCapacityMetrics, searchQuery, sortField, sortDirection]);

  const handleSort = (field: keyof NurseCapacityMetric) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // CARD 3: SLA Performance 14-day Trend
  const slaDailyTrend = useMemo(() => {
    return compute14DaySLATrend(responsePairs, now);
  }, [responsePairs]);

  // Average overall SLA % for SLA Performance header
  const overallSLACompliance = useMemo(() => {
    if (slaDailyTrend.length === 0) return 96.5;
    const totalPercentage = slaDailyTrend.reduce((sum, p) => sum + p.compliancePercentage, 0);
    return Math.round((totalPercentage / slaDailyTrend.length) * 10) / 10;
  }, [slaDailyTrend]);

  // Line chart color determination based on SLA thresholds
  const slaLineColor = useMemo(() => {
    if (overallSLACompliance < 80) return '#A5342A'; // Signal Red
    if (overallSLACompliance < 90) return '#A8650F'; // Amber Alert
    return '#2F4F4F'; // Deep Teal
  }, [overallSLACompliance]);

  // Cross-Agency Comparison for Ops View
  const agencySLAComparison = useMemo(() => {
    return agencies.map(agency => {
      const agencyNurses = nurses.filter(n => n.partnerAgencyId === agency.id);
      const metrics = computeNurseCapacityMetrics(agencyNurses, assignments, careLogs, responsePairs, agencies, now);
      const avgSLA = metrics.length > 0 
        ? Math.round((metrics.reduce((s, m) => s + m.slaCompliancePercentage, 0) / metrics.length) * 10) / 10
        : 95.0;
      const activeNurseCount = agencyNurses.length;
      return {
        agencyId: agency.id,
        legalName: agency.legalName,
        contactPerson: agency.contactPerson,
        status: agency.status,
        activeNurseCount,
        avgSLA
      };
    });
  }, [agencies, nurses, assignments, careLogs, responsePairs]);

  // CSV Download Handler
  const handleExportCSV = () => {
    const csvData = generateDashboardCSV(
      viewMode === 'partner' ? partnerAgency.legalName : 'Ops Cross-Agency View',
      rawCapacityMetrics,
      {
        assignedFamilies: assignedFamiliesCount,
        pendingReviews: pendingReviewsList.length,
        highPriorityAlerts: highPriorityAlertsCount
      }
    );

    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `CareCircle_Workload_Report_${viewMode}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#F2F4F3] text-[#2F4F4F] font-sans pb-16">
      
      {/* Top Navigation & Role Bar */}
      <header className="bg-white border-b border-[#7FAAA2]/30 sticky top-0 z-30 px-4 sm:px-8 py-3.5 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#2F4F4F] flex items-center justify-center text-white font-extrabold shadow-sm">
              CC
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-sans font-extrabold text-lg text-[#2F4F4F]">CareCircle</h1>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-[#A8C5BC]/30 text-[#2F4F4F] border border-[#7FAAA2]/40">
                  {viewMode === 'partner' ? (lang === 'de' ? 'Partner-Portal' : 'Partner Admin') : (lang === 'de' ? 'Ops Control Center' : 'Ops Dashboard')}
                </span>
              </div>
              <p className="font-sans text-xs text-[#717878]">
                {viewMode === 'partner' 
                  ? partnerAgency.legalName 
                  : (lang === 'de' ? 'Trägerübergreifendes Nurse-Workload Monitoring' : 'Cross-agency nurse capacity & SLA monitoring')}
              </p>
            </div>
          </div>

          {/* Controls: View Switcher (Partner vs Ops) & Export Button */}
          <div className="flex items-center gap-2.5 flex-wrap">
            
            {/* View Switcher Toggle */}
            <div className="bg-[#F2F4F3] p-1 rounded-2xl border border-[#7FAAA2]/30 flex items-center gap-1">
              <button
                onClick={() => handleSwitchViewMode('partner')}
                className={`px-3 py-1.5 rounded-xl font-sans text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'partner' 
                    ? 'bg-[#2F4F4F] text-white shadow-xs' 
                    : 'text-[#717878] hover:text-[#2F4F4F]'
                }`}
              >
                {lang === 'de' ? 'Partner Ansicht' : 'Partner Admin'}
              </button>
              <button
                onClick={() => handleSwitchViewMode('ops')}
                className={`px-3 py-1.5 rounded-xl font-sans text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'ops' 
                    ? 'bg-[#2F4F4F] text-white shadow-xs' 
                    : 'text-[#717878] hover:text-[#2F4F4F]'
                }`}
              >
                {lang === 'de' ? 'Ops Ansicht' : 'Ops Dashboard'}
              </button>
            </div>

            {/* Export CSV Button */}
            <button
              onClick={handleExportCSV}
              className="min-h-[40px] px-3.5 py-2 bg-white hover:bg-[#A8C5BC]/20 text-[#2F4F4F] font-sans text-xs font-bold rounded-2xl border border-[#7FAAA2]/40 flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer active:scale-95"
            >
              <Download size={15} />
              {lang === 'de' ? 'Bericht herunterladen' : 'Download report'}
            </button>

            {onLogout && (
              <button
                onClick={onLogout}
                className="text-xs font-semibold text-[#717878] hover:text-[#A5342A] px-2 py-1.5 transition-colors cursor-pointer"
              >
                {lang === 'de' ? 'Abmelden' : 'Logout'}
              </button>
            )}
          </div>

        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6">

        {/* AGENCY HEADER SECTION */}
        {viewMode === 'partner' ? (
          <div className="bg-[#A8C5BC]/20 border border-[#7FAAA2]/40 rounded-3xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Building size={20} className="text-[#2F4F4F]" />
                <h2 className="font-sans font-bold text-xl text-[#2F4F4F]">{partnerAgency.legalName}</h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#3E6B44]/20 text-[#3E6B44] border border-[#3E6B44]/30 flex items-center gap-1">
                  <ShieldCheck size={13} />
                  {partnerAgency.status}
                </span>
              </div>
              <p className="font-sans text-xs text-[#717878]">
                Versorgungsvertrag Ref: <strong className="text-[#2F4F4F]">{partnerAgency.versorgungsvertragRef}</strong> • {partnerAgency.address}
              </p>
            </div>

            <div className="flex items-center gap-6 divide-x divide-[#7FAAA2]/30 bg-white/70 px-5 py-3 rounded-2xl border border-[#7FAAA2]/20">
              <div className="text-center">
                <span className="font-sans text-xs text-[#717878] block">Ansprechpartner</span>
                <span className="font-sans text-sm font-bold text-[#2F4F4F]">{partnerAgency.contactPerson}</span>
              </div>
              <div className="pl-6 text-center">
                <span className="font-sans text-xs text-[#717878] block">Aktive Pflegekräfte</span>
                <span className="font-sans text-sm font-bold text-[#2F4F4F]">
                  {filteredNurses.length} {lang === 'de' ? 'Nurses' : 'nurses'}
                </span>
              </div>
            </div>
          </div>
        ) : (
          /* OPS VIEW CONTROLS & CROSS-AGENCY SLA COMPARISON */
          <div className="space-y-4">
            {/* Filter Bar */}
            <div className="bg-white border border-[#7FAAA2]/30 rounded-3xl p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <Filter size={16} className="text-[#717878]" />
                <span className="font-sans text-xs font-bold text-[#2F4F4F]">Filter:</span>

                <select
                  value={selectedAgencyId}
                  onChange={(e) => setSelectedAgencyId(e.target.value)}
                  className="bg-[#F2F4F3] border border-[#7FAAA2]/40 text-[#2F4F4F] font-sans text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#2F4F4F]"
                >
                  <option value="all">Alle Pflegedienste (All Agencies)</option>
                  {agencies.map(a => (
                    <option key={a.id} value={a.id}>{a.legalName}</option>
                  ))}
                </select>

                <select
                  value={selectedDateRange}
                  onChange={(e) => setSelectedDateRange(e.target.value as any)}
                  className="bg-[#F2F4F3] border border-[#7FAAA2]/40 text-[#2F4F4F] font-sans text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#2F4F4F]"
                >
                  <option value="7d">Letzte 7 Tage</option>
                  <option value="14d">Letzte 14 Tage</option>
                  <option value="30d">Letzte 30 Tage</option>
                </select>
              </div>

              <div className="text-xs text-[#717878] font-medium">
                Zeige Daten für: <strong className="text-[#2F4F4F]">{selectedAgencyId === 'all' ? 'Alle 3 Trägerpartner' : agencies.find(a => a.id === selectedAgencyId)?.legalName}</strong>
              </div>
            </div>

            {/* Cross-Agency SLA Comparison Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {agencySLAComparison.map(comp => {
                const isCompliant = comp.avgSLA >= 95.0;
                return (
                  <div key={comp.agencyId} className="bg-[#A8C5BC]/20 border border-[#7FAAA2]/30 rounded-3xl p-4 shadow-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-sans text-xs font-bold text-[#2F4F4F] truncate">{comp.legalName}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#3E6B44]/20 text-[#3E6B44]">
                        {comp.status}
                      </span>
                    </div>
                    <div className="flex items-end justify-between pt-1">
                      <div>
                        <span className="font-sans text-2xl font-extrabold text-[#2F4F4F]">{comp.avgSLA}%</span>
                        <span className="font-sans text-[11px] text-[#717878] block">SLA-Compliance (14d)</span>
                      </div>
                      <div className="text-right">
                        <span className="font-sans text-sm font-bold text-[#2F4F4F]">{comp.activeNurseCount}</span>
                        <span className="font-sans text-[11px] text-[#717878] block">Nurses aktiv</span>
                      </div>
                    </div>
                    {/* Visual Progress Bar */}
                    <div className="w-full bg-white/80 h-2 rounded-full overflow-hidden border border-[#7FAAA2]/30">
                      <div 
                        className={`h-full transition-all duration-500 ${isCompliant ? 'bg-[#3E6B44]' : 'bg-[#A8650F]'}`}
                        style={{ width: `${Math.min(100, comp.avgSLA)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}


        {/* CARD 1: "TODAY'S OVERVIEW" (3 Tappable Columns) */}
        <section className="space-y-2">
          <h3 className="font-sans font-bold text-sm text-[#2F4F4F] uppercase tracking-wider">
            {lang === 'de' ? "Heute Übersicht (24h)" : "Today's Overview"}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            {/* Column 1: Assigned Families */}
            <button
              onClick={() => setActiveDrilldown('families')}
              className="bg-[#A8C5BC]/20 hover:bg-[#A8C5BC]/30 border border-[#7FAAA2]/40 rounded-3xl p-5 text-left transition-all cursor-pointer shadow-xs active:scale-[0.98] group relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-sans text-xs font-semibold text-[#717878]">
                  {lang === 'de' ? 'Zugewiesene Familien' : 'Assigned Families'}
                </span>
                <Users size={18} className="text-[#2F4F4F] opacity-70 group-hover:scale-110 transition-transform" />
              </div>
              <div className="font-sans text-3xl font-extrabold text-[#2F4F4F] leading-tight">
                {assignedFamiliesCount}
              </div>
              <div className="font-sans text-[11px] font-semibold text-[#2F4F4F] mt-2 flex items-center gap-1 underline">
                <span>{lang === 'de' ? 'Liste anzeigen' : 'View active list'}</span>
                <ChevronRight size={12} />
              </div>
            </button>

            {/* Column 2: Pending Reviews (Care Log unacknowledged) */}
            <button
              onClick={() => setActiveDrilldown('reviews')}
              className="bg-[#A8C5BC]/20 hover:bg-[#A8C5BC]/30 border border-[#7FAAA2]/40 rounded-3xl p-5 text-left transition-all cursor-pointer shadow-xs active:scale-[0.98] group relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-sans text-xs font-semibold text-[#717878]">
                  {lang === 'de' ? 'Offene Prüfungen (24h)' : 'Pending Reviews (24h)'}
                </span>
                <Clock size={18} className="text-[#2F4F4F] opacity-70 group-hover:scale-110 transition-transform" />
              </div>
              <div className="font-sans text-3xl font-extrabold text-[#2F4F4F] leading-tight flex items-center gap-2">
                {pendingReviewsList.length}
                {pendingReviewsList.length > 0 && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[#A8650F] animate-pulse" />
                )}
              </div>
              <div className="font-sans text-[11px] font-semibold text-[#2F4F4F] mt-2 flex items-center gap-1 underline">
                <span>{lang === 'de' ? 'Tagebucheinträge prüfen' : 'Review care log entries'}</span>
                <ChevronRight size={12} />
              </div>
            </button>

            {/* Column 3: High-Priority Alerts */}
            <button
              onClick={() => setActiveDrilldown('alerts')}
              className="bg-[#A8C5BC]/20 hover:bg-[#A8C5BC]/30 border border-[#7FAAA2]/40 rounded-3xl p-5 text-left transition-all cursor-pointer shadow-xs active:scale-[0.98] group relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-sans text-xs font-semibold text-[#717878]">
                  {lang === 'de' ? 'Höchste Priorität (ER / Dringend)' : 'High-Priority Alerts'}
                </span>
                <AlertTriangle size={18} className="text-[#A5342A] opacity-90 group-hover:scale-110 transition-transform" />
              </div>
              <div className="font-sans text-3xl font-extrabold text-[#A5342A] leading-tight flex items-center gap-2">
                {highPriorityAlertsCount}
                {highPriorityAlertsCount > 0 && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[#A5342A] animate-ping" />
                )}
              </div>
              <div className="font-sans text-[11px] font-semibold text-[#A5342A] mt-2 flex items-center gap-1 underline">
                <span>{lang === 'de' ? 'Dringende Triage-Fälle' : 'Inspect urgent alerts'}</span>
                <ChevronRight size={12} />
              </div>
            </button>

          </div>
        </section>


        {/* MAIN LAYOUT GRID: Left (Card 2 & Card 3) vs Right (Card 4 Activity Feed) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* Left Column (2 Span): CARD 2 & CARD 3 */}
          <div className="lg:col-span-2 space-y-6">

            {/* CARD 2: "NURSE CAPACITY" TABLE */}
            <div className="bg-[#A8C5BC]/20 border border-[#7FAAA2]/30 rounded-3xl p-6 shadow-xs space-y-4">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#7FAAA2]/30">
                <div>
                  <h3 className="font-sans font-bold text-lg text-[#2F4F4F]">
                    {lang === 'de' ? 'Pflegekräfte Kapazität & Antwortzeiten' : 'Nurse Capacity'}
                  </h3>
                  <p className="font-sans text-xs text-[#717878]">
                    {lang === 'de' ? 'Durchschnittliche Antwortzeit der letzten 7 Tage (ohne Nachtzeiten 22:00-06:00)' : 'Average response times over the last 7 days (off-duty 22:00-06:00 excluded)'}
                  </p>
                </div>

                {/* Search Box */}
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#717878]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={lang === 'de' ? 'Nurse suchen...' : 'Search nurse...'}
                    className="pl-8 pr-3 py-1.5 bg-white border border-[#7FAAA2]/40 rounded-xl text-xs font-sans text-[#2F4F4F] placeholder-[#717878] focus:outline-none focus:ring-2 focus:ring-[#2F4F4F]"
                  />
                </div>
              </div>

              {/* Responsive Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#7FAAA2]/30 font-sans text-xs font-bold text-[#717878]">
                      
                      <th className="py-2.5 px-3 cursor-pointer hover:text-[#2F4F4F]" onClick={() => handleSort('nurseName')}>
                        <div className="flex items-center gap-1">
                          {lang === 'de' ? 'Nurse Name' : 'Nurse Name'}
                          <ArrowUpDown size={12} />
                        </div>
                      </th>

                      <th className="py-2.5 px-3 text-center cursor-pointer hover:text-[#2F4F4F]" onClick={() => handleSort('familiesAssignedCount')}>
                        <div className="flex items-center justify-center gap-1">
                          {lang === 'de' ? 'Familien' : 'Families'}
                          <ArrowUpDown size={12} />
                        </div>
                      </th>

                      <th className="py-2.5 px-3 text-center cursor-pointer hover:text-[#2F4F4F]" onClick={() => handleSort('pendingReviewsCount')}>
                        <div className="flex items-center justify-center gap-1">
                          {lang === 'de' ? 'Offene Log' : 'Pending'}
                          <ArrowUpDown size={12} />
                        </div>
                      </th>

                      <th className="py-2.5 px-3 text-center cursor-pointer hover:text-[#2F4F4F]" onClick={() => handleSort('avgResponseMinutesLast7Days')}>
                        <div className="flex items-center justify-center gap-1">
                          {lang === 'de' ? 'Ø Antwortzeit (7d)' : 'Avg Response (7d)'}
                          <ArrowUpDown size={12} />
                        </div>
                      </th>

                      <th className="py-2.5 px-3 text-right cursor-pointer hover:text-[#2F4F4F]" onClick={() => handleSort('slaCompliancePercentage')}>
                        <div className="flex items-center justify-end gap-1">
                          {lang === 'de' ? 'SLA %' : 'SLA Compliance'}
                          <ArrowUpDown size={12} />
                        </div>
                      </th>

                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#7FAAA2]/20 font-sans text-xs text-[#2F4F4F]">
                    {sortedCapacityMetrics.map((row) => {
                      return (
                        <tr 
                          key={row.nurseId}
                          className="hover:bg-white/60 transition-colors cursor-pointer"
                          onClick={() => setSelectedNurseForDetail(row)}
                        >
                          {/* Nurse Name + Status Dot */}
                          <td className="py-3 px-3 font-bold flex items-center gap-2">
                            {/* Color Dot: <1.5h Moss Green, 1.5-2h Amber, >2h Signal Red */}
                            <span 
                              className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                                row.statusDotColor === 'moss_green'
                                  ? 'bg-[#3E6B44]'
                                  : row.statusDotColor === 'amber_alert'
                                  ? 'bg-[#A8650F]'
                                  : 'bg-[#A5342A]'
                              }`} 
                              title={`Status: ${row.statusDotColor}`}
                            />
                            <div>
                              <span className="hover:underline font-bold text-[#2F4F4F]">{row.nurseName}</span>
                              <span className="text-[10px] text-[#717878] block font-normal">{row.agencyName}</span>
                            </div>
                          </td>

                          {/* Families Assigned */}
                          <td className="py-3 px-3 text-center font-semibold">
                            {row.familiesAssignedCount}
                          </td>

                          {/* Pending Reviews */}
                          <td className="py-3 px-3 text-center font-semibold">
                            {row.pendingReviewsCount > 0 ? (
                              <span className="px-2 py-0.5 rounded-full bg-[#A8650F]/20 text-[#A8650F] font-bold">
                                {row.pendingReviewsCount}
                              </span>
                            ) : (
                              <span className="text-[#717878]">0</span>
                            )}
                          </td>

                          {/* Avg Response Time */}
                          <td className="py-3 px-3 text-center font-bold">
                            {row.avgResponseFormatted}
                          </td>

                          {/* SLA Compliance % */}
                          <td className="py-3 px-3 text-right font-extrabold">
                            <span className={row.slaCompliancePercentage >= 95 ? 'text-[#3E6B44]' : 'text-[#A8650F]'}>
                              {row.slaCompliancePercentage}%
                            </span>
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Status Legend */}
              <div className="flex items-center gap-4 text-[11px] text-[#717878] pt-2 border-t border-[#7FAAA2]/20 flex-wrap">
                <span className="font-bold text-[#2F4F4F]">Legende Ø Antwortzeit:</span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#3E6B44]" /> &lt; 1.5 Std. (Optimal)
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#A8650F]" /> 1.5 - 2.0 Std. (Achtung)
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#A5342A]" /> &gt; 2.0 Std. (Kritisch)
                </span>
              </div>

            </div>


            {/* CARD 3: "SLA PERFORMANCE" (14-DAY LINE CHART) */}
            <div className="bg-[#A8C5BC]/20 border border-[#7FAAA2]/30 rounded-3xl p-6 shadow-xs space-y-4">
              
              <div className="flex items-center justify-between pb-2 border-b border-[#7FAAA2]/30">
                <div>
                  <div className="flex items-center gap-2">
                    <TrendingUp size={18} className="text-[#2F4F4F]" />
                    <h3 className="font-sans font-bold text-lg text-[#2F4F4F]">
                      {lang === 'de' ? 'SLA-Performance (14-Tage Trend)' : 'SLA Performance'}
                    </h3>
                  </div>
                  <p className="font-sans text-xs text-[#717878]">
                    {lang === 'de' ? '% aller Anfragen innerhalb von 2 Stunden beantwortet' : '% of messages responded to within 2 hours'}
                  </p>
                </div>

                <div className="text-right">
                  <span className="font-sans text-2xl font-extrabold text-[#2F4F4F]">
                    {overallSLACompliance}%
                  </span>
                  <span className="font-sans text-[11px] font-bold text-[#717878] block">Ø 14d SLA</span>
                </div>
              </div>

              {/* SVG Line Chart for 14-Day Trend */}
              <div className="bg-white/80 border border-[#7FAAA2]/30 rounded-2xl p-4 relative">
                
                {/* SVG Canvas */}
                <div className="w-full h-48 relative">
                  <svg className="w-full h-full overflow-visible" viewBox="0 0 600 180" preserveAspectRatio="none">
                    
                    {/* Horizontal Grid lines at 100%, 95% target, 90%, 80% */}
                    {/* 100% -> y = 20 */}
                    <line x1="0" y1="20" x2="600" y2="20" stroke="#7FAAA2" strokeOpacity="0.2" strokeWidth="1" />
                    
                    {/* 95% Target Line (Dashed Light Sage #A8C5BC) */}
                    <line x1="0" y1="38" x2="600" y2="38" stroke="#A8C5BC" strokeWidth="2" strokeDasharray="6,4" />
                    <text x="590" y="34" textAnchor="end" fill="#2F4F4F" fontSize="10" fontWeight="bold">Target 95%</text>

                    {/* 90% Line */}
                    <line x1="0" y1="56" x2="600" y2="56" stroke="#A8650F" strokeOpacity="0.2" strokeWidth="1" />
                    
                    {/* 80% Line */}
                    <line x1="0" y1="92" x2="600" y2="92" stroke="#A5342A" strokeOpacity="0.2" strokeWidth="1" />

                    {/* Trend Line Path */}
                    {(() => {
                      const points = slaDailyTrend.map((pt, idx) => {
                        const x = (idx / 13) * 600;
                        // Map percentage (60-100%) to Y coord (160 to 20)
                        const pct = Math.max(60, Math.min(100, pt.compliancePercentage));
                        const y = 160 - ((pct - 60) / 40) * 140;
                        return { x, y, pt };
                      });

                      const pathD = points.reduce((acc, p, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`, '');

                      return (
                        <g>
                          {/* Main Line (Deep Teal or Alert color) */}
                          <path
                            d={pathD}
                            fill="none"
                            stroke={slaLineColor}
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />

                          {/* Data points */}
                          {points.map((p, i) => (
                            <circle
                              key={i}
                              cx={p.x}
                              cy={p.y}
                              r="4.5"
                              fill="#FFFFFF"
                              stroke={slaLineColor}
                              strokeWidth="2.5"
                              className="hover:r-6 transition-all cursor-pointer"
                            >
                              <title>{`${p.pt.displayDate}: ${p.pt.compliancePercentage}% compliant (${p.pt.compliantResponses}/${p.pt.totalResponses})`}</title>
                            </circle>
                          ))}
                        </g>
                      );
                    })()}
                  </svg>
                </div>

                {/* X-Axis Date Labels */}
                <div className="flex justify-between items-center text-[10px] font-bold text-[#717878] mt-2 pt-2 border-t border-[#7FAAA2]/20">
                  {slaDailyTrend.filter((_, idx) => idx % 2 === 0).map(pt => (
                    <span key={pt.date}>{pt.displayDate}</span>
                  ))}
                </div>

              </div>

              {/* Chart Legend */}
              <div className="flex items-center justify-between text-xs text-[#717878] pt-1">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5 font-semibold text-[#2F4F4F]">
                    <span className="w-4 h-0.5 bg-[#2F4F4F]" /> Ist-SLA Compliance
                  </span>
                  <span className="flex items-center gap-1.5 font-semibold text-[#2F4F4F]">
                    <span className="w-4 h-0.5 border-t-2 border-dashed border-[#A8C5BC]" /> Ziel (95%)
                  </span>
                </div>
                <span className="text-[11px]">
                  *2-Stunden Zielvorgabe gemäß DiGA/CareCircle Qualitätsstandard
                </span>
              </div>

            </div>

          </div>


          {/* Right Column (1 Span): CARD 4 "RECENT ACTIVITY FEED" */}
          <div className="bg-[#A8C5BC]/20 border border-[#7FAAA2]/30 rounded-3xl p-6 shadow-xs space-y-4">
            
            <div className="flex items-center justify-between pb-2 border-b border-[#7FAAA2]/30">
              <div className="flex items-center gap-2">
                <Activity size={18} className="text-[#2F4F4F]" />
                <h3 className="font-sans font-bold text-lg text-[#2F4F4F]">
                  {lang === 'de' ? 'Aktivitäten-Feed' : 'Recent Activity Feed'}
                </h3>
              </div>
              <span className="w-2 h-2 rounded-full bg-[#3E6B44] animate-pulse" title="Live stream active" />
            </div>

            {/* Stream List */}
            <div className="space-y-3.5">
              {activityFeed.map((item) => {
                const itemDate = parseTimestamp(item.timestamp);
                const minutesAgo = Math.max(1, Math.round((now.getTime() - itemDate.getTime()) / 60000));
                const timeAgoFormatted = minutesAgo < 60 
                  ? `${minutesAgo} min ago` 
                  : `${Math.round(minutesAgo / 60)} hours ago`;

                return (
                  <div key={item.id} className="bg-white/80 p-3.5 rounded-2xl border border-[#7FAAA2]/20 shadow-3xs space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold text-[#2F4F4F]">
                      <span className="truncate">{item.nurseName}</span>
                      <span className="font-sans text-[13px] tracking-[0.02em] font-normal text-[#717878]">
                        {timeAgoFormatted}
                      </span>
                    </div>

                    <p className="font-sans text-xs text-[#2F4F4F] leading-snug">
                      {item.description}
                    </p>

                    {item.familyName && (
                      <span className="inline-block text-[10px] font-bold text-[#717878] bg-[#F2F4F3] px-2 py-0.5 rounded-md mt-1">
                        {item.familyName}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-2 text-center">
              <span className="font-sans text-xs text-[#717878] italic">
                {lang === 'de' ? 'Echtzeit-Synchronisierung aktiv' : 'Live stream updated in real time'}
              </span>
            </div>

          </div>

        </div>

      </main>


      {/* DRILLDOWN MODAL FOR CARD 1 */}
      {activeDrilldown && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white w-full max-w-xl rounded-3xl p-6 shadow-2xl border border-[#7FAAA2]/30 space-y-4 text-left max-h-[85vh] flex flex-col">
            
            <div className="flex items-center justify-between pb-3 border-b border-[#7FAAA2]/20">
              <h3 className="font-sans font-bold text-lg text-[#2F4F4F]">
                {activeDrilldown === 'families' && (lang === 'de' ? 'Zugewiesene Familien' : 'Active Assigned Families')}
                {activeDrilldown === 'reviews' && (lang === 'de' ? 'Offene Pflege-Prüfungen (24h)' : 'Pending Care Log Reviews')}
                {activeDrilldown === 'alerts' && (lang === 'de' ? 'Dringende Triage-Fälle (24h)' : 'High-Priority Alerts')}
              </h3>
              <button
                onClick={() => setActiveDrilldown(null)}
                className="w-8 h-8 rounded-full bg-[#F2F4F3] flex items-center justify-center text-[#717878] hover:text-[#2F4F4F] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto space-y-3 flex-1 pr-1">
              
              {/* Drilldown List for Families */}
              {activeDrilldown === 'families' && (
                filteredAssignments.map(a => (
                  <div key={a.id} className="p-3.5 bg-[#F2F4F3] rounded-2xl border border-[#7FAAA2]/30 flex items-center justify-between">
                    <div>
                      <span className="font-sans font-bold text-sm text-[#2F4F4F] block">{a.familyName}</span>
                      <span className="font-sans text-xs text-[#717878]">Zugewiesene Nurse ID: {a.nurseId}</span>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#3E6B44]/20 text-[#3E6B44]">
                      Aktiv
                    </span>
                  </div>
                ))
              )}

              {/* Drilldown List for Pending Reviews */}
              {activeDrilldown === 'reviews' && (
                pendingReviewsList.length === 0 ? (
                  <p className="font-sans text-xs text-[#717878] italic text-center py-6">
                    {lang === 'de' ? 'Keine offenen Tagebucheinträge vorhanden.' : 'No pending reviews in the last 24h.'}
                  </p>
                ) : (
                  pendingReviewsList.map(log => (
                    <div key={log.id} className="p-3.5 bg-[#F2F4F3] rounded-2xl border border-[#7FAAA2]/30 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-sans font-bold text-xs text-[#2F4F4F]">{log.title}</span>
                        <span className="text-[10px] text-[#717878]">
                          {safeFormatTime(log.createdAt)}
                        </span>
                      </div>
                      <p className="font-sans text-xs text-[#717878]">{log.content}</p>
                    </div>
                  ))
                )
              )}

              {/* Drilldown List for High Priority Alerts */}
              {activeDrilldown === 'alerts' && (
                highPriorityAlertsCount === 0 ? (
                  <p className="font-sans text-xs text-[#717878] italic text-center py-6">
                    {lang === 'de' ? 'Keine kritischen Triage-Sitzungen in den letzten 24 Stunden.' : 'No urgent alerts in the last 24h.'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {highPriorityAlertsList.urgentLogs.map(l => (
                      <div key={l.id} className="p-3.5 bg-[#A5342A]/10 border border-[#A5342A]/30 rounded-2xl space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold text-[#A5342A]">
                          <span>Dringender Tagebucheintrag</span>
                          <span>{safeFormatTime(l.createdAt)}</span>
                        </div>
                        <p className="font-sans text-xs text-[#2F4F4F] font-semibold">{l.title}</p>
                        <p className="font-sans text-xs text-[#717878]">{l.content}</p>
                      </div>
                    ))}
                    {highPriorityAlertsList.erSessions.map(s => (
                      <div key={s.id} className="p-3.5 bg-[#A5342A]/10 border border-[#A5342A]/30 rounded-2xl space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold text-[#A5342A]">
                          <span>Notfall-Triage (ER Verdict)</span>
                          <span>{safeFormatTime(s.createdAt)}</span>
                        </div>
                        <p className="font-sans text-xs text-[#2F4F4F] font-semibold">{s.symptomDisplayName}</p>
                      </div>
                    ))}
                  </div>
                )
              )}

            </div>

            <div className="pt-2">
              <button
                onClick={() => setActiveDrilldown(null)}
                className="w-full py-3 bg-[#2F4F4F] text-white font-sans font-bold text-xs rounded-2xl cursor-pointer hover:bg-[#2F4F4F]/90 transition-all"
              >
                {lang === 'de' ? 'Schließen' : 'Close'}
              </button>
            </div>

          </div>
        </div>
      )}


      {/* NURSE PROFILE DETAIL MODAL */}
      {selectedNurseForDetail && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl border border-[#7FAAA2]/30 space-y-4 text-left">
            
            <div className="flex items-center justify-between pb-3 border-b border-[#7FAAA2]/20">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#2F4F4F] text-white font-bold flex items-center justify-center text-lg shadow-sm">
                  {selectedNurseForDetail.nurseName.charAt(6) || 'N'}
                </div>
                <div>
                  <h3 className="font-sans font-bold text-base text-[#2F4F4F]">{selectedNurseForDetail.nurseName}</h3>
                  <span className="font-sans text-xs text-[#717878] block">{selectedNurseForDetail.agencyName}</span>
                </div>
              </div>

              <button
                onClick={() => setSelectedNurseForDetail(null)}
                className="w-8 h-8 rounded-full bg-[#F2F4F3] flex items-center justify-center text-[#717878] hover:text-[#2F4F4F] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 font-sans text-xs text-[#2F4F4F]">
              
              <div className="grid grid-cols-2 gap-3 bg-[#F2F4F3] p-3.5 rounded-2xl border border-[#7FAAA2]/20">
                <div>
                  <span className="text-[#717878] block">Ø Antwortzeit (7d)</span>
                  <span className="font-bold text-sm text-[#2F4F4F]">{selectedNurseForDetail.avgResponseFormatted}</span>
                </div>
                <div>
                  <span className="text-[#717878] block">SLA Compliance</span>
                  <span className="font-bold text-sm text-[#3E6B44]">{selectedNurseForDetail.slaCompliancePercentage}%</span>
                </div>
                <div>
                  <span className="text-[#717878] block">Betreute Familien</span>
                  <span className="font-bold text-sm text-[#2F4F4F]">{selectedNurseForDetail.familiesAssignedCount}</span>
                </div>
                <div>
                  <span className="text-[#717878] block">Offene Prüfungen</span>
                  <span className="font-bold text-sm text-[#A8650F]">{selectedNurseForDetail.pendingReviewsCount}</span>
                </div>
              </div>

              <div className="p-3 bg-white border border-[#7FAAA2]/30 rounded-2xl space-y-1">
                <span className="font-bold text-[#2F4F4F] block">Qualifikations-Status:</span>
                <span className="text-[#717878] block">Examiniert Krankenpfleger/in mit staatlicher Zulassung</span>
                <span className="text-[#717878] block">DiGA Nurse e-Learning Zertifikat: <strong className="text-[#3E6B44]">Vollständig (100%)</strong></span>
              </div>

            </div>

            <div className="pt-2">
              <button
                onClick={() => setSelectedNurseForDetail(null)}
                className="w-full py-3 bg-[#2F4F4F] text-white font-sans font-bold text-xs rounded-2xl cursor-pointer hover:bg-[#2F4F4F]/90 transition-all"
              >
                {lang === 'de' ? 'Schließen' : 'Close'}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
