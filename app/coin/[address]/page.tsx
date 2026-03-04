'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getCoinByAddress } from '@/lib/services/coinService';
import { Coin } from '@/types/coin';
import CoinHeader from '@/components/coin/CoinHeader';
import CoinStats from '@/components/coin/CoinStats';
import CoinChart from '@/components/coin/CoinChart';
import CoinDescription from '@/components/coin/CoinDescription';
import CoinFees from '@/components/coin/CoinFees';
import { GithubLogo, Star, GitCommit, Rocket, CopySimple } from 'phosphor-react';
import { usePrivy } from '@privy-io/react-auth';
import { useWallets } from '@privy-io/react-auth/solana';
import { Connection, PublicKey, Transaction } from '@solana/web3.js';
import bs58 from 'bs58';
import { getPoolsFeesByCreator } from '@/lib/services/meteoraService';

interface GitHubCommit {
  sha: string;
  commit: {
    message: string;
    author: {
      name: string;
      date: string;
    };
  };
  html_url: string;
}

interface GitHubRepo {
  name: string;
  full_name: string;
  description: string;
  stargazers_count: number;
  forks_count: number;
  html_url: string;
}

export default function CoinPage() {
  const params = useParams();
  const address = params.address as string;
  const { user, authenticated } = usePrivy();
  const [coin, setCoin] = useState<Coin | null>(null);
  const [loading, setLoading] = useState(true);
  const [commits, setCommits] = useState<GitHubCommit[]>([]);
  const [repoInfo, setRepoInfo] = useState<GitHubRepo | null>(null);
  const [totalFees, setTotalFees] = useState(0);
  const [loadingFees, setLoadingFees] = useState(false);
  const [claimingFees, setClaimingFees] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimSuccess, setClaimSuccess] = useState<string | null>(null);
  const [poolAddress, setPoolAddress] = useState<string | null>(null);

  const {wallets} = useWallets();
  const userWalletAddress = user?.wallet?.address;
  const isCreator = coin?.createdBy && userWalletAddress && coin.createdBy.toLowerCase() === userWalletAddress.toLowerCase();

  const handleClaimFees = async () => {
    if (!authenticated || !userWalletAddress) {
      setClaimError('Please connect your wallet first');
      return;
    }

    if (!isCreator) {
      setClaimError('You are not authorized to claim fees. Only the project creator can claim the prize pool.');
      return;
    }

    if (!poolAddress) {
      setClaimError('No pool found for this project');
      return;
    }

    setClaimingFees(true);
    setClaimError(null);
    setClaimSuccess(null);

    try {
      const response = await fetch('/api/claim-fees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pool: poolAddress,
          feeClaimer: userWalletAddress,
          payer: userWalletAddress,
          maxBaseAmount: '0',
          maxQuoteAmount: '0',
          receiver: null,
          tempWSolAcc: null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to claim fees');
      }

      if (!data.transaction) {
        throw new Error('No transaction returned from API');
      }

      if (!wallets || wallets.length === 0) {
        throw new Error('No Solana wallet connected!');
      }

      const wallet = wallets[0];
      const txBuffer = Buffer.from(data.transaction, 'base64');
      const transaction = Transaction.from(txBuffer);

      const connection = new Connection(
        process.env.NEXT_PUBLIC_SOLANA_RPC || 'https://api.mainnet-beta.solana.com',
        'confirmed'
      );

      const serialized = transaction.serialize({
        requireAllSignatures: false,
        verifySignatures: false,
      });

      const res = await wallet.signAndSendTransaction!({
        chain: 'solana:mainnet',
        transaction: new Uint8Array(serialized),
      });

      const sigBase58 = typeof res.signature === 'string' ? res.signature : bs58.encode(res.signature);

      await connection.confirmTransaction(sigBase58, 'confirmed');
      
      setClaimSuccess(`Fees claimed successfully! TX: ${sigBase58.slice(0, 8)}...`);
      // Reload fees after claiming
      setTimeout(() => window.location.reload(), 2000);
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setClaimingFees(false);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        const coinData = await getCoinByAddress(address);
        setCoin(coinData);

        // Fetch fees if creator exists
        if (coinData?.createdBy) {
          setLoadingFees(true);
          try {
            const creatorPubkey = new PublicKey(coinData.createdBy);
            const feesData = await getPoolsFeesByCreator(creatorPubkey);
            
            // Platform gets 100% of fees as partnerQuoteFee
            const totalQuoteFees = feesData.reduce((sum: number, fee: any) => {
              return sum + (fee.partnerQuoteFee?.toNumber() || 0);
            }, 0);
            
            // Save pool address for claiming
            if (feesData.length > 0) {
              setPoolAddress(feesData[0].poolAddress.toString());
            }
            
            // Convert lamports to SOL (1 SOL = 1e9 lamports)
            // Then multiply by SOL price (approximate $150 for now)
            const feesInSol = totalQuoteFees / 1e9;
            const feesInUsd = feesInSol * 150; // Replace with actual SOL price
            setTotalFees(feesInUsd);
          } catch (error) {
            console.error('Error fetching fees:', error);
          } finally {
            setLoadingFees(false);
          }
        }

        // Fetch GitHub data if repo exists
        if (coinData?.githubRepo) {
          try {
            const urlParts = coinData.githubRepo.replace('https://github.com/', '').split('/');
            if (urlParts.length >= 2) {
              const owner = urlParts[0];
              const repo = urlParts[1];

              const repoResponse = await fetch(`https://api.github.com/repos/${owner}/${repo}`);
              if (repoResponse.ok) {
                const repoData = await repoResponse.json();
                setRepoInfo(repoData);
              }

              const commitsResponse = await fetch(`https://api.github.com/repos/${owner}/${repo}/commits?per_page=10`);
              if (commitsResponse.ok) {
                const commitsData = await commitsResponse.json();
                setCommits(commitsData);
              }
            }
          } catch (error) {
            console.error('Error fetching GitHub data:', error);
          }
        }
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [address]);

  if (loading) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: '#f5f6f8' }}>
        <main className="mx-auto max-w-7xl px-6 py-8">
          <div className="text-center text-black">Loading...</div>
        </main>
      </div>
    );
  }

  if (!coin) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: '#f5f6f8' }}>
        <main className="mx-auto max-w-7xl px-6 py-8">
          <div className="text-center text-black">Coin not found</div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f5f6f8' }}>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-6">
          <CoinHeader
            image={coin.image}
            name={coin.name}
            ticker={coin.ticker}
            xLink={coin.xLink}
            telegramLink={coin.telegramLink}
            websiteLink={coin.websiteLink}
            contractAddress={coin.contractAddress}
          />
        </div>

        <div className="mb-6">
          <CoinStats
            marketCap={coin.marketCap || 0}
            volume24h={coin.volume24h || 0}
            holders={coin.holders || 0}
            priceChange24h={coin.priceChange24h || 0}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <CoinChart address={address} />
          </div>
          <div className="lg:col-span-1 space-y-6">
            <CoinDescription description={coin.description} />
            <CoinFees createdBy={coin.createdBy} />
          </div>
        </div>
      </main>
    </div>
  );
}
