import { STARTING_CREDITS } from '../data/mockData';
import {
  BookingRecord,
  DemoMember,
  MemberId,
  RatingRecord,
  SkillSwapState,
  WalletRecord,
  WalletTransaction,
} from '../types';

function formatTodayLabel(): string {
  return new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

export function deriveWalletsFromTransactions(
  members: DemoMember[],
  transactions: WalletTransaction[]
): Record<MemberId, WalletRecord> {
  const wallets = {} as Record<MemberId, WalletRecord>;

  for (const member of members) {
    const startingBalance = member.startingCredits ?? STARTING_CREDITS;
    wallets[member.id] = {
      memberId: member.id,
      balance: startingBalance,
      startingBalance,
      pendingEscrow: 0,
      totalEarned: 0,
      totalSpent: 0,
    };
  }

  for (const txn of transactions) {
    const wallet = wallets[txn.memberId];
    if (!wallet) continue;
    wallet.balance += txn.amount;
    if (txn.type === 'Earned') {
      wallet.totalEarned += Math.abs(txn.amount);
    } else if (txn.type === 'Spent') {
      wallet.totalSpent += Math.abs(txn.amount);
    } else if (txn.type === 'Refund') {
      wallet.totalSpent = Math.max(0, wallet.totalSpent - Math.abs(txn.amount));
    }
  }

  return wallets;
}

function parseLocalSlotRange(
  dateISO: string,
  timeLabel: string,
  durationMins: number
): { startMs: number; endMs: number } | null {
  const startPart = timeLabel.split('–')[0]?.trim();
  if (!dateISO || !startPart) return null;
  const parsed = new Date(`${dateISO}T${startPart}:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const startMs = parsed.getTime();
  return { startMs, endMs: startMs + durationMins * 60_000 };
}

export function applyBookingLocally(
  state: SkillSwapState,
  input: { learnerId: MemberId; offerId: string; slotId: string; notes?: string }
): { nextState: SkillSwapState; booking: BookingRecord } {
  const offer = state.skillOffers.find((o) => o.id === input.offerId);
  if (!offer) {
    throw new Error('Selected skill offer was not found.');
  }

  if (offer.mentorId === input.learnerId) {
    throw new Error('You cannot book your own skill offer.');
  }

  const slot = offer.availableSlots.find((s) => s.id === input.slotId && !s.isBooked);
  if (!slot || offer.status === 'Full') {
    throw new Error('Selected time slot is no longer available.');
  }

  const targetRange = parseLocalSlotRange(slot.dateISO, slot.timeLabel, offer.durationMins);
  if (targetRange && targetRange.startMs <= Date.now()) {
    throw new Error('This time slot is in the past and cannot be booked.');
  }

  const existingActiveForSlot = state.bookings.some(
    (b) => b.slotId === input.slotId && b.status === 'Upcoming'
  );
  if (existingActiveForSlot) {
    throw new Error('This time slot has already been booked.');
  }

  const learnerActiveBookings = state.bookings.filter(
    (b) => b.learnerId === input.learnerId && b.status === 'Upcoming'
  );
  if (learnerActiveBookings.length >= 3) {
    throw new Error(
      'Active booking limit reached: you can have at most 3 active bookings at once.'
    );
  }

  if (targetRange) {
    const memberSchedule = state.bookings.filter(
      (b) =>
        (b.learnerId === input.learnerId || b.mentorId === input.learnerId) &&
        b.status === 'Upcoming'
    );
    for (const existing of memberSchedule) {
      if (!existing.bookedSlot) continue;
      const exOffer = state.skillOffers.find((o) => o.id === existing.offerId);
      const exRange = parseLocalSlotRange(
        existing.bookedSlot.dateISO,
        existing.bookedSlot.timeLabel,
        exOffer?.durationMins ?? 60
      );
      if (exRange && exRange.startMs < targetRange.endMs && targetRange.startMs < exRange.endMs) {
        throw new Error('This time slot overlaps with another active session on your schedule.');
      }
    }
  }

  const derivedWallets = deriveWalletsFromTransactions(state.members, state.transactions);
  const learnerWallet = derivedWallets[input.learnerId];
  if (!learnerWallet || learnerWallet.balance < offer.creditCost) {
    throw new Error(
      `Insufficient credits. This session requires ${offer.creditCost} CR, and you have ${learnerWallet?.balance ?? 0} CR.`
    );
  }

  const learner = state.members.find((m) => m.id === input.learnerId);
  if (!learner) {
    throw new Error('Active member record not found.');
  }

  const bookingId = `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const newBooking: BookingRecord = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId: input.learnerId,
    mentorId: offer.mentorId,
    learnerName: learner.fullName,
    mentorName: offer.mentorName,
    skillTitle: offer.title,
    category: offer.category,
    dateLabel: slot.dateLabel,
    timeLabel: slot.timeLabel,
    location: offer.format === 'Online' ? 'Online Video Room' : 'Campus Innovation Studio',
    creditCost: offer.creditCost,
    status: 'Upcoming',
    notes: input.notes?.trim() || `${offer.durationMins}-minute ${offer.level} session.`,
    rated: false,
    bookedSlot: { ...slot, isBooked: false },
  };

  const newBalance = learnerWallet.balance - offer.creditCost;
  const debitTxn: WalletTransaction = {
    id: `txn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    memberId: input.learnerId,
    bookingId,
    dateLabel: formatTodayLabel(),
    description: `Booked: ${offer.title}`,
    counterparty: offer.mentorName,
    category: offer.category,
    type: 'Spent',
    amount: -offer.creditCost,
    balanceAfter: newBalance,
  };

  const nextOffers = state.skillOffers.map((item) => {
    if (item.id !== offer.id) return item;
    const remainingSlots = item.availableSlots.filter((s) => s.id !== slot.id);
    return {
      ...item,
      availableSlots: remainingSlots,
      status: remainingSlots.length === 0 ? ('Full' as const) : item.status,
    };
  });

  const nextTransactions = [debitTxn, ...state.transactions];
  const nextWallets = deriveWalletsFromTransactions(state.members, nextTransactions);

  return {
    nextState: {
      ...state,
      skillOffers: nextOffers,
      bookings: [newBooking, ...state.bookings],
      transactions: nextTransactions,
      wallets: nextWallets,
    },
    booking: newBooking,
  };
}

export function applyCancellationLocally(
  state: SkillSwapState,
  input: { bookingId: string; memberId: MemberId }
): SkillSwapState {
  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) {
    throw new Error('Booking record was not found.');
  }
  if (booking.learnerId !== input.memberId) {
    throw new Error('Only the learner who booked this session can cancel it.');
  }
  if (booking.status !== 'Upcoming') {
    throw new Error('Only upcoming sessions can be cancelled.');
  }

  const derivedWallets = deriveWalletsFromTransactions(state.members, state.transactions);
  const learnerWallet = derivedWallets[booking.learnerId];
  const refundedBalance = (learnerWallet?.balance ?? 0) + booking.creditCost;

  const refundTxn: WalletTransaction = {
    id: `txn-ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    memberId: booking.learnerId,
    bookingId: booking.id,
    dateLabel: formatTodayLabel(),
    description: `Refund: Cancelled ${booking.skillTitle}`,
    counterparty: booking.mentorName,
    category: booking.category,
    type: 'Refund',
    amount: booking.creditCost,
    balanceAfter: refundedBalance,
  };

  const nextBookings = state.bookings.map((b) =>
    b.id === booking.id ? { ...b, status: 'Cancelled' as const } : b
  );

  const nextOffers = state.skillOffers.map((offer) => {
    if (offer.id !== booking.offerId || !booking.bookedSlot) return offer;
    const alreadyHasSlot = offer.availableSlots.some((s) => s.id === booking.slotId);
    const restoredSlots = alreadyHasSlot
      ? offer.availableSlots
      : [...offer.availableSlots, { ...booking.bookedSlot, isBooked: false }].sort((a, b) =>
          a.dateISO.localeCompare(b.dateISO)
        );
    return {
      ...offer,
      availableSlots: restoredSlots,
      status: restoredSlots.length > 0 ? ('Active' as const) : offer.status,
    };
  });

  const nextTransactions = [refundTxn, ...state.transactions];
  const nextWallets = deriveWalletsFromTransactions(state.members, nextTransactions);

  return {
    ...state,
    skillOffers: nextOffers,
    bookings: nextBookings,
    transactions: nextTransactions,
    wallets: nextWallets,
  };
}

export function applyCompletionLocally(
  state: SkillSwapState,
  input: { bookingId: string; mentorId: MemberId }
): SkillSwapState {
  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) {
    throw new Error('Booking record was not found.');
  }
  if (booking.mentorId !== input.mentorId) {
    throw new Error('Only the session mentor can mark this session completed.');
  }
  if (booking.status !== 'Upcoming') {
    throw new Error('Only upcoming sessions can be marked as completed.');
  }

  const derivedWallets = deriveWalletsFromTransactions(state.members, state.transactions);
  const mentorWallet = derivedWallets[booking.mentorId];
  const updatedMentorBalance = (mentorWallet?.balance ?? 0) + booking.creditCost;

  const earnTxn: WalletTransaction = {
    id: `txn-earn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    memberId: booking.mentorId,
    bookingId: booking.id,
    dateLabel: formatTodayLabel(),
    description: `Earned: Taught ${booking.skillTitle}`,
    counterparty: booking.learnerName,
    category: booking.category,
    type: 'Earned',
    amount: booking.creditCost,
    balanceAfter: updatedMentorBalance,
  };

  const nextBookings = state.bookings.map((b) =>
    b.id === booking.id ? { ...b, status: 'Completed' as const } : b
  );

  const nextTransactions = [earnTxn, ...state.transactions];
  const nextWallets = deriveWalletsFromTransactions(state.members, nextTransactions);

  return {
    ...state,
    bookings: nextBookings,
    transactions: nextTransactions,
    wallets: nextWallets,
  };
}

export function applyRatingLocally(
  state: SkillSwapState,
  input: { bookingId: string; learnerId: MemberId; score: number; comment: string }
): SkillSwapState {
  if (!Number.isInteger(input.score) || input.score < 1 || input.score > 5) {
    throw new Error('Rating score must be between 1 and 5 stars.');
  }

  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) {
    throw new Error('Booking record was not found.');
  }
  if (booking.learnerId !== input.learnerId) {
    throw new Error('Only the learner can submit a rating for this session.');
  }
  if (booking.status !== 'Completed') {
    throw new Error('Sessions can only be rated after completion.');
  }
  if (booking.rated) {
    throw new Error('You have already rated this session.');
  }

  const newRating: RatingRecord = {
    id: `rat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    bookingId: booking.id,
    offerId: booking.offerId,
    memberId: booking.mentorId,
    fromMemberId: input.learnerId,
    skillTitle: booking.skillTitle,
    score: input.score,
    comment: input.comment.trim() || 'Helpful and well-structured peer session.',
    dateLabel: formatTodayLabel(),
  };

  const nextRatings = [newRating, ...state.ratings];
  const nextBookings = state.bookings.map((b) =>
    b.id === booking.id ? { ...b, rated: true } : b
  );

  const nextOffers = state.skillOffers.map((offer) => {
    if (offer.id !== booking.offerId) return offer;
    const totalPoints = offer.rating * offer.ratingCount + input.score;
    const nextCount = offer.ratingCount + 1;
    const nextAvg = Number((totalPoints / nextCount).toFixed(1));
    return {
      ...offer,
      rating: nextAvg,
      ratingCount: nextCount,
    };
  });

  return {
    ...state,
    skillOffers: nextOffers,
    bookings: nextBookings,
    ratings: nextRatings,
  };
}
