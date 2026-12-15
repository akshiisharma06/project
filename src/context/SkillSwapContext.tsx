import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BookingRecord,
  DemoMember,
  MarketplaceSkill,
  MemberId,
  MentorInquiry,
  RatingRecord,
  SkillSwapState,
  WalletRecord,
  WalletTransaction,
} from '../types';
import {
  createLocalMarketplaceRepository,
  MarketplaceRepository,
} from '../services/marketplaceService';
import {
  applyBookingLocally,
  applyCancellationLocally,
  applyCompletionLocally,
  applyRatingLocally,
} from '../services/skillSwapEngine';
import {
  apiCancelBooking,
  apiCompleteBooking,
  apiCreateBooking,
  apiSubmitRating,
  fetchServerSkillSwapState,
  fetchSupabaseHealth,
  SupabaseHealthReport,
} from '../services/apiClient';
import {
  clearAndResetSkillSwapState,
  loadSkillSwapState,
  saveSkillSwapState,
} from '../utils/storage';

export interface DatabaseStatusState {
  loading: boolean;
  report: SupabaseHealthReport | null;
  error: string | null;
}

interface SkillSwapContextValue {
  state: SkillSwapState;
  dataSource: 'supabase' | 'localStorage';
  dbStatus: DatabaseStatusState;
  members: DemoMember[];
  skillOffers: MarketplaceSkill[];
  marketplaceRepository: MarketplaceRepository;
  activeMember: DemoMember;
  activeWallet: WalletRecord;
  activeTransactions: WalletTransaction[];
  activeBookings: BookingRecord[];
  activeRatings: RatingRecord[];
  activeInquiries: MentorInquiry[];
  selectMember: (memberId: MemberId) => void;
  resetDemoData: () => void;
  refreshDbConnection: () => Promise<void>;
  getWalletForMember: (memberId: MemberId) => WalletRecord;
  bookSession: (input: { offerId: string; slotId: string; notes?: string }) => Promise<BookingRecord>;
  cancelSession: (bookingId: string) => Promise<void>;
  completeSession: (bookingId: string) => Promise<void>;
  rateSession: (input: { bookingId: string; score: number; comment: string }) => Promise<void>;
}

const SkillSwapContext = createContext<SkillSwapContextValue | null>(null);

