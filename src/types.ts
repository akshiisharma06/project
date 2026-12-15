export type NavPage =
  | 'overview'
  | 'marketplace'
  | 'wallet'
  | 'sessions'
  | 'mentor-desk';

export type SkillCategory = 'Programming' | 'Design' | 'Music' | 'Languages';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type OfferDuration = 30 | 60;

export type OfferStatus = 'Active' | 'Full' | 'Paused';

export type MarketplaceSortOption =
  | 'rating-desc'
  | 'rating-asc'
  | 'credit-asc'
  | 'credit-desc';

export type MemberId = 'akshi' | 'rahul' | 'priya' | 'aman' | (string & {});

export interface MemberSkill {
  id: string;
  title: string;
  category: SkillCategory;
  creditRate: number;
  durationMins: OfferDuration;
  level: SkillLevel;
  format: 'Online' | 'Campus Studio' | 'Hybrid';
}

export interface DemoMember {
  id: MemberId;
  name: string;
  fullName: string;
  department: string;
  year: string;
  initials: string;
  accentTone: 'blue' | 'purple';
  startingCredits?: number;
  skillsOffered: MemberSkill[];
  skillsLearned: string[];
  availabilitySlots: string[];
}

export interface WalletRecord {
  memberId: MemberId;
  balance: number;
  startingBalance: number;
  pendingEscrow: number;
  totalEarned: number;
  totalSpent: number;
}

export interface WalletTransaction {
  id: string;
  memberId: MemberId;
  bookingId?: string;
  dateLabel: string;
  description: string;
  counterparty: string;
  category: SkillCategory | 'Starting Balance';
  type: 'Grant' | 'Earned' | 'Spent' | 'Refund';
  amount: number;
  balanceAfter: number;
}

export interface SkillSlot {
  id: string;
  dateISO: string;
  dateLabel: string;
  timeLabel: string;
  isBooked?: boolean;
}

export interface MarketplaceSkill {
  id: string;
  title: string;
  category: SkillCategory;
  mentorId: MemberId;
  mentorName: string;
  mentorDepartment: string;
  level: SkillLevel;
  durationMins: OfferDuration;
  creditCost: number;
  rating: number;
  ratingCount: number;
  availableSlots: SkillSlot[];
  status: OfferStatus;
  format: 'Online' | 'Campus Studio' | 'Hybrid';
  summary: string;
  topics: string[];
  imageUrl: string;
}

export interface BookingRecord {
  id: string;
  offerId: string;
  slotId: string;
  learnerId: MemberId;
  mentorId: MemberId;
  learnerName: string;
  mentorName: string;
  skillTitle: string;
  category: SkillCategory;
  dateLabel: string;
  timeLabel: string;
  location: string;
  creditCost: number;
  status: 'Upcoming' | 'Completed' | 'Cancelled';
  notes: string;
  rated: boolean;
  bookedSlot?: SkillSlot;
}

export interface RatingRecord {
  id: string;
  bookingId?: string;
  offerId?: string;
  memberId: MemberId;
  fromMemberId: MemberId;
  skillTitle: string;
  score: number;
  comment: string;
  dateLabel: string;
}

export interface MentorInquiry {
  id: string;
  memberId: MemberId;
  fromName: string;
  skillRequested: string;
  proposedSlot: string;
  message: string;
  receivedLabel: string;
}

export interface SkillSwapState {
  version: number;
  activeMemberId: MemberId;
  members: DemoMember[];
  skillOffers: MarketplaceSkill[];
  wallets: Record<MemberId, WalletRecord>;
  transactions: WalletTransaction[];
  bookings: BookingRecord[];
  ratings: RatingRecord[];
  mentorInquiries: MentorInquiry[];
}
