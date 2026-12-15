import React, { useState } from 'react';
import { Calendar, Clock, Code2, Languages, Music, Palette, Star } from 'lucide-react';
import { MarketplaceSkill, MemberId, SkillCategory } from '../types';
import { getOfferBookingEligibility } from '../services/marketplaceService';

interface SkillOfferCardProps {
  offer: MarketplaceSkill;
  activeMemberId: MemberId;
  availableCredits: number;
  onInspect: (offer: MarketplaceSkill) => void;
}

const CategoryFallbackIcon: React.FC<{ category: SkillCategory }> = ({ category }) => {
  switch (category) {
    case 'Programming':
      return <Code2 className="w-8 h-8 text-blue-600" />;
    case 'Design':
      return <Palette className="w-8 h-8 text-violet-600" />;
    case 'Music':
      return <Music className="w-8 h-8 text-blue-600" />;
    case 'Languages':
      return <Languages className="w-8 h-8 text-violet-600" />;
  }
};

export const SkillOfferCard: React.FC<SkillOfferCardProps> = ({
  offer,
  activeMemberId,
  availableCredits,
  onInspect,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const eligibility = getOfferBookingEligibility(offer, activeMemberId, availableCredits);
  const isFullyBooked = eligibility.reason === 'fully-booked';
  const isSelfOffer = eligibility.reason === 'self-offer';
  const slotCount = offer.availableSlots.length;
  const bookingDisabled = isSelfOffer || isFullyBooked || eligibility.reason === 'paused';

  return (
    <article
      data-testid={`skill-offer-card-${offer.id}`}
      className="group bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-150 flex flex-col"
    >
      {/* 4:3 Visual Header with Zero-Broken-Image Fallback */}
      <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden relative">
        {!imgFailed ? (
          <img
            src={offer.imageUrl}
            alt={`${offer.title} peer skill session`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-blue-50 via-white to-violet-50 flex flex-col items-center justify-center p-6 text-center">
            <CategoryFallbackIcon category={offer.category} />
            <span className="mt-2 text-xs font-medium text-slate-600">{offer.category}</span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          {/* Clean Unboxed Metadata Line */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-slate-500 min-w-0">
              <span className="font-semibold text-blue-700 shrink-0">{offer.category}</span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{offer.level}</span>
            </div>

            <div className="flex items-center gap-1 text-slate-800 font-semibold tabular-nums shrink-0">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
              <span>{offer.rating.toFixed(1)}</span>
              <span className="text-slate-400 font-normal">({offer.ratingCount})</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onInspect(offer)}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
          >
            <h2 className="font-display text-lg font-semibold text-slate-900 leading-snug group-hover:text-blue-700 transition-colors">
              {offer.title}
            </h2>
          </button>

          <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">{offer.summary}</p>

          {/* Duration & Slot Availability Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-600 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{offer.durationMins} min</span>
              <span aria-hidden="true">·</span>
              <span>{offer.format}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1.5 font-medium tabular-nums ${
                isFullyBooked ? 'text-rose-700 font-semibold' : 'text-slate-700'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isFullyBooked
                  ? 'FULLY BOOKED'
                  : `${slotCount} ${slotCount === 1 ? 'slot' : 'slots'} available`}
              </span>
            </span>
          </div>
        </div>

        {/* Card Footer: Mentor + Credit Cost + Booking Action */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {offer.mentorName}
                {isSelfOffer && (
                  <span className="ml-1.5 text-violet-700 font-medium">(You)</span>
                )}
              </p>
              <p className="text-xs text-slate-500 truncate">{offer.mentorDepartment}</p>
            </div>

            <div className="text-right shrink-0">
              <span className="text-base font-mono font-bold text-violet-700 tabular-nums">
                {offer.creditCost} CR
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onInspect(offer)}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              Details
            </button>

            <button
              type="button"
              disabled={bookingDisabled}
              data-testid={`book-offer-${offer.id}`}
              onClick={() => onInspect(offer)}
              className={`flex-1 px-4 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                bookingDisabled
                  ? 'bg-slate-100 text-slate-500 border border-slate-200 cursor-not-allowed'
                  : 'text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 shadow-xs'
              }`}
            >
              {eligibility.actionLabel}
            </button>
          </div>

          {(isSelfOffer || isFullyBooked || eligibility.reason === 'insufficient-credits') && (
            <p className="text-xs text-slate-500 leading-snug">{eligibility.helperText}</p>
          )}
        </div>
      </div>
    </article>
  );
};