export const SkillSwapProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SkillSwapState>(() => loadSkillSwapState());
  const [dataSource, setDataSource] = useState<'supabase' | 'localStorage'>('localStorage');
  const [dbStatus, setDbStatus] = useState<DatabaseStatusState>({
    loading: true,
    report: null,
    error: null,
  });
  const offersRef = useRef<MarketplaceSkill[]>(state.skillOffers);
  offersRef.current = state.skillOffers;

  useEffect(() => {
    if (dataSource === 'localStorage') {
      saveSkillSwapState(state);
    }
  }, [state, dataSource]);

  const hydrateFromServer = useCallback(async () => {
    setDbStatus((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const [healthReport, serverData] = await Promise.all([
        fetchSupabaseHealth(),
        fetchServerSkillSwapState(),
      ]);

      setDbStatus({
        loading: false,
        report: healthReport,
        error: healthReport.connected && healthReport.allTablesPresent ? null : healthReport.reason,
      });

      if (serverData.mode === 'supabase' && serverData.configured) {
        setDataSource('supabase');
        setState((prev) => {
          const incomingMembers = serverData.members ?? [];
          const mergedMembers: DemoMember[] =
            incomingMembers.length > 0
              ? incomingMembers.map((sm) => {
                  const smNameLower = (sm.name ?? sm.fullName ?? '').split(' ')[0].toLowerCase();
                  const localTemplate =
                    prev.members.find((m) => m.id === sm.id) ??
                    prev.members.find((m) => m.name.toLowerCase() === smNameLower) ??
                    prev.members[0];
                  return {
                    ...localTemplate,
                    ...sm,
                    id: sm.id ?? localTemplate.id,
                    name: sm.name ?? localTemplate.name,
                    fullName: sm.fullName ?? localTemplate.fullName,
                    department: sm.department ?? localTemplate.department,
                    year: sm.year ?? localTemplate.year,
                    initials: sm.initials ?? localTemplate.initials,
                    accentTone: sm.accentTone ?? localTemplate.accentTone,
                  };
                })
              : prev.members;

          const currentActiveLocal = prev.members.find((m) => m.id === prev.activeMemberId);
          const matchedActive =
            mergedMembers.find((m) => m.id === prev.activeMemberId) ??
            (currentActiveLocal
              ? mergedMembers.find(
                  (m) => m.name.toLowerCase() === currentActiveLocal.name.toLowerCase()
                )
              : undefined) ??
            mergedMembers[0];

          const mappedFallbackOffers = prev.skillOffers.map((offer) => {
            const matchedMentor = mergedMembers.find(
              (m) => m.name.toLowerCase() === offer.mentorName.split(' ')[0].toLowerCase()
            );
            return matchedMentor ? { ...offer, mentorId: matchedMentor.id } : offer;
          });

          return {
            ...prev,
            activeMemberId: matchedActive?.id ?? prev.activeMemberId,
            members: mergedMembers,
            skillOffers:
              serverData.skillOffers && serverData.skillOffers.length > 0
                ? serverData.skillOffers
                : mappedFallbackOffers,
            wallets: serverData.wallets ?? prev.wallets,
            transactions: serverData.transactions ?? prev.transactions,
            bookings: serverData.bookings ?? prev.bookings,
            ratings: serverData.ratings ?? prev.ratings,
          };
        });
      } else {
        setDataSource('localStorage');
        if (serverData.error) {
          setDbStatus((prev) => ({
            ...prev,
            loading: false,
            error: serverData.error ?? prev.error,
          }));
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach SkillSwap database API.';
      setDataSource('localStorage');
      setDbStatus({
        loading: false,
        report: null,
        error: msg,
      });
    }
  }, []);

  useEffect(() => {
    void hydrateFromServer();
  }, [hydrateFromServer]);

  const marketplaceRepository = useMemo(
    () => createLocalMarketplaceRepository(() => offersRef.current),
    []
  );

  const selectMember = useCallback((memberId: MemberId) => {
    setState((prev) => {
      if (prev.activeMemberId === memberId) return prev;
      return {
        ...prev,
        activeMemberId: memberId,
      };
    });
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = clearAndResetSkillSwapState();
    setState(fresh);
  }, []);

  const getWalletForMember = useCallback(
    (memberId: MemberId): WalletRecord => {
      const existing = state.wallets[memberId];
      if (existing) return existing;
      const member = state.members.find((m) => m.id === memberId);
      const start = member?.startingCredits ?? 10;
      return {
        memberId,
        balance: start,
        startingBalance: start,
        pendingEscrow: 0,
        totalEarned: 0,
        totalSpent: 0,
      };
    },
    [state.wallets, state.members]
  );

  const bookSession = useCallback(
    async (input: { offerId: string; slotId: string; notes?: string }): Promise<BookingRecord> => {
      if (dataSource === 'supabase') {
        const created = await apiCreateBooking({
          learnerId: state.activeMemberId,
          offerId: input.offerId,
          slotId: input.slotId,
          notes: input.notes,
        });
        await hydrateFromServer();
        if (!created) {
          throw new Error('Booking failed on Supabase server.');
        }
        return created;
      }

      const { nextState, booking } = applyBookingLocally(state, {
        learnerId: state.activeMemberId,
        offerId: input.offerId,
        slotId: input.slotId,
        notes: input.notes,
      });
      setState(nextState);
      return booking;
    },
    [dataSource, state, hydrateFromServer]
  );

  const cancelSession = useCallback(
    async (bookingId: string): Promise<void> => {
      if (dataSource === 'supabase') {
        await apiCancelBooking(bookingId, state.activeMemberId);
        await hydrateFromServer();
        return;
      }

      const nextState = applyCancellationLocally(state, {
        bookingId,
        memberId: state.activeMemberId,
      });
      setState(nextState);
    },
    [dataSource, state, hydrateFromServer]
  );

  const completeSession = useCallback(
    async (bookingId: string): Promise<void> => {
      if (dataSource === 'supabase') {
        await apiCompleteBooking(bookingId, state.activeMemberId);
        await hydrateFromServer();
        return;
      }

      const nextState = applyCompletionLocally(state, {
        bookingId,
        mentorId: state.activeMemberId,
      });
      setState(nextState);
    },
    [dataSource, state, hydrateFromServer]
  );

  const rateSession = useCallback(
    async (input: { bookingId: string; score: number; comment: string }): Promise<void> => {
      if (dataSource === 'supabase') {
        await apiSubmitRating({
          bookingId: input.bookingId,
          learnerId: state.activeMemberId,
          score: input.score,
          comment: input.comment,
        });
        await hydrateFromServer();
        return;
      }

      const nextState = applyRatingLocally(state, {
        bookingId: input.bookingId,
        learnerId: state.activeMemberId,
        score: input.score,
        comment: input.comment,
      });
      setState(nextState);
    },
    [dataSource, state, hydrateFromServer]
  );

  const activeMember = useMemo(() => {
    return state.members.find((m) => m.id === state.activeMemberId) ?? state.members[0];
  }, [state.members, state.activeMemberId]);

  const activeWallet = useMemo(() => {
    return getWalletForMember(activeMember.id);
  }, [getWalletForMember, activeMember.id]);

  const activeTransactions = useMemo(() => {
    return state.transactions.filter((t) => t.memberId === activeMember.id);
  }, [state.transactions, activeMember.id]);

  const activeBookings = useMemo(() => {
    return state.bookings.filter(
      (b) => b.learnerId === activeMember.id || b.mentorId === activeMember.id
    );
  }, [state.bookings, activeMember.id]);

  const activeRatings = useMemo(() => {
    return state.ratings.filter((r) => r.memberId === activeMember.id);
  }, [state.ratings, activeMember.id]);

  const activeInquiries = useMemo(() => {
    return state.mentorInquiries.filter((inq) => inq.memberId === activeMember.id);
  }, [state.mentorInquiries, activeMember.id]);

  const value = useMemo<SkillSwapContextValue>(
    () => ({
      state,
      dataSource,
      dbStatus,
      members: state.members,
      skillOffers: state.skillOffers,
      marketplaceRepository,
      activeMember,
      activeWallet,
      activeTransactions,
      activeBookings,
      activeRatings,
      activeInquiries,
      selectMember,
      resetDemoData,
      refreshDbConnection: hydrateFromServer,
      getWalletForMember,
      bookSession,
      cancelSession,
      completeSession,
      rateSession,
    }),
    [
      state,
      dataSource,
      dbStatus,
      marketplaceRepository,
      activeMember,
      activeWallet,
      activeTransactions,
      activeBookings,
      activeRatings,
      activeInquiries,
      selectMember,
      resetDemoData,
      hydrateFromServer,
      getWalletForMember,
      bookSession,
      cancelSession,
      completeSession,
      rateSession,
    ]
  );

  return <SkillSwapContext.Provider value={value}>{children}</SkillSwapContext.Provider>;
};

export function useSkillSwap(): SkillSwapContextValue {
  const ctx = useContext(SkillSwapContext);
  if (!ctx) {
    throw new Error('useSkillSwap must be used within a SkillSwapProvider');
  }
  return ctx;
}
