import React, { useState } from 'react';
import { CalendarClock, CheckCircle2, Info, MessageSquare, PlusCircle, Star } from 'lucide-react';
import { DemoMember, MentorInquiry, RatingRecord, SkillCategory } from '../types';

interface MentorDeskViewProps {
  activeMember: DemoMember;
  inquiries: MentorInquiry[];
  ratings: RatingRecord[];
}

export const MentorDeskView: React.FC<MentorDeskViewProps> = ({
  activeMember,
  inquiries,
  ratings,
}) => {
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCategory, setDraftCategory] = useState<SkillCategory>('Programming');
  const [draftCredits, setDraftCredits] = useState('2');
  const [draftFormat, setDraftFormat] = useState<'Online' | 'Campus Studio' | 'Hybrid'>('Hybrid');
  const [previewMessage, setPreviewMessage] = useState<string | null>(null);

  const handleDraftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftTitle.trim();
    if (!cleaned) return;
    setPreviewMessage(
      `Preview staged for "${cleaned}" (${draftCategory} · ${draftCredits} CR · ${draftFormat}). Live publishing will be connected in later steps.`
    );
    setDraftTitle('');
  };

  return (
    <div className="py-8 space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-blue-700">
            Teaching Workspace · {activeMember.fullName} ({activeMember.department})
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Mentor Desk
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Manage the skills you offer to peers, review weekly campus availability, and inspect
            incoming mentorship inquiries and ratings.
          </p>
        </div>
      </div>

      {/* Stage 2 Notice */}
      <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
        <p className="text-sm text-slate-700">
          <span className="font-semibold text-slate-900">Mentor Desk Workspace:</span>{' '}
          Showing {activeMember.name}&apos;s isolated offerings, availability, inquiries, and ratings.
          Session completion and live publishing workflows will be added in later steps.
        </p>
      </div>

      {/* Two-Column Mentor Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Active Listings + Draft Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* Active Offered Skills */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Your Offered Skills
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Active sample listings for {activeMember.name}
                </p>
              </div>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {activeMember.skillsOffered.length} Listings
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {activeMember.skillsOffered.map((skill) => (
                <div
                  key={skill.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-blue-700">{skill.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{skill.level}</span>
                      <span aria-hidden="true">·</span>
                      <span>{skill.format}</span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 truncate">
                      {skill.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <p className="text-sm font-mono font-bold text-violet-700 tabular-nums">
                        +{skill.creditRate} CR
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {skill.durationMins} min
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Draft New Skill Form (Preview) */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
              <PlusCircle className="w-5 h-5 text-blue-600 shrink-0" />
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Draft a Skill Offering
                </h2>
                <p className="text-xs text-slate-500">
                  UI preview — test how a new mentor listing will look
                </p>
              </div>
            </div>

            <form onSubmit={handleDraftSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="draft-skill-title"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Skill Title
                </label>
                <input
                  id="draft-skill-title"
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="e.g., PostgreSQL Indexing & Schema Design"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="draft-category"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Category
                  </label>
                  <select
                    id="draft-category"
                    value={draftCategory}
                    onChange={(e) => setDraftCategory(e.target.value as SkillCategory)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Programming">Programming</option>
                    <option value="Design">Design</option>
                    <option value="Music">Music</option>
                    <option value="Languages">Languages</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="draft-credits"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Credits / Hour
                  </label>
                  <select
                    id="draft-credits"
                    value={draftCredits}
                    onChange={(e) => setDraftCredits(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="1">1 CR</option>
                    <option value="2">2 CR</option>
                    <option value="3">3 CR</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="draft-format"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Session Format
                  </label>
                  <select
                    id="draft-format"
                    value={draftFormat}
                    onChange={(e) =>
                      setDraftFormat(e.target.value as 'Online' | 'Campus Studio' | 'Hybrid')
                    }
                    className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Hybrid">Hybrid</option>
                    <option value="Campus Studio">Campus Studio</option>
                    <option value="Online">Online</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 pt-2">
                <span className="text-xs text-slate-500">
                  Publishing activates in later steps
                </span>
                <button
                  type="submit"
                  className="px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  Preview Listing Draft
                </button>
              </div>
            </form>

            {previewMessage && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <p>{previewMessage}</p>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Availability, Inquiries & Ratings */}
        <div className="lg:col-span-5 space-y-6">
          {/* Weekly Availability */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <CalendarClock className="w-5 h-5 text-violet-600 shrink-0" />
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Weekly Availability
              </h2>
            </div>
            <ul className="space-y-2.5">
              {activeMember.availabilitySlots.map((slot) => (
                <li
                  key={slot}
                  className="flex items-center justify-between text-sm py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <span className="font-mono text-xs text-slate-800 tabular-nums">{slot}</span>
                  <span className="text-xs text-slate-500">Open Slot</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Incoming Peer Inquiries */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-blue-600 shrink-0" />
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Peer Inquiries
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {inquiries.length} New
              </span>
            </div>

            {inquiries.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                No sample inquiries for {activeMember.name} right now.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {inquiries.map((inq) => (
                  <div key={inq.id} className="py-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900">
                        {inq.fromName}
                      </span>
                      <span className="text-slate-400">{inq.receivedLabel}</span>
                    </div>
                    <p className="text-xs font-medium text-blue-700">
                      {inq.skillRequested} · {inq.proposedSlot}
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed">{inq.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Member Peer Ratings */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-violet-600 shrink-0" />
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Peer Feedback
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {ratings.length} Reviews
              </span>
            </div>

            {ratings.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                No peer ratings recorded for {activeMember.name} yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {ratings.map((rating) => (
                  <div key={rating.id} className="py-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900">{rating.skillTitle}</span>
                      <span className="font-mono text-violet-700 font-semibold tabular-nums">
                        {rating.score}.0 / 5
                      </span>
                    </div>
                    <p className="text-sm text-slate-600">{rating.comment}</p>
                    <p className="text-xs text-slate-400">{rating.dateLabel}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
