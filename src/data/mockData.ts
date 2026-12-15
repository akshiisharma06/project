import {
  BookingRecord,
  DemoMember,
  MemberId,
  MentorInquiry,
  RatingRecord,
  SkillSwapState,
  WalletRecord,
  WalletTransaction,
} from '../types';
import { INITIAL_MARKETPLACE_OFFERS } from './marketplaceOffers';

export const HERO_IMAGE_PATH = '/src/assets/images/hero_peer_learning_1797325248499.jpg';

export const STUDENT_ENROLMENT_NUMBER = '2601030107';

export const STUDENT_PROFILE = {
  name: 'Akshi Sharma',
  enrolmentNumber: '2601030107',
  department: 'Computer Science',
  year: '1st Year',
  technology: 'Tech',
} as const;

export const STATE_SCHEMA_VERSION = 5;
export const STARTING_CREDITS = 10;

const INITIAL_MEMBERS: DemoMember[] = [
  {
    id: 'akshi',
    name: 'Akshi',
    fullName: 'Akshi Sharma',
    department: 'Computer Science',
    year: '3rd Year B.Tech',
    initials: 'AS',
    accentTone: 'blue',
    startingCredits: STARTING_CREDITS,
    skillsOffered: [
      {
        id: 'off-akshi-1',
        title: 'React & TypeScript Component Patterns',
        category: 'Programming',
        creditRate: 3,
        durationMins: 60,
        level: 'Intermediate',
        format: 'Hybrid',
      },
      {
        id: 'off-akshi-2',
        title: 'Git, GitHub Workflows & Clean Pull Requests',
        category: 'Programming',
        creditRate: 1,
        durationMins: 30,
        level: 'Beginner',
        format: 'Online',
      },
      {
        id: 'off-akshi-3',
        title: 'Figma Component Systems & Handoff',
        category: 'Design',
        creditRate: 2,
        durationMins: 60,
        level: 'Beginner',
        format: 'Campus Studio',
      },
    ],
    skillsLearned: [
      'Acoustic Fingerpicking Basics',
      'Conversational Japanese (JLPT N5)',
      'Editorial Typography Grids',
    ],
    availabilitySlots: ['Wed 17:00 – 18:00', 'Thu 18:00 – 18:30', 'Sat 14:00 – 14:30'],
  },
  {
    id: 'rahul',
    name: 'Rahul',
    fullName: 'Rahul Nair',
    department: 'Electronics & Comm.',
    year: '4th Year B.Tech',
    initials: 'RN',
    accentTone: 'purple',
    startingCredits: STARTING_CREDITS,
    skillsOffered: [
      {
        id: 'off-rahul-1',
        title: 'Python Algorithms & Graph Traversal',
        category: 'Programming',
        creditRate: 5,
        durationMins: 60,
        level: 'Advanced',
        format: 'Online',
      },
      {
        id: 'off-rahul-2',
        title: 'SQL Schema Design & Query Tuning',
        category: 'Programming',
        creditRate: 4,
        durationMins: 60,
        level: 'Intermediate',
        format: 'Hybrid',
      },
      {
        id: 'off-rahul-3',
        title: 'MIDI Keyboard Harmony & Lo-Fi Beats',
        category: 'Music',
        creditRate: 2,
        durationMins: 30,
        level: 'Beginner',
        format: 'Campus Studio',
      },
    ],
    skillsLearned: [
      'Product Motion Prototyping',
      'Spanish Travel Fluency',
      'PostgreSQL Query Tuning',
      'Clean UI Wireframing',
    ],
    availabilitySlots: ['Wed 18:30 – 19:30', 'Thu 19:00 – 20:00', 'Sun 15:00 – 15:30'],
  },
  {
    id: 'priya',
    name: 'Priya',
    fullName: 'Priya Deshmukh',
    department: 'Design & HCI',
    year: '2nd Year B.Des',
    initials: 'PD',
    accentTone: 'purple',
    startingCredits: STARTING_CREDITS,
    skillsOffered: [
      {
        id: 'off-priya-1',
        title: 'Design Systems & UI Visual Hierarchy',
        category: 'Design',
        creditRate: 3,
        durationMins: 60,
        level: 'Intermediate',
        format: 'Campus Studio',
      },
      {
        id: 'off-priya-2',
        title: 'Advanced Motion Prototyping in Figma',
        category: 'Design',
        creditRate: 4,
        durationMins: 60,
        level: 'Advanced',
        format: 'Online',
      },
      {
        id: 'off-priya-3',
        title: 'Conversational Japanese & Hiragana Sprint',
        category: 'Languages',
        creditRate: 1,
        durationMins: 30,
        level: 'Beginner',
        format: 'Online',
      },
    ],
    skillsLearned: [
      'Tailwind CSS Layout Patterns',
      'Guitar Chord Progressions',
    ],
    availabilitySlots: ['Wed 15:00 – 16:00', 'Fri 16:00 – 17:00', 'Tue 17:00 – 17:30'],
  },
  {
    id: 'aman',
    name: 'Aman',
    fullName: 'Aman Kulkarni',
    department: 'Mechanical & Acoustics',
    year: '3rd Year B.Tech',
    initials: 'AK',
    accentTone: 'blue',
    startingCredits: STARTING_CREDITS,
    skillsOffered: [
      {
        id: 'off-aman-1',
        title: 'Acoustic Guitar Fingerpicking & Rhythm',
        category: 'Music',
        creditRate: 2,
        durationMins: 60,
        level: 'Beginner',
        format: 'Campus Studio',
      },
      {
        id: 'off-aman-2',
        title: 'Jazz Chord Voicings & Ear Training',
        category: 'Music',
        creditRate: 3,
        durationMins: 60,
        level: 'Intermediate',
        format: 'Campus Studio',
      },
      {
        id: 'off-aman-3',
        title: 'German A1/A2 Speaking & Study Abroad Prep',
        category: 'Languages',
        creditRate: 2,
        durationMins: 30,
        level: 'Intermediate',
        format: 'Hybrid',
      },
    ],
    skillsLearned: [
      'Python Scripting for Lab Data',
      'CAD Portfolio Presentation',
    ],
    availabilitySlots: ['Wed 16:00 – 16:30', 'Thu 17:00 – 18:00', 'Sat 14:00 – 15:00'],
  },
];

