import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import Input from '../common/Input.jsx';
import Button from '../common/Button.jsx';
import Alert from '../common/Alert.jsx';
import { PRODUCT_CATEGORIES } from '../../utils/constants.js';
import { formatCurrency } from '../../utils/formatters.js';
import { getProductImageUrl } from '../../services/productService.js';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
};
const PRICE_PATTERN = /^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/;

function validateImageFile(file) {
  const extension = file.name.includes('.')
    ? file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
    : '';
  const allowedExtensions = ALLOWED_IMAGE_TYPES[file.type] || [];

  if (!allowedExtensions.includes(extension)) {
    return 'Use a JPEG, PNG, or WebP image.';
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image must be 2 MB or smaller.';
  }

  return '';
}

function validateFields({ title, description, category, expectedPrice }) {
  const errors = {};
  const trimmedTitle = title.trim();
  const trimmedDescription = description.trim();
  const trimmedPrice = expectedPrice.trim();

  if (!trimmedTitle) {
    errors.title = 'Product title is required.';
  } else if (trimmedTitle.length < 3) {
    errors.title = 'Product title must be at least 3 characters long.';
  } else if (trimmedTitle.length > 120) {
    errors.title = 'Product title cannot exceed 120 characters.';
  }

  if (!trimmedDescription) {
    errors.description = 'Product description is required.';
  } else if (trimmedDescription.length < 20) {
    errors.description = 'Product description must be at least 20 characters long.';
  } else if (trimmedDescription.length > 2000) {
    errors.description = 'Product description cannot exceed 2000 characters.';
  }

  if (!category) {
    errors.category = 'Product category is required.';
  } else if (!PRODUCT_CATEGORIES.includes(category)) {
    errors.category = 'Please select a valid product category.';
  }

  if (!trimmedPrice) {
    errors.expectedPrice = 'Expected launch price is required.';
  } else if (trimmedPrice.startsWith('-')) {
    errors.expectedPrice = 'Expected launch price cannot be negative.';
  } else if (!PRICE_PATTERN.test(trimmedPrice) || Number(trimmedPrice) > 1000000000) {
    errors.expectedPrice =
      'Enter zero or a positive price with up to 2 decimal places.';
  }

  return errors;
}

