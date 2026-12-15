import { createInitialSkillSwapState, STATE_SCHEMA_VERSION } from '../data/mockData';
import { deriveWalletsFromTransactions } from '../services/skillSwapEngine';
import { MemberId, SkillSwapState } from '../types';

export const STORAGE_KEY = 'skillswap_app_state_v1';

const VALID_MEMBER_IDS: MemberId[] = ['akshi', 'rahul', 'priya', 'aman'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isValidSkillSwapState(candidate: unknown): candidate is SkillSwapState {
  if (!isRecord(candidate)) return false;

  if (candidate.version !== STATE_SCHEMA_VERSION) return false;
  if (
    typeof candidate.activeMemberId !== 'string' ||
    !VALID_MEMBER_IDS.includes(candidate.activeMemberId as MemberId)
  ) {
    return false;
  }

  if (!Array.isArray(candidate.members) || candidate.members.length !== VALID_MEMBER_IDS.length) {
    return false;
  }

  if (!isRecord(candidate.wallets)) return false;
  for (const id of VALID_MEMBER_IDS) {
    const wallet = candidate.wallets[id];
    if (!isRecord(wallet) || typeof wallet.balance !== 'number' || Number.isNaN(wallet.balance)) {
      return false;
    }
  }

  if (
    !Array.isArray(candidate.skillOffers) ||
    candidate.skillOffers.length < 12 ||
    !Array.isArray(candidate.transactions) ||
    !Array.isArray(candidate.bookings) ||
    !Array.isArray(candidate.ratings) ||
    !Array.isArray(candidate.mentorInquiries)
  ) {
    return false;
  }

  for (const offer of candidate.skillOffers) {
    if (
      !isRecord(offer) ||
      typeof offer.id !== 'string' ||
      typeof offer.title !== 'string' ||
      typeof offer.mentorId !== 'string' ||
      typeof offer.creditCost !== 'number' ||
      typeof offer.rating !== 'number' ||
      !Array.isArray(offer.availableSlots)
    ) {
      return false;
    }
  }

  return true;
}

export function loadSkillSwapState(): SkillSwapState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createInitialSkillSwapState();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialSkillSwapState();
      saveSkillSwapState(initial);
      return initial;
    }

    const parsed: unknown = JSON.parse(raw);
    if (isValidSkillSwapState(parsed)) {
      return {
        ...parsed,
        wallets: deriveWalletsFromTransactions(parsed.members, parsed.transactions),
      };
    }

    const fallback = createInitialSkillSwapState();
    saveSkillSwapState(fallback);
    return fallback;
  } catch {
    return createInitialSkillSwapState();
  }
}

export function saveSkillSwapState(state: SkillSwapState): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode access errors gracefully
  }
}

export function clearAndResetSkillSwapState(): SkillSwapState {
  const initial = createInitialSkillSwapState();
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    } catch {
      // Ignore storage access errors gracefully
    }
  }
  return initial;
}