const INITIAL_WALLETS: Record<MemberId, WalletRecord> = {
  akshi: {
    memberId: 'akshi',
    balance: STARTING_CREDITS,
    startingBalance: STARTING_CREDITS,
    pendingEscrow: 0,
    totalEarned: 0,
    totalSpent: 0,
  },
  rahul: {
    memberId: 'rahul',
    balance: STARTING_CREDITS,
    startingBalance: STARTING_CREDITS,
    pendingEscrow: 0,
    totalEarned: 0,
    totalSpent: 0,
  },
  priya: {
    memberId: 'priya',
    balance: STARTING_CREDITS,
    startingBalance: STARTING_CREDITS,
    pendingEscrow: 0,
    totalEarned: 0,
    totalSpent: 0,
  },
  aman: {
    memberId: 'aman',
    balance: STARTING_CREDITS,
    startingBalance: STARTING_CREDITS,
    pendingEscrow: 0,
    totalEarned: 0,
    totalSpent: 0,
  },
};

// Derived wallets start at STARTING_CREDITS (10) + SUM(wallet_transactions)
const INITIAL_TRANSACTIONS: WalletTransaction[] = [];

const INITIAL_BOOKINGS: BookingRecord[] = [];

const INITIAL_RATINGS: RatingRecord[] = [
  {
    id: 'rat-1',
    memberId: 'akshi',
    fromMemberId: 'rahul',
    skillTitle: 'Figma Component Systems & Handoff',
    score: 5,
    comment: 'Super clear explanation of component variants and auto-layout rules.',
    dateLabel: 'Dec 10, 2026',
  },
  {
    id: 'rat-2',
    memberId: 'rahul',
    fromMemberId: 'akshi',
    skillTitle: 'Python Algorithms & Graph Traversal',
    score: 5,
    comment: 'Great step-by-step visualization of BFS and graph recursion.',
    dateLabel: 'Dec 11, 2026',
  },
  {
    id: 'rat-3',
    memberId: 'priya',
    fromMemberId: 'aman',
    skillTitle: 'Design Systems & UI Visual Hierarchy',
    score: 5,
    comment: 'Helped transform my engineering slide deck in under an hour.',
    dateLabel: 'Dec 12, 2026',
  },
  {
    id: 'rat-4',
    memberId: 'aman',
    fromMemberId: 'priya',
    skillTitle: 'Acoustic Guitar Fingerpicking & Rhythm',
    score: 5,
    comment: 'Patient tempo drills and very practical barre chord tips.',
    dateLabel: 'Dec 13, 2026',
  },
];

const INITIAL_INQUIRIES: MentorInquiry[] = [
  {
    id: 'inq-1',
    memberId: 'akshi',
    fromName: 'Priya Deshmukh',
    skillRequested: 'React & TypeScript Component Patterns',
    proposedSlot: 'Sat, Dec 20 · 11:00',
    message: 'Would love help structuring TypeScript props for my interactive design case study.',
    receivedLabel: '2 hours ago',
  },
  {
    id: 'inq-2',
    memberId: 'akshi',
    fromName: 'Aman Kulkarni',
    skillRequested: 'Git, GitHub Workflows & Clean Pull Requests',
    proposedSlot: 'Thu, Dec 17 · 18:00',
    message: 'Looking to clean up our robotics club repo history before hackathon judging.',
    receivedLabel: 'Yesterday',
  },
  {
    id: 'inq-3',
    memberId: 'rahul',
    fromName: 'Akshi Sharma',
    skillRequested: 'MIDI Keyboard Harmony & Lo-Fi Beats',
    proposedSlot: 'Fri, Dec 18 · 17:30',
    message: 'Interested in learning basic MIDI chord layering and drum swing.',
    receivedLabel: '5 hours ago',
  },
  {
    id: 'inq-4',
    memberId: 'priya',
    fromName: 'Rahul Nair',
    skillRequested: 'Design Systems & UI Visual Hierarchy',
    proposedSlot: 'Fri, Dec 18 · 16:00',
    message: 'Want feedback on dashboard table spacing and hierarchy before project demo day.',
    receivedLabel: '1 day ago',
  },
  {
    id: 'inq-5',
    memberId: 'aman',
    fromName: 'Akshi Sharma',
    skillRequested: 'Acoustic Guitar Fingerpicking & Rhythm',
    proposedSlot: 'Thu, Dec 17 · 17:00',
    message: 'Excited for fingerpicking rhythm practice—bringing my nylon acoustic.',
    receivedLabel: '3 hours ago',
  },
];

export function createInitialSkillSwapState(): SkillSwapState {
  return {
    version: STATE_SCHEMA_VERSION,
    activeMemberId: 'akshi',
    members: structuredClone(INITIAL_MEMBERS),
    skillOffers: structuredClone(INITIAL_MARKETPLACE_OFFERS),
    wallets: structuredClone(INITIAL_WALLETS),
    transactions: structuredClone(INITIAL_TRANSACTIONS),
    bookings: structuredClone(INITIAL_BOOKINGS),
    ratings: structuredClone(INITIAL_RATINGS),
    mentorInquiries: structuredClone(INITIAL_INQUIRIES),
  };
}
