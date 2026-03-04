'use client';

import { useState } from 'react';
import { usePrivy } from '@privy-io/react-auth';
import { useWallets } from '@privy-io/react-auth/solana';
import { useConnection } from '@solana/wallet-adapter-react';
import { prepareCoinCreation } from '@/lib/services/mintService';
import { createCoinOnMeteora } from '@/lib/services/meteoraService';
import { saveCoin } from '@/lib/services/coinService';
import { PublicKey } from '@solana/web3.js';
import bs58 from 'bs58';
import { CaretDown, Gear } from 'phosphor-react';

export default function CreateCoin() {
  const { authenticated, login } = usePrivy();
  const { wallets } = useWallets();
  const { connection } = useConnection();
  const [formData, setFormData] = useState({
    name: '',
    ticker: '',
    description: '',
    initialBuyAmount: '',
    xLink: '',
    websiteLink: '',
    telegramLink: '',
    image: null as File | null,
  });

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [showOptionalFields, setShowOptionalFields] = useState(true);
  const [errors, setErrors] = useState<{[key: string]: string}>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    if (name === 'initialBuyAmount') {
      const numValue = parseFloat(value);
      if (value !== '' && (numValue < 0.1 || numValue > 5)) {
        return;
      }
    }
    
    if (name === 'name' && value.length > 32) return;
    if (name === 'ticker' && value.length > 10) return;
    if (name === 'description' && value.length > 100) return;
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFormData(prev => ({
        ...prev,
        image: file
      }));
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!authenticated) {
      login();
      return;
    }
    
    const newErrors: {[key: string]: string} = {};
    
    if (!formData.image) newErrors.image = 'Please upload an image';
    if (!formData.name.trim()) newErrors.name = 'Please enter a name';
    if (!formData.ticker.trim()) newErrors.ticker = 'Please enter a symbol';
    if (!formData.description.trim()) newErrors.description = 'Please enter a description';
    
    setErrors(newErrors);
    
    if (Object.keys(newErrors).length > 0) return;
    
    if (!formData.image) return;

    try {
      setIsCreating(true);
      
      const { mintKeypair, imageUrl, metadataUrl } = await prepareCoinCreation({
        imageFile: formData.image,
        name: formData.name,
        ticker: formData.ticker,
        description: formData.description,
        xLink: formData.xLink,
        websiteLink: formData.websiteLink,
        telegramLink: formData.telegramLink,
      });
      
      if (!wallets || wallets.length === 0) {
        throw new Error('No Solana wallet connected!');
      }
      
      const wallet = wallets[0];
      const walletPublicKey = new PublicKey(wallet.address);
      
      const meteoraResult = await createCoinOnMeteora({
        name: formData.name,
        ticker: formData.ticker,
        description: formData.description,
        imageUrl: metadataUrl,
        initialBuyAmount: formData.initialBuyAmount ? parseFloat(formData.initialBuyAmount) : undefined,
        walletPublicKey: walletPublicKey,
        baseMintKeypair: mintKeypair,
      });

      if (!meteoraResult.success || !meteoraResult.transactions) {
        throw new Error(meteoraResult.error || 'Failed to get Meteora transactions');
      }

      const validTransactions = meteoraResult.transactions.filter((tx) => tx);
      
      console.log('🚀 Signing', validTransactions.length, 'transactions (one at a time, via Privy)');

      const results: { signature: string }[] = [];

      for (let i = 0; i < validTransactions.length; i++) {
        const tx = validTransactions[i];
        console.log(`Signing transaction ${i + 1}/${validTransactions.length}`);

        const serialized = tx.serialize({
          requireAllSignatures: false,
          verifySignatures: false,
        });

        const res = await wallet.signAndSendTransaction!({
          chain: 'solana:mainnet',
          transaction: new Uint8Array(serialized),
        });

        const sigBase58 =
          typeof res.signature === 'string'
            ? res.signature
            : bs58.encode(res.signature);

        await connection.confirmTransaction(sigBase58, 'confirmed');
        results.push({ signature: sigBase58 });

        console.log(`Transaction ${i + 1} confirmed:`, sigBase58);
      }

      console.log('✅ All transactions confirmed!');

      await saveCoin({
        name: formData.name,
        ticker: formData.ticker,
        description: formData.description,
        image: imageUrl,
        initialBuyAmount: formData.initialBuyAmount,
        xLink: formData.xLink,
        websiteLink: formData.websiteLink,
        telegramLink: formData.telegramLink,
        contractAddress: meteoraResult.contractAddress!,
        createdBy: wallet.address,
        ipfsMetadata: metadataUrl,
        verified: false,
        marketCap: 0,
        holders: 0,
        volume24h: 0,
        priceChange24h: 0,
      }, 'active');
      
      window.location.href = `/coin/${meteoraResult.contractAddress}`;

    } catch (error) {
      console.error('❌ Error:', error);
      setIsCreating(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#ffffff' }}>
      <main className="mx-auto max-w-lg px-6 py-8">
        <form onSubmit={handleFormSubmit} noValidate className="space-y-5">
          {/* Image Upload */}
          <div className="flex flex-col items-center">
            <label className="cursor-pointer block">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  handleImageChange(e);
                  if (e.target.files && e.target.files[0]) {
                    setErrors(prev => ({ ...prev, image: '' }));
                  }
                }}
                className="hidden"
              />
              <div className={`w-28 h-28 border-2 border-dashed flex flex-col items-center justify-center transition-colors overflow-hidden`} style={{ backgroundColor: '#f5f5f5', borderColor: errors.image ? '#ef4444' : '#e5e5e5' }}>
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center">
                    <svg className="w-7 h-7 text-gray-400 mx-auto mb-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p className="text-xs font-medium text-gray-500">Image <span className="text-red-500">*</span></p>
                  </div>
                )}
               </div>
            </label>
            {errors.image && (
              <p className="text-xs text-red-400 mt-1">{errors.image}</p>
            )}
          </div>

          {/* Name and Ticker */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-600 mb-2">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={(e) => {
                  handleChange(e);
                  setErrors(prev => ({ ...prev, name: '' }));
                }}
                placeholder="My Token"
                maxLength={32}
                autoComplete="off"
                className="w-full px-4 py-2.5 text-black placeholder-gray-400 focus:outline-none transition-all text-sm"
                style={{ 
                  backgroundColor: '#f5f5f5',
                  border: errors.name ? '1px solid #ef4444' : '1px solid #e5e5e5'
                }}
              />
              {errors.name && (
                <p className="text-xs text-red-400 mt-1">{errors.name}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-600 mb-2">
                Symbol <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">$</span>
                <input
                  type="text"
                  name="ticker"
                  value={formData.ticker}
                  onChange={(e) => {
                    handleChange(e);
                    setErrors(prev => ({ ...prev, ticker: '' }));
                  }}
                  placeholder="TOKEN"
                  maxLength={10}
                  autoComplete="off"
                  className="w-full pl-7 pr-4 py-2.5 text-black placeholder-gray-400 focus:outline-none transition-all text-sm"
                  style={{ 
                    backgroundColor: '#f5f5f5',
                    border: errors.ticker ? '1px solid #ef4444' : '1px solid #e5e5e5'
                  }}
                />
              </div>
              {errors.ticker && (
                <p className="text-xs text-red-400 mt-1">{errors.ticker}</p>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-bold text-gray-600 mb-2">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={(e) => {
                handleChange(e);
                setErrors(prev => ({ ...prev, description: '' }));
              }}
              placeholder="Describe your project"
              maxLength={100}
              rows={3}
              className="w-full px-4 py-2.5 text-black placeholder-gray-400 focus:outline-none transition-all resize-none text-sm leading-relaxed"
              style={{ 
                backgroundColor: '#f5f5f5',
                border: errors.description ? '1px solid #ef4444' : '1px solid #e5e5e5'
              }}
            />
            {errors.description && (
              <p className="text-xs text-red-400 mt-1">{errors.description}</p>
            )}
          </div>

          {/* Advanced Options */}
          <button
            type="button"
            onClick={() => setShowOptionalFields(!showOptionalFields)}
            className="w-full text-sm text-gray-400 cursor-pointer flex items-center gap-2 hover:text-gray-300 transition-colors py-1"
          >
            <Gear size={16} weight="bold" />
            <span className="font-bold">Advanced Options</span>
            <span className="text-xs font-normal">(optional)</span>
            <CaretDown 
              size={14} 
              weight="bold"
              className={`ml-auto transition-transform ${showOptionalFields ? 'rotate-180' : ''}`}
            />
          </button>

          {showOptionalFields && (
            <div className="space-y-4">
              {/* Initial Buy Amount */}
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1.5">Initial Buy (Optional)</label>
                <div className="relative">
                  <input
                    type="number"
                    name="initialBuyAmount"
                    value={formData.initialBuyAmount}
                    onChange={handleChange}
                    placeholder="0.00"
                    min="0.1"
                    max="5"
                    step="0.1"
                    autoComplete="off"
                    className="w-full px-3 py-2 pr-12 text-black placeholder-gray-400 focus:outline-none text-sm"
                    style={{ backgroundColor: '#f5f5f5', border: '1px solid #e5e5e5' }}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                    SOL
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Tip: Buying a small amount helps protect from snipers
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1.5">X / Twitter</label>
                <input
                  type="url"
                  name="xLink"
                  value={formData.xLink}
                  onChange={handleChange}
                  placeholder="https://x.com/yourproject"
                  className="w-full px-3 py-2 text-black placeholder-gray-400 focus:outline-none text-sm"
                  style={{ backgroundColor: '#f5f5f5', border: '1px solid #e5e5e5' }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1.5">Website</label>
                <input
                  type="url"
                  name="websiteLink"
                  value={formData.websiteLink}
                  onChange={handleChange}
                  placeholder="https://yourproject.com"
                  className="w-full px-3 py-2 text-black placeholder-gray-400 focus:outline-none text-sm"
                  style={{ backgroundColor: '#f5f5f5', border: '1px solid #e5e5e5' }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1.5">Telegram</label>
                <input
                  type="url"
                  name="telegramLink"
                  value={formData.telegramLink}
                  onChange={handleChange}
                  placeholder="https://t.me/yourproject"
                  className="w-full px-3 py-2 text-black placeholder-gray-400 focus:outline-none text-sm"
                  style={{ backgroundColor: '#f5f5f5', border: '1px solid #e5e5e5' }}
                />
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isCreating}
            className="w-full py-3 text-black font-bold transition-all hover:opacity-90 cursor-pointer text-sm mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ backgroundColor: '#14F195' }}
          >
            {isCreating ? 'Creating...' : (authenticated ? 'Create' : 'Sign In to Create')}
          </button>
        </form>
      </main>
    </div>
  );
}
