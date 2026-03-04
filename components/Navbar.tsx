'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { usePrivy } from '@privy-io/react-auth';
import { useWallets } from '@privy-io/react-auth';
import { useState, useEffect } from 'react';
import { SignOut, UserCircle, MagnifyingGlass } from 'phosphor-react';
import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getAllCoins } from '@/lib/services/coinService';
import { CoinData } from '@/types/coin';

const connection = new Connection(
  process.env.NEXT_PUBLIC_SOLANA_RPC || 'https://api.mainnet-beta.solana.com',
  'confirmed'
);

export default function Navbar() {
  const pathname = usePathname();
  const { ready, authenticated, login, logout, user } = usePrivy();
  const { wallets } = useWallets();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [balance, setBalance] = useState<number | null>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CoinData[]>([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [coins, setCoins] = useState<CoinData[]>([]);
  
  const walletAddress = user?.wallet?.address;
  
  const shortenAddress = (address: string) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };
  
  useEffect(() => {
    const loadCoins = async () => {
      try {
        const coinsData = await getAllCoins();
        setCoins(coinsData);
      } catch (error) {
        console.error('Error loading coins:', error);
      }
    };
    loadCoins();
  }, []);
  
  useEffect(() => {
    if (!walletAddress) return;
    
    const fetchBalance = async () => {
      try {
        const pubkey = new PublicKey(walletAddress);
        const lamports = await connection.getBalance(pubkey);
        setBalance(lamports / LAMPORTS_PER_SOL);
      } catch (error) {
        console.error('Error fetching balance:', error);
        setBalance(null);
      }
    };
    
    fetchBalance();
    const interval = setInterval(fetchBalance, 30000);
    return () => clearInterval(interval);
  }, [walletAddress]);
  
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    
    if (value.trim()) {
      const filtered = coins
        .filter(coin => coin.status === 'active' && coin.contractAddress)
        .filter(coin => 
          coin.name.toLowerCase().includes(value.toLowerCase()) ||
          coin.ticker.toLowerCase().includes(value.toLowerCase()) ||
          coin.contractAddress?.toLowerCase().includes(value.toLowerCase())
        )
        .slice(0, 5);
      
      setSearchResults(filtered);
      setShowSearchDropdown(filtered.length > 0);
    } else {
      setSearchResults([]);
      setShowSearchDropdown(false);
    }
  };
  
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      const exactMatch = searchResults.find(coin => 
        coin.contractAddress?.toLowerCase() === searchQuery.toLowerCase()
      );
      if (exactMatch && exactMatch.contractAddress) {
        window.location.href = `/coin/${exactMatch.contractAddress}`;
      } else if (searchResults.length > 0 && searchResults[0].contractAddress) {
        window.location.href = `/coin/${searchResults[0].contractAddress}`;
      } else {
        window.location.href = `/coin/${searchQuery.trim()}`;
      }
    }
  };
  
  return (
    <nav className="w-full border-b sticky top-0 z-50" style={{ backgroundColor: '#ffffff', borderColor: '#e5e5e5' }}>
      <div className="px-6">
        <div className="flex h-14 items-center justify-center relative">
          {/* Left - Logo and Nav Links (absolute) */}
          <div className="absolute left-6 flex items-center gap-6">
            <Link href="/" className="flex items-center">
              <img src="/Untitled design - 2026-03-03T190738.381.png" alt="Friens" className="h-8" />
            </Link>
            <Link
              href="/"
              className={`text-sm font-bold transition-colors antialiased ${
                pathname === '/' ? 'text-black' : 'text-gray-500 hover:text-black'
              }`}
            >
              Discover
            </Link>
            <Link
              href="/create"
              className={`text-sm font-bold transition-colors antialiased ${
                pathname === '/create' ? 'text-black' : 'text-gray-500 hover:text-black'
              }`}
            >
              Create
            </Link>
            <Link
              href="/fees"
              className={`text-sm font-bold transition-colors antialiased ${
                pathname === '/fees' ? 'text-black' : 'text-gray-500 hover:text-black'
              }`}
            >
              Fees
            </Link>
          </div>

          {/* Center - Search */}
          <div className="w-80">
            <form onSubmit={handleSearch} className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                onFocus={() => searchResults.length > 0 && setShowSearchDropdown(true)}
                onBlur={() => setTimeout(() => setShowSearchDropdown(false), 200)}
                placeholder="Search..."
                className="w-full pl-10 pr-4 py-2 text-sm focus:outline-none text-black placeholder-gray-400 rounded-full"
                style={{ backgroundColor: '#f5f5f5', border: '1px solid #e5e5e5' }}
              />
              <MagnifyingGlass size={16} weight="regular" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              
              {/* Search Dropdown */}
              {showSearchDropdown && searchResults.length > 0 && (
                <div 
                  className="absolute top-full left-0 right-0 mt-2 rounded-lg overflow-hidden z-50"
                  style={{ backgroundColor: '#ffffff', border: '1px solid #e5e5e5' }}
                >
                  {searchResults.map((coin) => (
                    <button
                      key={coin.id}
                      type="button"
                      onClick={() => coin.contractAddress && (window.location.href = `/coin/${coin.contractAddress}`)}
                      className="w-full px-3 py-2 flex items-center gap-2 transition-colors cursor-pointer text-left"
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <img 
                        src={coin.image} 
                        alt={coin.name}
                        className="w-8 h-8 rounded-lg object-cover flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-black truncate">{coin.name}</div>
                        <div className="text-xs text-gray-500 truncate">{coin.ticker}</div>
                      </div>
                      <div className="text-xs font-bold text-black">
                        ${(coin.marketCap || 0) >= 1000000 
                          ? `${((coin.marketCap || 0) / 1000000).toFixed(1)}M`
                          : `${((coin.marketCap || 0) / 1000).toFixed(1)}K`}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </form>
          </div>

          {/* Right Side - Auth (absolute) */}
          <div className="absolute right-6 flex items-center gap-4">
            {!ready ? (
              <div className="w-20 h-8 bg-gray-200 rounded animate-pulse"></div>
            ) : authenticated ? (
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="px-3 py-1.5 text-sm cursor-pointer transition-opacity hover:opacity-90 rounded-md flex items-center gap-2"
                  style={{ backgroundColor: '#f5f5f5', color: '#000', fontWeight: 500 }}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#14F195' }}></span>
                  {walletAddress && shortenAddress(walletAddress)}
                </button>
                
                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-40 overflow-hidden z-50 rounded-lg" style={{ backgroundColor: '#ffffff', border: '1px solid #e5e5e5' }}>
                    <div className="px-3 py-2 border-b" style={{ borderColor: '#e5e5e5' }}>
                      <p className="text-xs text-black">{`${(balance || 0).toFixed(2)} SOL`}</p>
                      <p className="text-xs text-gray-500">{walletAddress && shortenAddress(walletAddress)}</p>
                    </div>
                    <Link
                      href="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="px-3 py-2 flex items-center gap-1.5 cursor-pointer transition-colors hover:bg-gray-50 border-b"
                      style={{ borderColor: '#e5e5e5' }}
                    >
                      <UserCircle size={14} weight="regular" className="text-gray-500" />
                      <p className="text-xs text-black">Profile</p>
                    </Link>
                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-1.5 px-3 py-2 text-left text-xs text-red-600 cursor-pointer transition-colors hover:bg-gray-50"
                    >
                      <SignOut size={14} weight="regular" />
                      Disconnect
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={login}
                className="px-4 py-2 text-sm cursor-pointer transition-all select-none rounded-full"
                style={{ backgroundColor: '#e5e7eb', color: '#000000', fontWeight: 500 }}
              >
                Connect
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
