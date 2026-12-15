import {
  MarketplaceSkill,
  MarketplaceSortOption,
  MemberId,
  SkillCategory,
  SkillLevel,
} from '../types';

export interface MarketplaceQueryParams {
  search: string;
  category: 'All' | SkillCategory;
  level: 'All' | SkillLevel;
  sortBy: MarketplaceSortOption;
}

export interface BookingEligibility {
  canBook: boolean;
  reason: 'ok' | 'self-offer' | 'fully-booked' | 'paused' | 'insufficient-credits';
  actionLabel: string;
  helperText: string;
}

/**
 * Abstract repository interface so the local state store can be swapped
 * for a Supabase PostgreSQL adapter in later stages without rewriting UI.
 */
export interface MarketplaceRepository {
  listOffers(): Promise<MarketplaceSkill[]>;
  getOfferById(offerId: string): Promise<MarketplaceSkill | null>;
}

export function createLocalMarketplaceRepository(
  getOffers: () => MarketplaceSkill[]
): MarketplaceRepository {
  return {
    async listOffers() {
      return getOffers();
    },
    async getOfferById(offerId: string) {
      return getOffers().find((offer) => offer.id === offerId) ?? null;
    },
  };
}

export function queryMarketplaceOffers(
  offers: MarketplaceSkill[],
  params: MarketplaceQueryParams
): MarketplaceSkill[] {
  const normalizedSearch = params.search.trim().toLowerCase();

  const filtered = offers.filter((offer) => {
    const matchesCategory =
      params.category === 'All' || offer.category === params.category;

    const matchesLevel =
      params.level === 'All' || offer.level === params.level;

    const matchesSearch =
      !normalizedSearch ||
      offer.title.toLowerCase().includes(normalizedSearch) ||
      offer.mentorName.toLowerCase().includes(normalizedSearch);

    return matchesCategory && matchesLevel && matchesSearch;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (params.sortBy) {
      case 'credit-asc':
        return a.creditCost - b.creditCost || b.rating - a.rating;
      case 'credit-desc':
        return b.creditCost - a.creditCost || b.rating - a.rating;
      case 'rating-asc':
        return a.rating - b.rating || a.creditCost - b.creditCost;
      case 'rating-desc':
      default:
        return b.rating - a.rating || a.creditCost - b.creditCost;
    }
  });

  return sorted;
}

export function getOfferBookingEligibility(
  offer: MarketplaceSkill,
  activeMemberId: MemberId,
  availableCredits: number
): BookingEligibility {
  if (offer.mentorId === activeMemberId) {
    return {
      canBook: false,
      reason: 'self-offer',
      actionLabel: 'Your Offer',
      helperText: 'You cannot book your own skill offer.',
    };
  }

  if (offer.status === 'Full' || offer.availableSlots.length === 0) {
    return {
      canBook: false,
      reason: 'fully-booked',
      actionLabel: 'FULLY BOOKED',
      helperText: 'No available time slots in the next 7 days.',
    };
  }

  if (offer.status === 'Paused') {
    return {
      canBook: false,
      reason: 'paused',
      actionLabel: 'Unavailable',
      helperText: 'Mentor has temporarily paused this listing.',
    };
  }

  if (availableCredits < offer.creditCost) {
    return {
      canBook: false,
      reason: 'insufficient-credits',
      actionLabel: 'Book Session',
      helperText: `Requires ${offer.creditCost} CR (you currently have ${availableCredits} CR).`,
    };
  }

  return {
    canBook: true,
    reason: 'ok',
    actionLabel: 'Book Session',
    helperText: `${offer.availableSlots.length} slot${offer.availableSlots.length === 1 ? '' : 's'} available over the next 7 days.`,
  };
}
