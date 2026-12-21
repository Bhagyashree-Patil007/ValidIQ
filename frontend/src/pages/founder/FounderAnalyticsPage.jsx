import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  MessageSquareText,
  Package,
  Percent,
  ThumbsDown,
  ThumbsUp,
  Vote,
} from 'lucide-react';
import AnalyticsFilters from '../../components/founder/analytics/AnalyticsFilters.jsx';
import Alert from '../../components/common/Alert.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import Card from '../../components/common/Card.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Loader from '../../components/common/Loader.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import {
  getFounderAnalytics,
  getMyProducts,
} from '../../services/productService.js';

const AnalyticsCharts = lazy(
  () => import('../../components/founder/analytics/AnalyticsCharts.jsx')
);

const DEFAULT_FILTERS = {
  productId: '',
  category: '',
  from: '',
  to: '',
  granularity: 'day',
};
const FILTER_KEYS = Object.keys(DEFAULT_FILTERS);
const MAX_RANGE_MONTHS = 12;
const UTC_DAY_MS = 24 * 60 * 60 * 1000;

const numberFormatter = new Intl.NumberFormat('en-US');
const dateFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

function formatNumber(value) {
  return numberFormatter.format(Number(value) || 0);
}

function formatRate(value) {
  const rate = Number(value);
  return `${Number.isFinite(rate) ? rate.toFixed(2).replace(/\.?0+$/, '') : '0'}%`;
}

function formatUtcDate(value) {
  if (!value) {
    return '';
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}

function parseDateInput(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    ? date
    : null;
}

function addUtcMonths(date, months) {
  const result = new Date(date);
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);

  const nextMonth = new Date(result);
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  nextMonth.setUTCDate(0);
  result.setUTCDate(Math.min(day, nextMonth.getUTCDate()));
  return result;
}

function getEarliestRangeStart(to) {
  const from = addUtcMonths(to, -MAX_RANGE_MONTHS);
  if (addUtcMonths(from, MAX_RANGE_MONTHS).getTime() < to.getTime()) {
    return new Date(from.getTime() + UTC_DAY_MS);
  }
  return from;
}

