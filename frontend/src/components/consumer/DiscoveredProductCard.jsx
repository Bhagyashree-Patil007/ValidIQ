import { useState } from 'react';
import { ArrowRight, ImageOff } from 'lucide-react';
import Badge from '../common/Badge.jsx';
import Button from '../common/Button.jsx';
import Card from '../common/Card.jsx';
import { getProductImageUrl } from '../../services/productService.js';
import { formatCurrency } from '../../utils/formatters.js';

export default function DiscoveredProductCard({ product }) {
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const imageUrl = product.image ? getProductImageUrl(product.image) : '';

  return (
    <Card hover className="flex h-full flex-col overflow-hidden">
      {imageUrl && !imageUnavailable ? (
        <img
          src={imageUrl}
          alt={product.title}
          className="h-48 w-full bg-slate-100 object-cover"
          loading="lazy"
          onError={() => setImageUnavailable(true)}
        />
      ) : (
        <div className="flex h-48 items-center justify-center bg-slate-100 text-slate-400">
          <ImageOff className="h-8 w-8" aria-hidden="true" />
          <span className="sr-only">No product image available</span>
        </div>
      )}

      <div className="flex flex-1 flex-col p-5">
        <Badge tone="indigo" className="self-start">
          {product.category}
        </Badge>
        <h3 className="mt-3 line-clamp-2 text-lg font-semibold text-slate-900">
          {product.title}
        </h3>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
          {product.description}
        </p>
        <div className="mt-5 flex items-center justify-between gap-3">
          <p className="text-base font-bold text-indigo-700">
            {formatCurrency(product.expectedPrice)}
          </p>
          <Button
            to={`/consumer/products/${product._id}`}
            variant="secondary"
            size="sm"
            aria-label={`View details for ${product.title}`}
          >
            Details
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
