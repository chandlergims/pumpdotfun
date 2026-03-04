'use client';

import { CopySimple } from 'phosphor-react';
import { useState } from 'react';

export default function FeesPage() {
  const [copied, setCopied] = useState(false);
  const buyBackWallet = '52yupnZphgU8ScmYMqyhMQwnCYT7wdetHRNX5Bo7FUV1';

  const handleCopy = () => {
    navigator.clipboard.writeText(buyBackWallet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f5f6f8' }}>
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-2xl font-bold text-black mb-2">Fee Structure</h1>
        <p className="text-sm text-gray-500 mb-8">We're experimenting with different fee models to optimize value distribution</p>

        <div className="space-y-4">
          {/* Current - Active */}
          <div className="p-5 rounded-lg" style={{ backgroundColor: '#ffffff' }}>
            <div className="flex items-center gap-2 mb-4">
              <span className="px-2 py-1 text-xs font-bold rounded" style={{ backgroundColor: '#14F195', color: '#000' }}>
                CURRENT
              </span>
              <span className="text-sm text-gray-500">March 2026</span>
            </div>
            
            <h2 className="text-base font-bold text-black mb-3">2% Trading Tax</h2>
            
            <div className="space-y-2 mb-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Token Buyback</span>
                <span className="text-sm font-bold text-black">90%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Team</span>
                <span className="text-sm font-bold text-black">10%</span>
              </div>
            </div>

            <div className="pt-3 border-t" style={{ borderColor: '#f5f5f5' }}>
              <p className="text-xs text-gray-500 mb-2">PDA Buy Back Wallet</p>
              <div 
                className="flex items-center gap-2 p-2 rounded cursor-pointer transition-colors hover:bg-gray-50"
                style={{ backgroundColor: '#f5f5f5' }}
                onClick={handleCopy}
              >
                <code className="flex-1 text-xs font-mono text-black break-all">
                  {buyBackWallet}
                </code>
                <CopySimple size={16} weight="regular" className="text-gray-600 flex-shrink-0" />
              </div>
              {copied && (
                <p className="text-xs text-green-600 mt-1">✓ Copied!</p>
              )}
            </div>
          </div>

          {/* Coming Soon Sections */}
          <div className="p-5 rounded-lg" style={{ backgroundColor: '#ffffff', opacity: 0.7 }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="px-2 py-1 text-xs font-bold rounded" style={{ backgroundColor: '#e5e7eb', color: '#6b7280' }}>
                COMING SOON
              </span>
            </div>
            <h2 className="text-base font-bold text-gray-600 mb-2">Dynamic Fee Adjustment</h2>
            <p className="text-sm text-gray-500">
              Fees will adjust based on trading volume and market conditions
            </p>
          </div>

          <div className="p-5 rounded-lg" style={{ backgroundColor: '#ffffff', opacity: 0.7 }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="px-2 py-1 text-xs font-bold rounded" style={{ backgroundColor: '#e5e7eb', color: '#6b7280' }}>
                COMING SOON
              </span>
            </div>
            <h2 className="text-base font-bold text-gray-600 mb-2">Staking Rewards</h2>
            <p className="text-sm text-gray-500">
              Stake your tokens to earn a share of platform fees
            </p>
          </div>

          <div className="p-5 rounded-lg" style={{ backgroundColor: '#ffffff', opacity: 0.7 }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="px-2 py-1 text-xs font-bold rounded" style={{ backgroundColor: '#e5e7eb', color: '#6b7280' }}>
                COMING SOON
              </span>
            </div>
            <h2 className="text-base font-bold text-gray-600 mb-2">Volume-Based Discounts</h2>
            <p className="text-sm text-gray-500">
              High-volume traders will receive reduced fees
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
