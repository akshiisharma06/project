import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useSkillSwap } from './context/SkillSwapContext';
import { NavPage } from './types';
import { TopNav } from './components/TopNav';
import { LandingDashboard } from './components/LandingDashboard';
import { MarketplaceView } from './components/MarketplaceView';
import { WalletView } from './components/WalletView';
import { SessionsView } from './components/SessionsView';
import { MentorDeskView } from './components/MentorDeskView';
import { BrandMark } from './components/BrandMark';
import { ResetDemoModal } from './components/ResetDemoModal';

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('overview');
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetBannerVisible, setResetBannerVisible] = useState(false);

  const {
    dataSource,
    dbStatus,
    members,
    skillOffers,
    activeMember,
    activeWallet,
    activeTransactions,
    activeBookings,
    activeRatings,
    activeInquiries,
    selectMember,
    resetDemoData,
    refreshDbConnection,
    getWalletForMember,
    bookSession,
    cancelSession,
    completeSession,
    rateSession,
  } = useSkillSwap();

  const handleNavigate = (page: NavPage) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmReset = () => {
    resetDemoData();
    setResetBannerVisible(true);
    window.setTimeout(() => setResetBannerVisible(false), 4500);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <TopNav
        activePage={activePage}
        onNavigate={handleNavigate}
        members={members}
        activeMember={activeMember}
        activeWallet={activeWallet}
        getWalletForMember={getWalletForMember}
        onSelectMember={selectMember}
        onRequestReset={() => setResetModalOpen(true)}
      />

      {resetBannerVisible && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
          <div
            role="status"
            data-testid="reset-confirmation-banner"
            className="bg-blue-50 border border-blue-200 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-sm text-slate-800"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                Demo data has been restored. All four members (Akshi, Rahul, Priya, Aman) are reset
                to their 10-credit starting state.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setResetBannerVisible(false)}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {activePage === 'overview' && (
          <LandingDashboard
            activeMember={activeMember}
            activeWallet={activeWallet}
            activeBookings={activeBookings}
            members={members}
            dataSource={dataSource}
            dbStatus={dbStatus}
            onRefreshDbConnection={refreshDbConnection}
            onSelectMember={selectMember}
            onRequestReset={() => setResetModalOpen(true)}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'marketplace' && (
          <MarketplaceView
            skills={skillOffers}
            activeMember={activeMember}
            activeWallet={activeWallet}
            onBookSession={bookSession}
            onViewSessions={() => handleNavigate('sessions')}
          />
        )}

        {activePage === 'wallet' && (
          <WalletView
            activeMember={activeMember}
            activeWallet={activeWallet}
            transactions={activeTransactions}
            onRequestReset={() => setResetModalOpen(true)}
          />
        )}

        {activePage === 'sessions' && (
          <SessionsView
            activeMember={activeMember}
            bookings={activeBookings}
            onCancelSession={cancelSession}
            onCompleteSession={completeSession}
            onRateSession={rateSession}
          />
        )}

        {activePage === 'mentor-desk' && (
          <MentorDeskView
            activeMember={activeMember}
            inquiries={activeInquiries}
            ratings={activeRatings}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-slate-50/70 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BrandMark className="w-6 h-6 shrink-0" />
            <span className="font-display text-sm font-semibold text-slate-900">
              SkillSwap
            </span>
            <span className="text-xs text-slate-500">· Teach One. Learn One.</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
            <button
              type="button"
              onClick={() => handleNavigate('overview')}
              className="hover:text-slate-900 transition-colors"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('marketplace')}
              className="hover:text-slate-900 transition-colors"
            >
              Marketplace
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('wallet')}
              className="hover:text-slate-900 transition-colors"
            >
              Credit Wallet
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('sessions')}
              className="hover:text-slate-900 transition-colors"
            >
              My Sessions
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('mentor-desk')}
              className="hover:text-slate-900 transition-colors"
            >
              Mentor Desk
            </button>
          </div>
        </div>
      </footer>

      <ResetDemoModal
        isOpen={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onConfirmReset={handleConfirmReset}
      />
    </div>
  );
}
