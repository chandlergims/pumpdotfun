'use client';

import { usePrivy } from '@privy-io/react-auth';
import { useEffect, useState } from 'react';
import { getCoinsByCreator } from '@/lib/services/coinService';
import { CoinData } from '@/types/coin';
import Link from 'next/link';

export default function Profile() {
  const { user, authenticated } = usePrivy();
  const [coins, setCoins] = useState<CoinData[]>([]);
  const [loading, setLoading] = useState(true);
  
  const walletAddress = user?.wallet?.address;

  const shortenAddress = (address: string) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  useEffect(() => {
    const loadData = async () => {
      if (!walletAddress) {
        setLoading(false);
        return;
      }
      
      setLoading(true);
      try {
        const coinsData = await getCoinsByCreator(walletAddress);
        setCoins(coinsData);
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (authenticated && walletAddress) {
      loadData();
    } else if (authenticated && !walletAddress) {
      setLoading(true);
    } else {
      setLoading(false);
    }
  }, [authenticated, walletAddress]);

  const renderSkeleton = () => (
    <>
      {/* Table Header */}
      <div className="px-6 py-3">
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-8 text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Name
          </div>
          <div className="col-span-4 text-xs font-semibold text-gray-500 uppercase tracking-wide text-right">
            Market Cap
          </div>
        </div>
      </div>
      
      {/* Skeleton Rows */}
      <div className="space-y-0">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="px-6 py-4">
            <div className="grid grid-cols-12 gap-4 items-center">
              <div className="col-span-8 flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg animate-pulse" style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}></div>
                <div className="min-w-0 space-y-2">
                  <div className="h-3.5 w-16 rounded animate-pulse" style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}></div>
                  <div className="h-3 w-24 rounded animate-pulse" style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}></div>
                </div>
              </div>
              <div className="col-span-4 flex justify-end">
                <div className="h-3.5 w-20 rounded animate-pulse" style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );

  if (!authenticated) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: '#f5f6f8' }}>
        <main className="mx-auto max-w-5xl px-6 py-8">
          <div className="text-center py-20">
            <h1 className="text-2xl font-bold text-black mb-4">Please connect your wallet</h1>
            <p className="text-gray-500">You need to connect your wallet to view your profile.</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f5f6f8' }}>
      <main className="mx-auto max-w-5xl px-6 py-8">
        {/* Profile Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-black mb-2">Your Tokens</h1>
          <p className="text-sm text-gray-500 font-mono">{walletAddress}</p>
        </div>

        {/* Tokens Grid */}
        <div>
          {loading ? (
            <div className="text-center py-20">
              <p className="text-gray-500">Loading...</p>
            </div>
          ) : coins.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-gray-500">No tokens created yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {coins.map((coin) => (
                <Link
                  key={coin.id}
                  href={`/coin/${coin.contractAddress}`}
                  className="cursor-pointer transition-colors hover:opacity-80 rounded-lg"
                  style={{ backgroundColor: '#ffffff' }}
                >
                  <div className="p-4">
                    <div className="flex items-start gap-3">
                      <img 
                        src={coin.image} 
                        alt={coin.name}
                        className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="text-black font-bold text-sm mb-0.5">{coin.name}</h3>
                        <p className="text-gray-500 text-xs">${coin.ticker}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xs text-gray-500 mb-0.5">MCAP</p>
                        <p className="text-sm font-bold text-black">
                          ${(coin.marketCap || 0) >= 1000000 
                            ? `${((coin.marketCap || 0) / 1000000).toFixed(1)}M`
                            : `${((coin.marketCap || 0) / 1000).toFixed(1)}K`}
                        </p>
                      </div>
                    </div>
                    
                    {coin.description && (
                      <p className="text-xs text-gray-600 mt-2 line-clamp-2">{coin.description}</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
