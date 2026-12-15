import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, MapPin, RotateCcw, Star } from 'lucide-react';
import { BookingRecord, DemoMember } from '../types';

interface SessionsViewProps {
  activeMember: DemoMember;
  bookings: BookingRecord[];
  onCancelSession: (bookingId: string) => Promise<void>;
  onCompleteSession: (bookingId: string) => Promise<void>;
  onRateSession: (input: { bookingId: string; score: number; comment: string }) => Promise<void>;
}

type SessionTab = 'All' | 'Upcoming' | 'Completed' | 'Cancelled';

export const SessionsView: React.FC<SessionsViewProps> = ({
  activeMember,
  bookings,
  onCancelSession,
  onCompleteSession,
  onRateSession,
}) => {
  const [activeTab, setActiveTab] = useState<SessionTab>('All');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Rating form state per booking
  const [ratingBookingId, setRatingBookingId] = useState<string | null>(null);
  const [ratingScore, setRatingScore] = useState<number>(5);
  const [ratingComment, setRatingComment] = useState<string>('');

  const memberSessions = useMemo(() => {
    return bookings.filter((b) => activeTab === 'All' || b.status === activeTab);
  }, [bookings, activeTab]);

  const handleCancel = async (bookingId: string) => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    setBusyId(bookingId);
    try {
      await onCancelSession(bookingId);
      setFeedbackMsg('Session cancelled. Full credit refund issued and time slot reopened.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to cancel session.');
    } finally {
      setBusyId(null);
    }
  };

  const handleComplete = async (bookingId: string) => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    setBusyId(bookingId);
    try {
      await onCompleteSession(bookingId);
      setFeedbackMsg('Session marked completed. Mentor credit earnings added to wallet.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete session.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitRating = async (e: React.FormEvent, bookingId: string) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedbackMsg(null);
    setBusyId(bookingId);
    try {
      await onRateSession({
        bookingId,
        score: ratingScore,
        comment: ratingComment,
      });
      setRatingBookingId(null);
      setRatingComment('');
      setRatingScore(5);
      setFeedbackMsg('Thank you! Your session rating has been saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit rating.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="py-8 space-y-8 pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-violet-700">
            Schedule & Peer Exchanges · {activeMember.fullName}
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            My Sessions
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Manage your booked learning sessions (cancel for full credit refund or rate after
            completion) and mark taught sessions completed to earn credits.
          </p>
        </div>

        {/* Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter sessions by status"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 self-start sm:self-auto"
        >
          {(['All', 'Upcoming', 'Completed', 'Cancelled'] as SessionTab[]).map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {feedbackMsg && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3 text-sm text-emerald-900">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Session List */}
      {memberSessions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-2 shadow-sm">
          <p className="font-display text-lg font-semibold text-slate-900">
            No {activeTab === 'All' ? '' : activeTab.toLowerCase()} sessions for {activeMember.name}
          </p>
          <p className="text-sm text-slate-500">
            Visit the Marketplace to book an available peer skill slot.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {memberSessions.map((session) => {
            const isTeaching = session.mentorId === activeMember.id;
            const roleLabel = isTeaching ? 'Teaching' : 'Learning';
            const peerName = isTeaching ? session.learnerName : session.mentorName;
            const isBusy = busyId === session.id;
            const isRatingOpen = ratingBookingId === session.id;

            return (
              <article
                key={session.id}
                data-testid={`session-card-${session.id}`}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm transition-colors hover:border-blue-200 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2 min-w-0">
                    {/* Unboxed Metadata Line */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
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
                      <span className="font-medium text-slate-700">
                        Status: {session.status}
                      </span>
                    </div>

                    <h2 className="font-display text-xl font-semibold text-slate-900">
                      {session.skillTitle}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 pt-1">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-blue-600" />
                        {session.dateLabel}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-violet-600" />
                        {session.timeLabel}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {session.location}
                      </span>
                    </div>

                    {session.notes && (
                      <p className="text-xs text-slate-500 pt-1">{session.notes}</p>
                    )}
                  </div>

                  {/* Right Info & Actions */}
                  <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0">
                    <div className="lg:text-right">
                      <p className="text-xs text-slate-500">
                        Peer: <span className="font-medium text-slate-900">{peerName}</span>
                      </p>
                      <p
                        className={`text-sm font-mono font-bold mt-0.5 tabular-nums ${
                          isTeaching ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {isTeaching ? `+${session.creditCost}` : `-${session.creditCost}`} CR
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {session.status === 'Upcoming' && !isTeaching && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleCancel(session.id)}
                          data-testid={`cancel-session-${session.id}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{isBusy ? 'Cancelling...' : 'Cancel & Refund'}</span>
                        </button>
                      )}

                      {session.status === 'Upcoming' && isTeaching && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleComplete(session.id)}
                          data-testid={`complete-session-${session.id}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isBusy ? 'Completing...' : 'Mark Completed'}</span>
                        </button>
                      )}

                      {session.status === 'Completed' && !isTeaching && !session.rated && (
                        <button
                          type="button"
                          onClick={() => {
                            setRatingBookingId(isRatingOpen ? null : session.id);
                            setRatingScore(5);
                            setRatingComment('');
                          }}
                          data-testid={`rate-session-btn-${session.id}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
                        >
                          <Star className="w-3.5 h-3.5" />
                          <span>Rate Session</span>
                        </button>
                      )}

                      {session.status === 'Completed' && !isTeaching && session.rated && (
                        <span className="text-xs font-medium text-emerald-700">
                          Rating Submitted
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Inline Rating Form */}
                {isRatingOpen && (
                  <form
                    onSubmit={(e) => void handleSubmitRating(e, session.id)}
                    className="pt-4 border-t border-slate-100 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-slate-800">
                        Rate your session with {session.mentorName}
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRatingScore(star)}
                            aria-label={`Rate ${star} stars`}
                            className="p-1 rounded hover:bg-slate-100"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= ratingScore
                                  ? 'text-amber-500 fill-amber-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        value={ratingComment}
                        onChange={(e) => setRatingComment(e.target.value)}
                        placeholder="Share feedback on how the session went..."
                        className="flex-1 px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <button
                        type="submit"
                        disabled={isBusy}
                        className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors whitespace-nowrap shrink-0"
                      >
                        {isBusy ? 'Saving...' : 'Submit Rating'}
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
