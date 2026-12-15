import {
  BookingRecord,
  DemoMember,
  MarketplaceSkill,
  MemberId,
  RatingRecord,
  WalletRecord,
  WalletTransaction,
} from '../types';

export interface SupabaseTableCheck {
  table: string;
  exists: boolean;
  columns: string[];
  rowCountSample: number;
  error: string | null;
}

export interface SupabaseHealthReport {
  configured: boolean;
  connected: boolean;
  allTablesPresent: boolean;
  tables: SupabaseTableCheck[];
  reason: string;
}

export interface SupabaseStateResponse {
  mode: 'supabase' | 'fallback';
  configured: boolean;
  members?: Partial<DemoMember>[];
  skillOffers?: MarketplaceSkill[];
  wallets?: Record<MemberId, WalletRecord>;
  transactions?: WalletTransaction[];
  bookings?: BookingRecord[];
  ratings?: RatingRecord[];
  error?: string;
}

export async function fetchSupabaseHealth(): Promise<SupabaseHealthReport> {
  const response = await fetch('/api/health/supabase', {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  const body = (await response.json()) as SupabaseHealthReport;
  return body;
}

export async function fetchServerSkillSwapState(): Promise<SupabaseStateResponse> {
  const response = await fetch('/api/skillswap/state', {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    const errBody = (await response.json().catch(() => ({}))) as { error?: string };
    return { mode: 'fallback', configured: false, error: errBody.error };
  }
  return (await response.json()) as SupabaseStateResponse;
}

export async function apiCreateBooking(payload: {
  learnerId: MemberId;
  offerId: string;
  slotId: string;
  notes?: string;
}) {
  const response = await fetch('/api/skillswap/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = (await response.json()) as {
    error?: string;
    message?: string;
    booking?: BookingRecord;
  };
  if (!response.ok) {
    throw new Error(body.message || body.error || 'Booking failed');
  }
  return body.booking;
}

export async function apiCancelBooking(bookingId: string, memberId: MemberId) {
  const response = await fetch(`/api/skillswap/bookings/${encodeURIComponent(bookingId)}/cancel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ memberId }),
  });
  const body = (await response.json()) as { error?: string; message?: string };
  if (!response.ok) {
    throw new Error(body.message || body.error || 'Cancellation failed');
  }
}

export async function apiCompleteBooking(bookingId: string, mentorId: MemberId) {
  const response = await fetch(`/api/skillswap/bookings/${encodeURIComponent(bookingId)}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mentorId }),
  });
  const body = (await response.json()) as { error?: string; message?: string };
  if (!response.ok) {
    throw new Error(body.message || body.error || 'Completion failed');
  }
}

export async function apiSubmitRating(payload: {
  bookingId: string;
  learnerId: MemberId;
  score: number;
  comment: string;
}) {
  const response = await fetch('/api/skillswap/ratings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = (await response.json()) as { error?: string; message?: string };
  if (!response.ok) {
    throw new Error(body.message || body.error || 'Rating submission failed');
  }
}
