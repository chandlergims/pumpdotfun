interface CoinDescriptionProps {
  description: string;
}

export default function CoinDescription({ description }: CoinDescriptionProps) {
  return (
    <div className="p-4 rounded-lg" style={{ backgroundColor: '#ffffff' }}>
      <h3 className="text-sm font-semibold text-black mb-2">Description</h3>
      <p className="text-sm text-gray-600 leading-relaxed break-words">
        {description}
      </p>
    </div>
  );
}
