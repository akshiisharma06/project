import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Coins, Info, Lock, RotateCcw } from 'lucide-react';
import { DemoMember, WalletRecord, WalletTransaction } from '../types';

interface WalletViewProps {
  activeMember: DemoMember;
  activeWallet: WalletRecord;
  transactions: WalletTransaction[];
  onRequestReset: () => void;
}

export const WalletView: React.FC<WalletViewProps> = ({
  activeMember,
  activeWallet,
  transactions,
  onRequestReset,
}) => {
  const [filterType, setFilterType] = useState<'All' | 'Earned' | 'Spent'>('All');

  const memberEntries = useMemo(() => {
    return transactions.filter((item) => {
      if (filterType === 'All') return true;
      if (filterType === 'Earned') return item.amount > 0;
      return item.amount < 0;
    });
  }, [transactions, filterType]);

  return (
    <div className="py-8 space-y-8 pb-16">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-blue-700">
            Member Credit Ledger · {activeMember.fullName} ({activeMember.department})
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Credit Wallet
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Isolated wallet record and ledger for {activeMember.name}. Every demo member starts
            with 10 credits saved in browser storage.
          </p>
        </div>

        <button
          type="button"
          onClick={onRequestReset}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>Reset Demo Data</span>
        </button>
      </div>

      {/* Wallet Derivation Info */}
      <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
        <div className="text-sm text-slate-700">
          <span className="font-semibold text-slate-900">Derived Credit Balance:</span>{' '}
          Each member&apos;s available balance is derived from their {activeWallet.startingBalance}-credit starting allocation plus all recorded booking deductions, cancellation refunds, and completed mentoring earnings.
        </div>
      </div>

      {/* Fintech Balance Summary Strip */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Primary Balance Card */}
        <div className="md:col-span-5 bg-gradient-to-br from-blue-600 to-violet-700 text-white rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-blue-100">Available Balance</span>
            <Coins className="w-5 h-5 text-blue-100 shrink-0" />
          </div>
          <div className="my-5">
            <p
              data-testid="wallet-balance-value"
              className="font-display text-4xl font-bold tracking-tight tabular-nums"
            >
              {activeWallet.balance} Credits
            </p>
            <p className="text-xs text-blue-100 mt-1.5 font-mono tabular-nums">
              Member ID: {activeMember.id} · {activeMember.department}
            </p>
          </div>
          <div className="pt-4 border-t border-white/15 flex items-center justify-between text-xs text-blue-50">
            <span>Starting Allocation: {activeWallet.startingBalance} CR</span>
            <span className="font-mono">Persisted</span>
          </div>
        </div>

        {/* Secondary Balance Metrics */}
        <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Session Earnings</span>
              <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-4">
              <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                +{activeWallet.totalEarned} CR
              </p>
              <p className="text-xs text-slate-500 mt-1">From teaching sessions</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Session Spending</span>
              <ArrowUpRight className="w-4 h-4 text-slate-600" />
            </div>
            <div className="mt-4">
              <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                -{activeWallet.totalSpent} CR
              </p>
              <p className="text-xs text-slate-500 mt-1">On peer learning</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Pending Hold</span>
              <Lock className="w-4 h-4 text-violet-600" />
            </div>
            <div className="mt-4">
              <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                {activeWallet.pendingEscrow} CR
              </p>
              <p className="text-xs text-slate-500 mt-1">Escrow foundation ready</p>
            </div>
          </div>
        </div>
      </section>

      {/* Transaction Ledger Table */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Credit Activity Ledger
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Separate transaction ledger for {activeMember.fullName}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter credit ledger"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 self-start sm:self-auto"
          >
            {(['All', 'Earned', 'Spent'] as const).map((tab) => {
              const isActive = filterType === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setFilterType(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-sm font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {memberEntries.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No {filterType === 'All' ? '' : filterType.toLowerCase()} transactions recorded yet for{' '}
            {activeMember.name}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold text-slate-500 bg-slate-50/70">
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-6">Activity</th>
                  <th className="py-3 px-6">Counterparty</th>
                  <th className="py-3 px-6">Category</th>
                  <th className="py-3 px-6 text-right">Credits</th>
                  <th className="py-3 px-6 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {memberEntries.map((entry) => {
                  const isPositive = entry.amount > 0;
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-6 text-xs font-mono text-slate-500 whitespace-nowrap tabular-nums">
                        {entry.dateLabel}
                      </td>
                      <td className="py-3.5 px-6 font-medium text-slate-900">
                        <div className="flex items-center gap-2">
                          {isPositive ? (
                            <ArrowDownLeft className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                          <span>{entry.description}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-6 text-xs text-slate-600 whitespace-nowrap">
                        {entry.counterparty}
                      </td>
                      <td className="py-3.5 px-6 text-xs text-slate-600 whitespace-nowrap">
                        {entry.category}
                      </td>
                      <td
                        className={`py-3.5 px-6 text-right font-mono font-semibold whitespace-nowrap tabular-nums ${
                          isPositive ? 'text-emerald-700' : 'text-slate-800'
                        }`}
                      >
                        {isPositive ? `+${entry.amount}` : entry.amount} CR
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {entry.balanceAfter} CR
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
