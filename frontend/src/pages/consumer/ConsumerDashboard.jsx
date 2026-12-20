import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  LogOut,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import Alert from '../../components/common/Alert.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Input from '../../components/common/Input.jsx';
import Loader from '../../components/common/Loader.jsx';
import DiscoveredProductCard from '../../components/consumer/DiscoveredProductCard.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import { getDiscoverableProducts } from '../../services/productService.js';
import { PRODUCT_CATEGORIES } from '../../utils/constants.js';

const PAGE_SIZE = 12;

export default function ConsumerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadProducts = async () => {
      setLoading(true);
      setLoadError('');
      setProducts([]);
      setPagination(null);

      try {
        const data = await getDiscoverableProducts({
          search,
          category,
          page,
          limit: PAGE_SIZE,
          signal: controller.signal,
        });

        if (
          !Array.isArray(data.products) ||
          !data.pagination ||
          !Number.isInteger(data.pagination.pages)
        ) {
          throw new Error('The product response was incomplete.');
        }

        if (active) {
          setProducts(data.products);
          setPagination(data.pagination);
        }
      } catch (error) {
        if (active && error.code !== 'ERR_CANCELED') {
          setLoadError(getApiErrorMessage(error, 'Unable to load product ideas.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProducts();
    return () => {
      active = false;
      controller.abort();
    };
  }, [search, category, page, retryCount]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setCategory('');
    setPage(1);
  };

  const hasFilters = Boolean(searchInput.trim() || category);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-6 text-white shadow-xl shadow-indigo-900/15 sm:p-9">
        <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge tone="indigo" className="bg-white/15 text-white ring-white/25">
                <Users className="h-3.5 w-3.5" />
                Consumer Workspace
              </Badge>
              <Badge tone="emerald" className="bg-emerald-400/20 text-emerald-100 ring-emerald-300/30">
                <ShieldCheck className="h-3.5 w-3.5" />
                Authenticated
              </Badge>
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome, {user?.name}
            </h1>
            <p className="mt-1.5 text-sm text-indigo-100">
              Explore early product ideas and discover what founders are building.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex cursor-pointer items-center justify-center gap-2 self-start rounded-xl border border-white/30 bg-white/15 px-4.5 py-2.5 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:border-white/50 hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-indigo-700 md:self-auto"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
      </div>

      <section className="mt-8" aria-labelledby="product-discovery-title">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-indigo-600">Discover</p>
            <h2
              id="product-discovery-title"
              className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
            >
              Product ideas
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Search concepts by name or description, or browse by category.
            </p>
          </div>
          {pagination && !loading && !loadError && (
            <p className="text-sm text-slate-500" aria-live="polite">
              {pagination.total} {pagination.total === 1 ? 'idea' : 'ideas'}
            </p>
          )}
        </div>

        <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:grid-cols-[minmax(0,1fr)_minmax(13rem,0.45fr)] sm:p-5">
          <Input
            id="product-search"
            name="search"
            label="Search products"
            type="search"
            placeholder="Search title or description"
            icon={Search}
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            maxLength={100}
            autoComplete="off"
          />
          <div className="space-y-1.5">
            <label htmlFor="product-category-filter" className="block text-sm font-medium text-slate-700">
              Category
            </label>
            <select
              id="product-category-filter"
              name="category"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
              className="block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All categories</option>
              {PRODUCT_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loadError && (
          <div className="mt-5">
            <Alert type="error" title="Could not load product ideas">
              <p>{loadError}</p>
              <div className="mt-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setRetryCount((count) => count + 1)}
                >
                  Try again
                </Button>
              </div>
            </Alert>
          </div>
        )}

        {loading && <Loader label="Loading product ideas..." />}

        {!loading && !loadError && products.length === 0 && (
          <div className="mt-5">
            <EmptyState
              icon={hasFilters ? Search : Compass}
              title={hasFilters ? 'No matching ideas' : 'No product ideas yet'}
              description={
                hasFilters
                  ? 'Try another search or category, or clear your filters.'
                  : 'New product ideas from founders will appear here.'
              }
              actionLabel={hasFilters ? 'Clear filters' : undefined}
              onAction={hasFilters ? clearFilters : undefined}
            />
          </div>
        )}

        {!loading && !loadError && products.length > 0 && (
          <>
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <DiscoveredProductCard key={product._id} product={product} />
              ))}
            </div>

            {pagination && pagination.pages > 1 && (
              <nav
                className="mt-7 flex flex-col items-center justify-between gap-3 sm:flex-row"
                aria-label="Product result pages"
              >
                <p className="text-sm text-slate-500">
                  Page {pagination.page} of {pagination.pages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= pagination.pages}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}
