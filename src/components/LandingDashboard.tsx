import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Coins,
  Database,
  GraduationCap,
  IdCard,
  RefreshCw,
  RotateCcw,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { BookingRecord, DemoMember, MemberId, NavPage, WalletRecord } from '../types';
import { DatabaseStatusState } from '../context/SkillSwapContext';
import { HERO_IMAGE_PATH, STUDENT_PROFILE } from '../data/mockData';
import { BrandMark } from './BrandMark';

interface LandingDashboardProps {
  activeMember: DemoMember;
  activeWallet: WalletRecord;
  activeBookings: BookingRecord[];
  members: DemoMember[];
  dataSource: 'supabase' | 'localStorage';
  dbStatus: DatabaseStatusState;
  onRefreshDbConnection: () => Promise<void>;
  onSelectMember: (id: MemberId) => void;
  onRequestReset: () => void;
  onNavigate: (page: NavPage) => void;
}

export const LandingDashboard: React.FC<LandingDashboardProps> = ({
  activeMember,
  activeWallet,
  activeBookings,
  members,
  dataSource,
  dbStatus,
  onRefreshDbConnection,
  onSelectMember,
  onRequestReset,
  onNavigate,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const isLiveSupabase =
    dataSource === 'supabase' &&
    Boolean(dbStatus.report?.connected) &&
    Boolean(dbStatus.report?.allTablesPresent);
  const verifiedTablesCount =
    dbStatus.report?.tables.filter((t) => t.exists).length ?? 0;
  const totalTablesCount = dbStatus.report?.tables.length || 6;

  const upcomingSessions = activeBookings.filter((s) => s.status === 'Upcoming');
  const nextSession = upcomingSessions[0];

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Landing Section */}
      <section className="pt-5 sm:pt-8 lg:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
          {/* Left Column: Brand Identity, Tagline, Student Enrolment Number */}
          <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 lg:p-10 shadow-sm">
            <div className="space-y-5 sm:space-y-6">
              <div className="flex items-center gap-3">
                <BrandMark className="w-10 h-10 shrink-0" />
                <div>
                  <span className="font-display text-xl font-bold tracking-tight text-slate-900">
                    SkillSwap
                  </span>
                  <p className="text-xs text-slate-500">
                    Peer Skill Exchange Platform
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 sm:space-y-3">
                <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] text-balance">
                  Teach One.{' '}
                  <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                    Learn One.
                  </span>
                </h1>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                  Exchange practical campus skills directly with fellow students. Share an hour in
                  code, design, music, or languages to earn time credits and book peer-led sessions.
                </p>
              </div>

              {/* Student Profile Identification Section — Always Fixed & Visible Above the Fold */}
              <section
                aria-label="Student Profile"
                data-testid="student-profile-section"
                className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                      AS
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-blue-700">
                        Student Profile
                      </p>
                      <h2
                        data-testid="student-profile-name"
                        className="font-display text-lg font-bold text-slate-900 truncate"
                      >
                        {STUDENT_PROFILE.name}
                      </h2>
                    </div>
                  </div>
                  <p
                    data-testid="student-profile-program"
                    className="text-xs sm:text-sm font-medium text-slate-700 whitespace-nowrap"
                  >
                    {STUDENT_PROFILE.department} | {STUDENT_PROFILE.year} | {STUDENT_PROFILE.technology}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <IdCard className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>Student Enrolment Number</span>
                  </div>
                  <p
                    data-testid="student-enrolment-number"
                    className="font-mono text-xl sm:text-2xl font-bold tracking-wide text-slate-900 tabular-nums"
                  >
                    {STUDENT_PROFILE.enrolmentNumber}
                  </p>
                </div>
              </section>
            </div>

            {/* Primary CTA & Secondary Link */}
            <div className="pt-6 mt-6 border-t border-slate-100 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-xl shadow-sm transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <span>Explore Marketplace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('mentor-desk')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <span>Open Mentor Desk</span>
              </button>
            </div>
          </div>

          {/* Right Column: Full-bleed Collaborative Studio Visual */}
          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[260px] sm:min-h-[320px] lg:min-h-full shadow-sm">
            {!heroImgFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="University peers collaborating over code and design notebooks on SkillSwap"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-[260px] sm:min-h-[320px] flex flex-col items-center justify-center p-8 bg-gradient-to-br from-blue-50 via-white to-violet-50 text-center">
                <BrandMark className="w-12 h-12 mb-3" />
                <p className="font-display text-lg font-semibold text-slate-900">
                  Campus Peer Exchange Studio
                </p>
                <p className="text-sm text-slate-600 mt-1">
                  Teach One. Learn One.
                </p>
              </div>
            )}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-900/75 via-slate-900/30 to-transparent"
            />
            <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3 text-white">
              <div>
                <p className="text-xs font-medium text-blue-100">
                  Campus Skill Commons
                </p>
                <p className="font-display text-base sm:text-lg font-semibold">
                  1-to-1 Peer Sessions Across 4 Disciplines
                </p>
              </div>
              <span className="text-xs font-mono text-white/90 tabular-nums">
                1 Credit = 1 Hour Exchange
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Demo Member Quick Selector Strip */}
      <section aria-label="Demo Member Switcher" className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Active Member Workspace
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a demo member to view their isolated credits, sessions, and ledger. Changes persist in browser storage.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
              {members.map((member) => {
                const isSelected = member.id === activeMember.id;
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => onSelectMember(member.id)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isSelected
                        ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    {member.name}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onRequestReset}
              data-testid="dashboard-reset-demo"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Reset Demo Data</span>
            </button>
          </div>
        </div>
      </section>

      {/* Live Supabase Database Connection Status */}
      <section
        aria-label="Database Connection Status"
        data-testid="database-connection-status"
        className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                dbStatus.loading
                  ? 'bg-slate-50 border-slate-200 text-slate-500'
                  : isLiveSupabase
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-amber-50 border-amber-200 text-amber-700'
              }`}
            >
              {dbStatus.loading ? (
                <Database className="w-4 h-4" />
              ) : isLiveSupabase ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Supabase PostgreSQL Status:
                </h2>
                <span
                  data-testid="db-connection-label"
                  className={`text-xs font-semibold ${
                    dbStatus.loading
                      ? 'text-slate-600'
                      : isLiveSupabase
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  {dbStatus.loading
                    ? 'Verifying connection...'
                    : isLiveSupabase
                    ? 'Connected (Live PostgreSQL)'
                    : 'Not Connected (localStorage Fallback)'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {dbStatus.loading
                  ? 'Running live read check across all 6 Supabase tables...'
                  : isLiveSupabase
                  ? `${verifiedTablesCount}/${totalTablesCount} tables verified · ${members.length} demo members loaded from members table (${members.map((m) => m.name).join(', ')})`
                  : dbStatus.error ||
                    dbStatus.report?.reason ||
                    'Unable to read Supabase tables.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void onRefreshDbConnection()}
            disabled={dbStatus.loading}
            data-testid="refresh-db-status"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${dbStatus.loading ? 'animate-spin' : ''}`} />
            <span>Verify Connection</span>
          </button>
        </div>

        {dbStatus.report && dbStatus.report.tables.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2 border-t border-slate-100">
            {dbStatus.report.tables.map((tbl) => (
              <div
                key={tbl.table}
                title={tbl.error ?? `${tbl.columns.length} columns verified`}
                className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center justify-between gap-1.5 ${
                  tbl.exists
                    ? 'bg-emerald-50/60 border-emerald-200 text-slate-800'
                    : 'bg-red-50/70 border-red-200 text-red-800'
                }`}
              >
                <span className="font-mono truncate">{tbl.table}</span>
                <span className="font-mono font-semibold tabular-nums shrink-0">
                  {tbl.exists ? tbl.rowCountSample : 'Err'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4-Column Dashboard KPI Strip */}
      <section aria-label="Member Dashboard Metrics" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              {activeMember.fullName}&apos;s Dashboard
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Demo Member · {activeMember.department} · {activeMember.year}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('wallet')}
            className="text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            View Credit Ledger
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1: Available Credits */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-600">Available Credits</span>
              <Coins className="w-5 h-5 text-blue-600 shrink-0" />
            </div>
            <div className="mt-4">
              <p
                data-testid="dashboard-available-credits"
                className="font-display text-3xl font-bold text-slate-900 tabular-nums"
              >
                {activeWallet.balance} CR
              </p>
              <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                {activeWallet.startingBalance} CR starting · {activeWallet.pendingEscrow} in escrow
              </p>
            </div>
          </div>

          {/* Card 2: Upcoming Sessions */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-600">Upcoming Sessions</span>
              <Calendar className="w-5 h-5 text-violet-600 shrink-0" />
            </div>
            <div className="mt-4">
              <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {upcomingSessions.length}
              </p>
              <p className="text-xs text-slate-500 mt-1.5 truncate">
                {nextSession
                  ? `Next: ${nextSession.dateLabel} · ${nextSession.timeLabel.split('–')[0].trim()}`
                  : 'No sessions scheduled'}
              </p>
            </div>
          </div>

          {/* Card 3: Skills Offered */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-600">Skills Offered</span>
              <Sparkles className="w-5 h-5 text-blue-600 shrink-0" />
            </div>
            <div className="mt-4">
              <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {activeMember.skillsOffered.length}
              </p>
              <p className="text-xs text-slate-500 mt-1.5 truncate">
                {activeMember.skillsOffered.map((s) => s.category).join(' · ')}
              </p>
            </div>
          </div>

          {/* Card 4: Skills Learned */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-600">Skills Learned</span>
              <GraduationCap className="w-5 h-5 text-violet-600 shrink-0" />
            </div>
            <div className="mt-4">
              <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {activeMember.skillsLearned.length}
              </p>
              <p className="text-xs text-slate-500 mt-1.5 truncate">
                Completed & active peer tracks
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Dashboard Two-Column Workspace Overview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Upcoming Sessions Preview */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Upcoming Sessions
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Scheduled exchanges for {activeMember.name}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sessions')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              Manage All Sessions
            </button>
          </div>

          {upcomingSessions.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700">No upcoming sessions yet</p>
              <p className="text-xs text-slate-500">
                Browse the Marketplace to preview available peer-led sessions.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 mt-2">
              {upcomingSessions.map((session) => {
                const isTeaching = session.mentorId === activeMember.id;
                const roleLabel = isTeaching ? 'Teaching' : 'Learning';
                const peerName = isTeaching ? session.learnerName : session.mentorName;
                return (
                  <div
                    key={session.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span
                          className={`font-semibold ${
                            isTeaching ? 'text-violet-700' : 'text-blue-700'
                          }`}
                        >
                          {roleLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{session.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{session.location}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {session.skillTitle}
                      </p>
                      <p className="text-xs text-slate-500">With {peerName}</p>
                    </div>
                    <div className="sm:text-right shrink-0">
                      <p className="text-xs font-semibold text-slate-900 tabular-nums">
                        {session.dateLabel}
                      </p>
                      <p className="text-xs font-mono text-slate-500 tabular-nums mt-0.5">
                        {session.timeLabel}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Skills Offered & Skills Learned Breakdown */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Skills Offered
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('mentor-desk')}
                className="text-xs font-semibold text-violet-600 hover:text-violet-700 whitespace-nowrap shrink-0"
              >
                Mentor Desk
              </button>
            </div>
            <ul className="divide-y divide-slate-100 mt-1">
              {activeMember.skillsOffered.map((skill) => (
                <li key={skill.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{skill.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {skill.category} · {skill.format} · {skill.durationMins} min
                    </p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-blue-700 tabular-nums shrink-0">
                    +{skill.creditRate} CR
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Skills Learned
              </h3>
              <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
            <ul className="space-y-2.5 mt-3">
              {activeMember.skillsLearned.map((item) => (
                <li
                  key={item}
                  className="text-sm text-slate-700 flex items-center justify-between gap-2"
                >
                  <span className="truncate">{item}</span>
                  <span className="text-xs text-slate-400 shrink-0">Completed</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
