import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Info, MapPin, Star, X } from 'lucide-react';
import { BookingRecord, MarketplaceSkill, MemberId } from '../types';
import { getOfferBookingEligibility } from '../services/marketplaceService';

interface SkillDetailModalProps {
  skill: MarketplaceSkill | null;
  onClose: () => void;
  activeMemberId: MemberId;
  activeMemberName: string;
  availableCredits: number;
  onBookSlot: (input: { offerId: string; slotId: string; notes?: string }) => Promise<BookingRecord>;
  onViewSessions?: () => void;
}

export const SkillDetailModal: React.FC<SkillDetailModalProps> = ({
  skill,
  onClose,
  activeMemberId,
  activeMemberName,
  availableCredits,
  onBookSlot,
  onViewSessions,
}) => {
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<BookingRecord | null>(null);

  useEffect(() => {
    if (!skill) return;
    setSelectedSlotId(skill.availableSlots[0]?.id ?? '');
    setNotes('');
    setErrorMsg(null);
    setCreatedBooking(null);
    setSubmitting(false);

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [skill, onClose]);

  if (!skill) return null;

  const eligibility = getOfferBookingEligibility(skill, activeMemberId, availableCredits);
  const canConfirmBooking =
    eligibility.canBook && selectedSlotId.length > 0 && !submitting && !createdBooking;

  const handleConfirm = async () => {
    if (!selectedSlotId) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const booking = await onBookSlot({
        offerId: skill.id,
        slotId: selectedSlotId,
        notes: notes.trim() || undefined,
      });
      setCreatedBooking(booking);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to book this session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="aspect-[16/9] w-full bg-slate-100 relative overflow-hidden">
          <img
            src={skill.imageUrl}
            alt={skill.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close skill details"
            className="absolute top-3 right-3 w-9 h-9 rounded-xl bg-white/95 hover:bg-white text-slate-700 border border-slate-200 flex items-center justify-center shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
              <div className="flex items-center gap-2">
                <span className="text-blue-700 font-semibold">{skill.category}</span>
                <span aria-hidden="true">·</span>
                <span>{skill.level}</span>
                <span aria-hidden="true">·</span>
                <span>{skill.format}</span>
              </div>
              <div className="flex items-center gap-1 text-slate-900 font-semibold tabular-nums">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                <span>{skill.rating.toFixed(1)}</span>
                <span className="text-slate-400 font-normal">({skill.ratingCount} reviews)</span>
              </div>
            </div>
            <h2
              id="skill-modal-title"
              className="font-display text-2xl font-bold text-slate-900 mt-1"
            >
              {skill.title}
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">{skill.summary}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-3 border-y border-slate-100 text-xs">
            <div className="flex items-center gap-2 text-slate-700">
              <Clock className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="tabular-nums">{skill.durationMins} mins session</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <Calendar className="w-4 h-4 text-violet-600 shrink-0" />
              <span className="tabular-nums">
                {skill.availableSlots.length === 0
                  ? 'FULLY BOOKED'
                  : `${skill.availableSlots.length} slots (next 7 days)`}
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
              <span>{skill.format}</span>
            </div>
          </div>

          {skill.topics.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                Session Outline
              </h3>
              <ul className="space-y-1.5">
                {skill.topics.map((topic) => (
                  <li key={topic} className="text-sm text-slate-700 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Slot Picker */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              Select a Time Slot (Next 7 Days)
            </h3>
            {skill.availableSlots.length === 0 ? (
              <p className="text-sm font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                FULLY BOOKED — All slots for this week are currently taken.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {skill.availableSlots.map((slot) => {
                  const isSelected = selectedSlotId === slot.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!eligibility.canBook || Boolean(createdBooking)}
                      onClick={() => setSelectedSlotId(slot.id)}
                      data-testid={`slot-option-${slot.id}`}
                      className={`px-3 py-2.5 rounded-xl border flex items-center justify-between text-xs text-left transition-colors ${
                        isSelected
                          ? 'bg-blue-50 border-blue-600 text-blue-900 font-semibold'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      } disabled:opacity-60`}
                    >
                      <span>{slot.dateLabel}</span>
                      <span className="font-mono tabular-nums">{slot.timeLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {eligibility.canBook && !createdBooking && (
            <div>
              <label
                htmlFor="booking-notes"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Optional Note for {skill.mentorName}
              </label>
              <input
                id="booking-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share what you want to focus on..."
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          )}

          {!eligibility.canBook && !createdBooking && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-700 leading-relaxed">
                <span className="font-semibold text-slate-900">Booking Restricted:</span>{' '}
                {eligibility.helperText}
              </p>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              data-testid="booking-error-banner"
              className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-800"
            >
              {errorMsg}
            </div>
          )}

          {createdBooking && (
            <div
              data-testid="booking-success-banner"
              className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-emerald-900"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Session booked! {skill.creditCost} CR deducted from {activeMemberName}&apos;s
                  wallet.
                </p>
                <p className="font-mono text-[11px] text-emerald-800 break-all">
                  Booking ID: {createdBooking.id}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Mentor: {skill.mentorName}
              </p>
              <p className="text-xs text-slate-500">{skill.mentorDepartment}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-mono font-bold text-slate-900 tabular-nums">
                  {skill.creditCost} Credits
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {activeMemberName}&apos;s balance: {availableCredits} CR
                </p>
              </div>

              {!createdBooking && eligibility.canBook ? (
                <button
                  type="button"
                  disabled={!canConfirmBooking}
                  onClick={() => void handleConfirm()}
                  data-testid="confirm-booking-button"
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  {submitting ? 'Booking...' : `Confirm (${skill.creditCost} CR)`}
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  {createdBooking && onViewSessions && (
                    <button
                      type="button"
                      onClick={onViewSessions}
                      className="px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
                    >
                      My Sessions
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap shrink-0"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