export default function ProductForm({
  initialProduct = null,
  submitLabel = 'Save product',
  submitting = false,
  apiError = '',
  onSubmit,
  onCancel,
}) {
  const [title, setTitle] = useState(initialProduct?.title || '');
  const [description, setDescription] = useState(initialProduct?.description || '');
  const [category, setCategory] = useState(initialProduct?.category || '');
  const [expectedPrice, setExpectedPrice] = useState(
    initialProduct?.expectedPrice === 0 || initialProduct?.expectedPrice
      ? Number(initialProduct.expectedPrice).toFixed(2)
      : ''
  );
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [errors, setErrors] = useState({});
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl('');
      return undefined;
    }

    const objectUrl = URL.createObjectURL(imageFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  const existingImageUrl = initialProduct?.image
    ? getProductImageUrl(initialProduct.image)
    : '';
  const shownImage = previewUrl || existingImageUrl;
  const formattedPrice =
    expectedPrice.trim() && PRICE_PATTERN.test(expectedPrice.trim())
      ? formatCurrency(expectedPrice.trim())
      : '';

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      setImageFile(null);
      setErrors((current) => ({ ...current, image: '' }));
      return;
    }

    const imageError = validateImageFile(file);
    if (imageError) {
      event.target.value = '';
      setImageFile(null);
      setErrors((current) => ({ ...current, image: imageError }));
      return;
    }

    setImageFile(file);
    setErrors((current) => ({ ...current, image: '' }));
  };

  const clearSelectedImage = () => {
    setImageFile(null);
    setErrors((current) => ({ ...current, image: '' }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const nextErrors = validateFields({ title, description, category, expectedPrice });
    if (imageFile) {
      const imageError = validateImageFile(imageFile);
      if (imageError) {
        nextErrors.image = imageError;
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const payload = new FormData();
    payload.append('title', title.trim());
    payload.append('description', description.trim());
    payload.append('category', category);
    payload.append('expectedPrice', expectedPrice.trim());
    if (imageFile) {
      payload.append('image', imageFile);
    }

    onSubmit(payload);
  };

  const fieldClass = 'ui-input block w-full text-sm shadow-xs';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {apiError && (
        <Alert type="error" title="Unable to save product">
          {apiError}
        </Alert>
      )}

      <Input
        id="product-title"
        name="title"
        label="Product title"
        placeholder="Reusable glass coffee cup"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        error={errors.title}
        hint={`${title.trim().length}/120 characters`}
        maxLength={120}
        disabled={submitting}
        required
      />

      <div className="space-y-1.5">
        <label htmlFor="product-description" className="block text-sm font-medium text-text">
          Description
        </label>
        <textarea
          id="product-description"
          name="description"
          rows={5}
          maxLength={2000}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          disabled={submitting}
          placeholder="Who is this for, what problem does it solve, and what makes it different?"
          className={`${fieldClass} ${
            errors.description
              ? 'border-secondary/70 focus-visible:border-secondary'
              : 'border-border-strong focus-visible:border-primary'
          }`}
          aria-invalid={Boolean(errors.description)}
        />
        {errors.description ? (
          <p className="text-xs font-medium text-secondary">{errors.description}</p>
        ) : (
          <p className="text-xs text-text-muted">{description.trim().length}/2000 characters</p>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="product-category" className="block text-sm font-medium text-text">
          Category
        </label>
        <select
          id="product-category"
          name="category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          disabled={submitting}
          className={`${fieldClass} ${
            errors.category
              ? 'border-secondary/70 focus-visible:border-secondary'
              : 'border-border-strong focus-visible:border-primary'
          }`}
          aria-invalid={Boolean(errors.category)}
        >
          <option value="">Select a category</option>
          {PRODUCT_CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        {errors.category && <p className="text-xs font-medium text-secondary">{errors.category}</p>}
      </div>

      <Input
        id="product-price"
        name="expectedPrice"
        label="Expected launch price (USD)"
        placeholder="19.99"
        inputMode="decimal"
        value={expectedPrice}
        onChange={(event) => setExpectedPrice(event.target.value)}
        error={errors.expectedPrice}
        hint={
          formattedPrice
            ? `Shown to you as ${formattedPrice}`
            : 'Enter 0 or a positive amount, such as 19.99. Prices use US dollars.'
        }
        disabled={submitting}
        required
      />

      <div className="space-y-1.5">
        <label htmlFor="product-image" className="block text-sm font-medium text-text">
          Product image <span className="font-normal text-text-muted">(optional)</span>
        </label>
        <div className="rounded-2xl border border-dashed border-border-strong bg-surface-raised/60 p-4">
          {shownImage ? (
            <img
              src={shownImage}
              alt={title.trim() ? `${title.trim()} preview` : 'Product image preview'}
              className="mb-4 h-48 w-full rounded-xl object-cover"
            />
          ) : (
            <div className="mb-4 flex h-36 items-center justify-center rounded-xl bg-background-secondary text-text-muted">
              <ImagePlus className="h-8 w-8" />
            </div>
          )}
          <input
            ref={fileInputRef}
            id="product-image"
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            onChange={handleImageChange}
            disabled={submitting}
            className="block w-full text-sm text-text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-primary/15 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-sky-200 hover:file:bg-primary/25"
          />
          <p className="mt-2 text-xs text-text-muted">JPEG, PNG, or WebP. Maximum size 2 MB.</p>
          {imageFile && (
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="truncate text-xs text-text-muted">{imageFile.name}</p>
              <button
                type="button"
                onClick={clearSelectedImage}
                className="inline-flex min-h-11 shrink-0 items-center px-3 text-xs font-semibold text-primary-text hover:text-secondary"
              >
                Clear selection
              </button>
            </div>
          )}
          {!imageFile && existingImageUrl && (
            <p className="mt-2 text-xs text-text-muted">
              The current image stays unless you choose a replacement.
            </p>
          )}
        </div>
        {errors.image && <p className="text-xs font-medium text-secondary">{errors.image}</p>}
      </div>

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