function validateDateRange({ from, to }) {
  const fromDate = from ? parseDateInput(from) : null;
  const toDate = to ? parseDateInput(to) : null;

  if ((from && !fromDate) || (to && !toDate)) {
    return 'Enter valid UTC dates.';
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const effectiveTo = toDate || today;
  const effectiveFrom = fromDate || getEarliestRangeStart(effectiveTo);

  if (effectiveFrom.getTime() > effectiveTo.getTime()) {
    return 'The start date must be on or before the end date.';
  }
  if (
    effectiveTo.getTime() >
    addUtcMonths(effectiveFrom, MAX_RANGE_MONTHS).getTime()
  ) {
    return 'Choose an activity date range of 12 calendar months or less.';
  }

  return '';
}

function sameFilters(first, second) {
  return FILTER_KEYS.every((key) => first[key] === second[key]);
}

function MetricCard({ label, value, icon: Icon, tone }) {
  const tones = {
    indigo: 'bg-primary/10 text-sky-200 ring-primary/20',
    emerald: 'bg-emerald-500/10 text-emerald-200 ring-emerald-400/20',
    orange: 'bg-orange-500/10 text-orange-200 ring-orange-400/20',
    teal: 'bg-cyan-500/10 text-cyan-200 ring-cyan-400/20',
    violet: 'bg-secondary/10 text-rose-200 ring-secondary/20',
    slate: 'bg-surface-raised text-text-muted ring-border',
  };

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-text-muted sm:text-sm">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-text">
            {value}
          </p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
            tones[tone] || tones.indigo
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
}

function ProductPerformanceTable({ products }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-5 py-5 sm:px-6">
        <h2 className="text-base font-semibold text-text">
          Product performance
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          Current vote and feedback records for each matching product.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-[850px] w-full divide-y divide-border text-left text-sm">
          <thead className="bg-surface-raised/70 text-xs font-semibold uppercase tracking-wide text-text-muted">
            <tr>
              <th scope="col" className="px-5 py-3.5">Product</th>
              <th scope="col" className="px-5 py-3.5">Category</th>
              <th scope="col" className="px-5 py-3.5 text-right">Total votes</th>
              <th scope="col" className="px-5 py-3.5 text-right">Interested</th>
              <th scope="col" className="px-5 py-3.5 text-right">Not interested</th>
              <th scope="col" className="px-5 py-3.5 text-right">Feedback</th>
              <th scope="col" className="px-5 py-3.5 text-right">Interest rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-surface/40">
            {products.map((product) => (
              <tr key={product.productId} className="hover:bg-primary/5">
                <td className="px-5 py-4 font-medium text-text">
                  <Link
                    className="hover:text-primary-text hover:underline"
                    to={`/founder/products/${product.productId}/validation`}
                  >
                    {product.title}
                  </Link>
                </td>
                <td className="px-5 py-4 text-text-muted">{product.category}</td>
                <td className="px-5 py-4 text-right tabular-nums text-text">
                  {formatNumber(product.totalVotes)}
                </td>
                <td className="px-5 py-4 text-right tabular-nums text-emerald-300">
                  {formatNumber(product.interestedVotes)}
                </td>
                <td className="px-5 py-4 text-right tabular-nums text-orange-300">
                  {formatNumber(product.notInterestedVotes)}
                </td>
                <td className="px-5 py-4 text-right tabular-nums text-text">
                  {formatNumber(product.totalFeedback)}
                </td>
                <td className="px-5 py-4 text-right font-semibold tabular-nums text-text">
                  {formatRate(product.interestRate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-border px-5 py-3 text-xs text-text-muted sm:px-6">
        Vote records show their current choice. Trend dates use each record’s original creation date.
      </p>
    </Card>
  );
}

export default function FounderAnalyticsPage() {
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [draftFilters, setDraftFilters] = useState({ ...DEFAULT_FILTERS });
  const [appliedFilters, setAppliedFilters] = useState({ ...DEFAULT_FILTERS });
  const [rangeError, setRangeError] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    getMyProducts()
      .then((data) => {
        if (active) {
          setProducts(Array.isArray(data.products) ? data.products : []);
        }
      })
      .catch((error) => {
        if (active) {
          setProductsError(
            getApiErrorMessage(error, 'Unable to load your product filter options.')
          );
        }
      })
      .finally(() => {
        if (active) {
          setProductsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setAnalytics(null);
    setAnalyticsError('');
    setAnalyticsLoading(true);

    getFounderAnalytics(appliedFilters, { signal: controller.signal })
      .then((data) => {
        if (!active) {
          return;
        }
        if (
          !data?.totals ||
          !Array.isArray(data.productPerformance) ||
          !Array.isArray(data.categoryAnalytics) ||
          !Array.isArray(data.voteTrends) ||
          !Array.isArray(data.feedbackTrends) ||
          !data.trendPeriod
        ) {
          setAnalyticsError('The analytics response could not be displayed. Please retry.');
          return;
        }
        setAnalytics(data);
      })
      .catch((error) => {
        if (!active || error.code === 'ERR_CANCELED') {
          return;
        }
        setAnalyticsError(
          getApiErrorMessage(error, 'Unable to load analytics. Please try again.')
        );
      })
      .finally(() => {
        if (active) {
          setAnalyticsLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [appliedFilters, retryCount]);

  const handleFilterChange = useCallback(
    (field, value) => {
      setDraftFilters((current) => {
        const next = { ...current, [field]: value };

        if (field === 'category' && value && next.productId) {
          const selectedProduct = products.find(
            (product) => product._id === next.productId
          );
          if (selectedProduct && selectedProduct.category !== value) {
            next.productId = '';
          }
        }

        if (field === 'productId' && value && next.category) {
          const selectedProduct = products.find(
            (product) => product._id === value
          );
          if (selectedProduct && selectedProduct.category !== next.category) {
            next.category = '';
          }
        }

        return next;
      });
      setRangeError('');
    },
    [products]
  );

  const handleApply = useCallback(() => {
    const validationMessage = validateDateRange(draftFilters);
    if (validationMessage) {
      setRangeError(validationMessage);
      return;
    }

    setRangeError('');
    setAppliedFilters((current) =>
      sameFilters(current, draftFilters) ? current : { ...draftFilters }
    );
  }, [draftFilters]);

  const handleClear = useCallback(() => {
    setDraftFilters({ ...DEFAULT_FILTERS });
    setRangeError('');
    setAppliedFilters((current) =>
      sameFilters(current, DEFAULT_FILTERS) ? current : { ...DEFAULT_FILTERS }
    );
  }, []);

  const retryAnalytics = useCallback(() => {
    setRetryCount((count) => count + 1);
  }, []);

  const retryProducts = useCallback(() => {
    setProductsLoading(true);
    setProductsError('');
    getMyProducts()
      .then((data) => {
        setProducts(Array.isArray(data.products) ? data.products : []);
      })
      .catch((error) => {
        setProductsError(
          getApiErrorMessage(error, 'Unable to load your product filter options.')
        );
      })
      .finally(() => setProductsLoading(false));
  }, []);

  const hasProductFilters = Boolean(appliedFilters.productId || appliedFilters.category);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-surface/95 via-background-secondary/90 to-surface-raised/85 p-6 text-text shadow-surface backdrop-blur-xl sm:p-9">
        <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <Badge
              tone="indigo"
              className="bg-primary/15 text-sky-200 ring-primary/30"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Founder Analytics
            </Badge>
            <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
              Product analytics
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
              Review actual vote and feedback records for products you own. No consumer
              identity or personal information is included.
            </p>
          </div>
          <Button variant="secondary" to="/founder/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Founder dashboard
          </Button>
        </div>
      </header>

      <section aria-labelledby="analytics-filters-title" className="mt-7">
        <Card className="p-5 sm:p-6">
          <div className="mb-5">
            <h2 id="analytics-filters-title" className="text-base font-semibold text-text">
              Filters
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Choose filters and apply them to refresh the dashboard.
            </p>
          </div>
          {productsError && (
            <Alert type="warning" title="Product filter options unavailable" className="mb-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>{productsError}</span>
                <Button variant="secondary" size="sm" onClick={retryProducts}>
                  Retry products
                </Button>
              </div>
            </Alert>
          )}
          <AnalyticsFilters
            filters={draftFilters}
            products={products}
            productsLoading={productsLoading}
            loading={analyticsLoading}
            rangeError={rangeError}
            onChange={handleFilterChange}
            onApply={handleApply}
            onClear={handleClear}
          />
        </Card>
      </section>

      {analyticsLoading && (
        <div className="mt-7">
          <Loader label="Loading your analytics..." />
        </div>
      )}

      {!analyticsLoading && analyticsError && (
        <div className="mt-7">
          <Alert type="error" title="Analytics could not be loaded">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{analyticsError}</span>
              <Button variant="secondary" size="sm" onClick={retryAnalytics}>
                Retry analytics
              </Button>
            </div>
          </Alert>
        </div>
      )}

      {!analyticsLoading && !analyticsError && analytics && (
        analytics.totals.totalProducts === 0 ? (
          <div className="mt-7">
            <EmptyState
              icon={hasProductFilters || products.length > 0 ? BarChart3 : Package}
              title={
                hasProductFilters || products.length > 0
                  ? 'No matching results'
                  : 'No products to analyze yet'
              }
              description={
                hasProductFilters || products.length > 0
                  ? 'No owned products match these filters. Clear the filters to see your full product list.'
                  : 'Create a product first. Analytics will appear here when product records are available.'
              }
              actionLabel={
                hasProductFilters || products.length > 0
                  ? 'Clear filters'
                  : 'Create a product'
              }
              actionTo={hasProductFilters || products.length > 0 ? undefined : '/founder/products/new'}
              onAction={hasProductFilters || products.length > 0 ? handleClear : undefined}
            />
          </div>
        ) : (
          <div className="mt-7 space-y-7">
            <section aria-labelledby="analytics-summary-title">
              <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                <div>
                  <h2 id="analytics-summary-title" className="text-lg font-semibold text-text">
                    Summary
                  </h2>
                  <p className="mt-1 text-sm text-text-muted">
                    {analytics.activityPeriod.scope === 'all_time'
                      ? 'Vote and feedback totals cover all time.'
                      : `Activity totals: ${formatUtcDate(analytics.activityPeriod.from)} – ${formatUtcDate(analytics.activityPeriod.to)} (UTC).`}
                  </p>
                </div>
                <p className="text-xs text-text-muted">
                  Trend period: {formatUtcDate(analytics.trendPeriod.from)} –{' '}
                  {formatUtcDate(analytics.trendPeriod.to)} (UTC, {analytics.trendPeriod.granularity})
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                <MetricCard
                  label="Total products"
                  value={formatNumber(analytics.totals.totalProducts)}
                  icon={Package}
                  tone="indigo"
                />
                <MetricCard
                  label="Total votes"
                  value={formatNumber(analytics.totals.totalVotes)}
                  icon={Vote}
                  tone="slate"
                />
                <MetricCard
                  label="Interested votes"
                  value={formatNumber(analytics.totals.interestedVotes)}
                  icon={ThumbsUp}
                  tone="emerald"
                />
                <MetricCard
                  label="Not interested"
                  value={formatNumber(analytics.totals.notInterestedVotes)}
                  icon={ThumbsDown}
                  tone="orange"
                />
                <MetricCard
                  label="Total feedback"
                  value={formatNumber(analytics.totals.totalFeedback)}
                  icon={MessageSquareText}
                  tone="teal"
                />
                <MetricCard
                  label="Interest rate"
                  value={formatRate(analytics.totals.interestRate)}
                  icon={Percent}
                  tone="violet"
                />
              </div>
            </section>

            <Suspense
              fallback={
                <Card className="p-6">
                  <Loader label="Loading analytics charts..." />
                </Card>
              }
            >
              <AnalyticsCharts analytics={analytics} />
            </Suspense>

            {analytics.productPerformance.length > 0 ? (
              <ProductPerformanceTable products={analytics.productPerformance} />
            ) : (
              <Card className="p-6 text-sm text-text-muted">
                No product performance records are available for these filters.
              </Card>
            )}
          </div>
        )
      )}
    </div>
  );
}
