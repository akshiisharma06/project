import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Coins, RotateCcw, Search } from 'lucide-react';
import {
  BookingRecord,
  DemoMember,
  MarketplaceSkill,
  MarketplaceSortOption,
  SkillCategory,
  SkillLevel,
  WalletRecord,
} from '../types';
import { queryMarketplaceOffers } from '../services/marketplaceService';
import { SkillOfferCard } from './SkillOfferCard';
import { SkillDetailModal } from './SkillDetailModal';

interface MarketplaceViewProps {
  skills: MarketplaceSkill[];
  activeMember: DemoMember;
  activeWallet: WalletRecord;
  onBookSession: (input: { offerId: string; slotId: string; notes?: string }) => Promise<BookingRecord>;
  onViewSessions?: () => void;
}

const CATEGORIES: ('All' | SkillCategory)[] = [
  'All',
  'Programming',
  'Design',
  'Music',
  'Languages',
];

const LEVELS: ('All' | SkillLevel)[] = [
  'All',
  'Beginner',
  'Intermediate',
  'Advanced',
];

const SORT_OPTIONS: { value: MarketplaceSortOption; label: string }[] = [
  { value: 'rating-desc', label: 'Rating: High to Low' },
  { value: 'rating-asc', label: 'Rating: Low to High' },
  { value: 'credit-asc', label: 'Credit cost: Low to High' },
  { value: 'credit-desc', label: 'Credit cost: High to Low' },
];

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  skills,
  activeMember,
  activeWallet,
  onBookSession,
  onViewSessions,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | SkillCategory>('All');
  const [selectedLevel, setSelectedLevel] = useState<'All' | SkillLevel>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<MarketplaceSortOption>('rating-desc');
  const [selectedSkill, setSelectedSkill] = useState<MarketplaceSkill | null>(null);

  const filteredSkills = useMemo(() => {
    return queryMarketplaceOffers(skills, {
      search: searchQuery,
      category: selectedCategory,
      level: selectedLevel,
      sortBy,
    });
  }, [skills, searchQuery, selectedCategory, selectedLevel, sortBy]);

  const hasActiveFilters =
    selectedCategory !== 'All' ||
    selectedLevel !== 'All' ||
    searchQuery.trim() !== '' ||
    sortBy !== 'rating-desc';

  const handleClearFilters = () => {
    setSelectedCategory('All');
    setSelectedLevel('All');
    setSearchQuery('');
    setSortBy('rating-desc');
  };

  return (
    <div className="py-8 space-y-6 pb-16">
      {/* Page Header & Active Credit Balance */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-200 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-blue-700">
            Peer Skill Directory · {skills.length} Campus Offerings
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Skill Marketplace
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Browse peer-led sessions across Programming, Design, Music, and Languages. Filter by
            category or difficulty level and sort by credits or rating.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          {/* Active Member Balance Readout */}
          <div
            data-testid="marketplace-credit-balance"
            className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-2.5 whitespace-nowrap"
          >
            <Coins className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="text-xs text-slate-600">
              {activeMember.name}&apos;s Balance:
            </span>
            <span className="text-sm font-mono font-bold text-slate-900 tabular-nums">
              {activeWallet.balance} CR
            </span>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skill title or mentor..."
              aria-label="Search marketplace skills by title or mentor name"
              data-testid="marketplace-search-input"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Category Filter, Level Filter & Sorting Toolbar */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Category Segmented Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-slate-600 shrink-0">Category:</span>
            <div
              role="tablist"
              aria-label="Filter skills by category"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-white rounded-xl border border-slate-200"
            >
              {CATEGORIES.map((category) => {
                const isActive = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-testid={`filter-category-${category.toLowerCase()}`}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Level Segmented Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-slate-600 shrink-0">Level:</span>
            <div
              role="tablist"
              aria-label="Filter skills by difficulty level"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-white rounded-xl border border-slate-200"
            >
              {LEVELS.map((level) => {
                const isActive = selectedLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-testid={`filter-level-${level.toLowerCase()}`}
                    onClick={() => setSelectedLevel(level)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sort Select & Result Count / Clear */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-200/80">
          <p className="text-xs text-slate-600 tabular-nums" data-testid="marketplace-results-count">
            Showing <span className="font-semibold text-slate-900">{filteredSkills.length}</span>{' '}
            of {skills.length} skill offers
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="marketplace-sort"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 whitespace-nowrap"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
                <span>Sort by:</span>
              </label>
              <select
                id="marketplace-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as MarketplaceSortOption)}
                data-testid="marketplace-sort-select"
                className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                data-testid="clear-marketplace-filters"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Clear Filters</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Skill Offers Grid */}
      {filteredSkills.length === 0 ? (
        <div
          data-testid="marketplace-empty-state"
          className="bg-slate-50 border border-slate-200 rounded-2xl p-12 text-center space-y-3"
        >
          <p className="font-display text-lg font-semibold text-slate-900">
            No skill offers match your current filters
          </p>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Try adjusting your search keywords, switching difficulty level, or clearing active
            filters to explore all {skills.length} campus offers.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-xl transition-colors"
          >
            Clear Filters & Show All Offers
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSkills.map((offer) => (
            <SkillOfferCard
              key={offer.id}
              offer={offer}
              activeMemberId={activeMember.id}
              availableCredits={activeWallet.balance}
              onInspect={setSelectedSkill}
            />
          ))}
        </div>
      )}

      <SkillDetailModal
        skill={selectedSkill}
        onClose={() => setSelectedSkill(null)}
        activeMemberId={activeMember.id}
        activeMemberName={activeMember.name}
        availableCredits={activeWallet.balance}
        onBookSlot={onBookSession}
        onViewSessions={() => {
          setSelectedSkill(null);
          onViewSessions?.();
        }}
      />
    </div>
  );
};
