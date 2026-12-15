import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Menu, X, Check, RotateCcw } from 'lucide-react';
import { DemoMember, MemberId, NavPage, WalletRecord } from '../types';
import { BrandMark } from './BrandMark';

interface TopNavProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  members: DemoMember[];
  activeMember: DemoMember;
  activeWallet: WalletRecord;
  getWalletForMember: (memberId: MemberId) => WalletRecord;
  onSelectMember: (memberId: MemberId) => void;
  onRequestReset: () => void;
}

const NAV_ITEMS: { id: NavPage; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'wallet', label: 'Credit Wallet' },
  { id: 'sessions', label: 'My Sessions' },
  { id: 'mentor-desk', label: 'Mentor Desk' },
];

export const TopNav: React.FC<TopNavProps> = ({
  activePage,
  onNavigate,
  members,
  activeMember,
  activeWallet,
  getWalletForMember,
  onSelectMember,
  onRequestReset,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleNavClick = (page: NavPage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('overview')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg py-1"
        >
          <BrandMark className="w-8 h-8 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            SkillSwap
          </span>
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded ${
                  isActive
                    ? 'text-blue-700 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-gradient-to-r from-blue-600 to-violet-600"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Control — Demo Member Selector */}
        <div className="flex items-center gap-2 shrink-0" ref={dropdownRef}>
          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              aria-expanded={dropdownOpen}
              aria-haspopup="listbox"
              data-testid="member-selector-trigger"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <span
                className={`w-6 h-6 rounded-lg text-xs font-semibold flex items-center justify-center text-white shrink-0 ${
                  activeMember.accentTone === 'blue' ? 'bg-blue-600' : 'bg-violet-600'
                }`}
              >
                {activeMember.initials}
              </span>
              <span className="whitespace-nowrap">
                {activeMember.name} ·{' '}
                <span className="font-mono tabular-nums">{activeWallet.balance} CR</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 transition-transform duration-150 ${
                  dropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {dropdownOpen && (
              <div
                role="listbox"
                aria-label="Select demo member"
                className="absolute right-0 mt-2 w-68 bg-white border border-slate-200 rounded-2xl shadow-lg py-2 z-50"
              >
                <div className="px-3.5 py-1.5 text-xs font-medium text-slate-500 border-b border-slate-100">
                  Switch Demo Member
                </div>
                <div className="mt-1">
                  {members.map((member) => {
                    const selected = member.id === activeMember.id;
                    const memberWallet = getWalletForMember(member.id);
                    return (
                      <button
                        key={member.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        data-testid={`select-member-${member.id}`}
                        onClick={() => {
                          onSelectMember(member.id);
                          setDropdownOpen(false);
                        }}
                        className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                          selected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-lg text-xs font-semibold flex items-center justify-center text-white shrink-0 ${
                              member.accentTone === 'blue' ? 'bg-blue-600' : 'bg-violet-600'
                            }`}
                          >
                            {member.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {member.fullName}
                            </p>
                            <p className="text-xs text-slate-500 truncate tabular-nums">
                              {member.department} · <span className="font-mono">{memberWallet.balance} CR</span>
                            </p>
                          </div>
                        </div>
                        {selected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1 pt-1.5 px-2 border-t border-slate-100">
                  <button
                    type="button"
                    data-testid="dropdown-reset-demo"
                    onClick={() => {
                      setDropdownOpen(false);
                      onRequestReset();
                    }}
                    className="w-full px-2.5 py-2 text-left text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-xl flex items-center gap-2 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>Reset Demo Data</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
};
