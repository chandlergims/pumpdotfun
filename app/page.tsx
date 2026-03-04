'use client';

import { useEffect, useState } from 'react';
import { getAllCoins } from '@/lib/services/coinService';
import { CoinData } from '@/types/coin';
import { Globe, ChartLineUp, Lightning, MagnifyingGlass, Rocket, Crown, Question } from 'phosphor-react';
import Link from 'next/link';

type SortOption = 'marketCap' | 'new';

export default function Home() {
  const [coins, setCoins] = useState<CoinData[]>([]);
  const [sortBy, setSortBy] = useState<SortOption>('marketCap');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [searchResults, setSearchResults] = useState<CoinData[]>([]);
  const [showKingTooltip, setShowKingTooltip] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const coinsData = await getAllCoins();
        setCoins(coinsData);
      } catch (error) {
        console.error('Error loading data:', error);
      }
    };

    loadData();
  }, []);

  // Calculate stats
  const totalVolume = coins.reduce((acc, coin) => acc + (coin.marketCap || 0), 0);
  const totalHolders = coins.reduce((acc, coin) => acc + (coin.holders || 0), 0);
  const listedSites = coins.filter(c => c.status === 'active').length;

  // Filter and sort coins - optimized with top 50 limit
  const filteredCoins = [...coins]
    .filter(coin => {
      // Filter by active status
      if (coin.status !== 'active') return false;
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'marketCap':
          // Sort by market cap descending
          return (b.marketCap || 0) - (a.marketCap || 0);
        case 'new':
          // Sort by creation time descending (most recent first)
          return (b.createdAt || 0) - (a.createdAt || 0);
        default:
          return 0;
      }
    })
    .slice(0, 50); // Limit to top 50 for performance

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // If exact match in search results, go to it
      const exactMatch = searchResults.find(coin => 
        coin.contractAddress?.toLowerCase() === searchQuery.toLowerCase()
      );
      if (exactMatch && exactMatch.contractAddress) {
        window.location.href = `/coin/${exactMatch.contractAddress}`;
      } else if (searchResults.length > 0 && searchResults[0].contractAddress) {
        // Go to first result
        window.location.href = `/coin/${searchResults[0].contractAddress}`;
      } else {
        // Try as contract address
        window.location.href = `/coin/${searchQuery.trim()}`;
      }
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    
    if (value.trim()) {
      // Filter coins by name, ticker, or contract address
      const filtered = coins
        .filter(coin => coin.status === 'active' && coin.contractAddress)
        .filter(coin => 
          coin.name.toLowerCase().includes(value.toLowerCase()) ||
          coin.ticker.toLowerCase().includes(value.toLowerCase()) ||
          coin.contractAddress?.toLowerCase().includes(value.toLowerCase())
        )
        .slice(0, 5); // Show max 5 results
      
      setSearchResults(filtered);
      setShowSearchDropdown(filtered.length > 0);
    } else {
      setSearchResults([]);
      setShowSearchDropdown(false);
    }
  };

  const handleSelectResult = (contractAddress: string) => {
    window.location.href = `/coin/${contractAddress}`;
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f5f6f8' }}>
      <main className="w-full">
        {/* Coins Section */}
        <div id="coins-section" className="pt-16 pb-12">
          <div className="max-w-7xl mx-auto px-6">
            {/* King of the Hill Featured Section */}
            {coins.length > 0 && (() => {
              const kingCoin = [...coins]
                .filter(c => c.status === 'active')
                .sort((a, b) => (b.marketCap || 0) - (a.marketCap || 0))[0];
              
              return kingCoin ? (
                <div className="mb-6">
                  <div 
                    className="cursor-pointer transition-all hover:opacity-90 rounded-lg p-4"
                    onClick={() => window.location.href = `/coin/${kingCoin.contractAddress}`}
                    style={{ backgroundColor: '#ffffff' }}
                  >
                    <div className="flex items-center gap-3">
                      <Crown size={24} weight="fill" style={{ color: '#14F195' }} />
                      <img 
                        src={kingCoin.image} 
                        alt={kingCoin.name}
                        className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1 mb-0.5 relative">
                          <p className="text-xs text-gray-500">King of the Hill</p>
                          <div 
                            className="relative"
                            onMouseEnter={() => setShowKingTooltip(true)}
                            onMouseLeave={() => setShowKingTooltip(false)}
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowKingTooltip(!showKingTooltip);
                            }}
                          >
                            <Question size={14} weight="fill" className="text-gray-400 cursor-help" />
                            {showKingTooltip && (
                              <div 
                                className="absolute left-0 top-6 z-50 p-2 rounded text-xs whitespace-nowrap"
                                style={{ backgroundColor: '#000000', color: '#ffffff', minWidth: '200px' }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                Tokens with the highest volume receive 100% of creator fee buybacks
                              </div>
                            )}
                          </div>
                        </div>
                        <h3 className="text-base font-bold text-black truncate">{kingCoin.name}</h3>
                        <p className="text-xs text-gray-600">${kingCoin.ticker}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xs text-gray-500 mb-0.5">Market Cap</p>
                        <p className="text-base font-bold" style={{ color: '#14F195' }}>
                          ${(kingCoin.marketCap || 0) >= 1000000 
                            ? `${((kingCoin.marketCap || 0) / 1000000).toFixed(2)}M`
                            : `${((kingCoin.marketCap || 0) / 1000).toFixed(2)}K`}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null;
            })()}

            {/* Filter Tabs */}
            <div className="flex items-center gap-2 mb-6">
              <button
                onClick={() => setSortBy('marketCap')}
                className="px-4 py-2 text-sm cursor-pointer transition-all select-none rounded-full"
                style={{
                  backgroundColor: sortBy === 'marketCap' ? '#000000' : '#e5e7eb',
                  color: sortBy === 'marketCap' ? '#ffffff' : '#6b7280',
                  fontWeight: 500,
                }}
                onMouseDown={(e) => e.preventDefault()}
              >
                Market cap
              </button>
              <button
                onClick={() => setSortBy('new')}
                className="px-4 py-2 text-sm cursor-pointer transition-all select-none rounded-full"
                style={{
                  backgroundColor: sortBy === 'new' ? '#000000' : '#e5e7eb',
                  color: sortBy === 'new' ? '#ffffff' : '#6b7280',
                  fontWeight: 500,
                }}
                onMouseDown={(e) => e.preventDefault()}
              >
                New
              </button>
            </div>

            {/* Coins List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Real coins */}
              {filteredCoins.map((coin) => (
                <div 
                  key={coin.id}
                  className="cursor-pointer transition-colors hover:opacity-80 rounded-lg"
                  onClick={() => window.location.href = `/coin/${coin.contractAddress}`}
                  style={{ backgroundColor: '#ffffff' }}
                >
                  <div className="p-4 h-full flex flex-col">
                    <div className="flex items-start gap-3">
                      <img 
                        src={coin.image} 
                        alt={coin.name}
                        className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="text-black font-bold text-sm mb-0.5">{coin.name}</h3>
                        <p className="text-gray-500 text-xs">${coin.ticker} • {coin.createdBy ? `${coin.createdBy.slice(0, 4)}...${coin.createdBy.slice(-4)}` : 'Anonymous'}</p>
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
                    
                    <div className="mt-2 h-10">
                      {coin.description && (
                        <p className="text-xs text-gray-600 line-clamp-2">{coin.description}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
