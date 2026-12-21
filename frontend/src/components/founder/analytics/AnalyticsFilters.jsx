import { PRODUCT_CATEGORIES } from '../../../utils/constants.js';
import Button from '../../common/Button.jsx';

const fieldClassName =
  'ui-input mt-1.5 w-full text-sm';

export default function AnalyticsFilters({
  filters,
  products,
  productsLoading,
  loading,
  rangeError,
  onChange,
  onApply,
  onClear,
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onApply();
      }}
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <label className="text-sm font-medium text-text">
          Product
          <select
            className={fieldClassName}
            value={filters.productId}
            disabled={productsLoading}
            onChange={(event) => onChange('productId', event.target.value)}
          >
            <option value="">All products</option>
            {products.map((product) => (
              <option key={product._id} value={product._id}>
                {product.title}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm font-medium text-text">
          Category
          <select
            className={fieldClassName}
            value={filters.category}
            onChange={(event) => onChange('category', event.target.value)}
          >
            <option value="">All categories</option>
            {PRODUCT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm font-medium text-text">
          From (UTC)
          <input
            className={fieldClassName}
            type="date"
            value={filters.from}
            onChange={(event) => onChange('from', event.target.value)}
          />
        </label>

        <label className="text-sm font-medium text-text">
          To (UTC)
          <input
            className={fieldClassName}
            type="date"
            value={filters.to}
            onChange={(event) => onChange('to', event.target.value)}
          />
        </label>

        <label className="text-sm font-medium text-text">
          Trend interval
          <select
            className={fieldClassName}
            value={filters.granularity}
            onChange={(event) => onChange('granularity', event.target.value)}
          >
            <option value="day">Day</option>
            <option value="week">Week</option>
            <option value="month">Month</option>
          </select>
        </label>

        <div className="flex items-end gap-2">
          <Button type="submit" className="flex-1" disabled={loading || Boolean(rangeError)}>
            Apply
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            onClick={onClear}
            disabled={loading}
          >
            Clear
          </Button>
        </div>
      </div>

      <div className="min-h-5">
        {rangeError && (
          <p role="alert" className="text-sm font-medium text-secondary">
            {rangeError}
          </p>
        )}
        {!rangeError && (
          <p className="text-xs text-text-muted">
            Activity date ranges are limited to 12 calendar months. Without date
            filters, totals cover all time and trends show the latest 12 months.
          </p>
        )}
      </div>
    </form>
  );
}
