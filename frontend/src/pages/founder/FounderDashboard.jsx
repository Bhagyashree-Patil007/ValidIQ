import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BrainCircuit,
  ImageOff,
  LogOut,
  MessageSquareText,
  PackagePlus,
  Pencil,
  Rocket,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import Card from '../../components/common/Card.jsx';
import Alert from '../../components/common/Alert.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Loader from '../../components/common/Loader.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import { deleteProduct, getMyProducts, getProductImageUrl } from '../../services/productService.js';
import { formatCurrency, formatDate } from '../../utils/formatters.js';

const upcomingModules = [
  {
    icon: BarChart3,
    phase: 'Phase 7',
    title: 'Pricing & Pre-Order Interest',
    description:
      'Future price preference and purchase-interest signals from consumers.',
  },
  {
    icon: BrainCircuit,
    phase: 'Phase 9',
    title: 'Gemini AI Reports',
    description:
      'Generate structured sentiment analysis and product improvement suggestions.',
  },
];

function ProductImage({ product }) {
  const [broken, setBroken] = useState(false);
  const imageUrl = product.image ? getProductImageUrl(product.image) : '';

  if (!imageUrl || broken) {
    return (
      <div className="flex h-40 items-center justify-center bg-surface-raised text-text-muted">
        <ImageOff className="h-7 w-7" />
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={product.title}
      className="h-40 w-full object-cover"
      onError={() => setBroken(true)}
    />
  );
}

export default function FounderDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await getMyProducts();
      setProducts(Array.isArray(data.products) ? data.products : []);
    } catch (error) {
      setLoadError(getApiErrorMessage(error, 'Unable to load your products.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (location.state?.notice) {
      setNotice(location.state.notice);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const confirmDelete = async () => {
    if (!pendingDelete || deleting) {
      return;
    }

    setDeleting(true);
    setActionError('');
    try {
      const data = await deleteProduct(pendingDelete._id);
      setNotice(data.message || 'Product deleted successfully.');
      setPendingDelete(null);
      await loadProducts();
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'Unable to delete this product.'));
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-surface/95 via-background-secondary/90 to-surface-raised/85 p-7 text-text shadow-surface backdrop-blur-xl sm:p-9">
        <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge
                tone="indigo"
                className="bg-primary/15 text-sky-200 ring-primary/30"
              >
                <Rocket className="h-3.5 w-3.5" />
                Founder Workspace
              </Badge>
              <Badge
                tone="emerald"
                className="bg-emerald-500/10 text-emerald-200 ring-emerald-400/25"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Authenticated
              </Badge>
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome, {user?.name}
            </h1>
            <p className="mt-1.5 text-sm text-text-muted">
              Signed in as <span className="font-medium text-text">{user?.email}</span> · Role:{' '}
              <span className="font-semibold capitalize text-primary-text">{user?.role}</span>
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button variant="secondary" to="/founder/analytics">
              <BarChart3 className="h-4 w-4" />
              Analytics dashboard
            </Button>
            <Button to="/founder/products/new">
              <PackagePlus className="h-4 w-4" />
              New product idea
            </Button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface-raised px-4.5 py-2.5 text-sm font-semibold text-text shadow-xs transition-colors hover:border-secondary/45 hover:bg-secondary/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </button>
          </div>
        </div>
      </div>

      {notice && (
        <div className="mt-6">
          <Alert type="success" title="Saved">
            {notice}
          </Alert>
        </div>
      )}
      {actionError && (
        <div className="mt-6">
          <Alert type="error" title="Something went wrong">
            {actionError}
          </Alert>
        </div>
      )}

      <section className="mt-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-text">My products</h2>
            <p className="mt-1 text-sm text-text-muted">
              Only ideas you create appear here. Other founders cannot edit or delete them.
            </p>
          </div>
        </div>

        {loading && <Loader label="Loading your products..." />}

        {!loading && loadError && (
          <div className="mt-4">
            <Alert type="error" title="Could not load products">
              <p>{loadError}</p>
              <div className="mt-3">
                <Button variant="secondary" size="sm" onClick={loadProducts}>
                  Try again
                </Button>
              </div>
            </Alert>
          </div>
        )}

        {!loading && !loadError && products.length === 0 && (
          <div className="mt-4">
            <EmptyState
              icon={PackagePlus}
              title="No product ideas yet"
              description="Create your first concept with a title, description, category, price, and an optional image."
              actionLabel="Create your first product"
              actionTo="/founder/products/new"
            />
          </div>
        )}

        {!loading && !loadError && products.length > 0 && (
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <Card key={product._id} hover className="flex flex-col overflow-hidden">
                <ProductImage product={product} />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-col items-start gap-2">
                    <Badge tone="slate">{product.category}</Badge>
                    <h3 className="line-clamp-2 text-base font-semibold text-text">
                      {product.title}
                    </h3>
                  </div>
                  <p className="mt-3 text-lg font-bold text-primary-text">
                    {formatCurrency(product.expectedPrice)}
                  </p>
                  <p className="mt-1 text-xs text-text-muted">
                    Updated {formatDate(product.updatedAt)}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="flex-1"
                      to={`/founder/products/${product._id}/edit`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        setActionError('');
                        setPendingDelete(product);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-2 w-full"
                    to={`/founder/products/${product._id}/validation`}
                  >
                    <MessageSquareText className="h-3.5 w-3.5" />
                    Votes & feedback
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <div className="mt-10">
        <h2 className="text-lg font-semibold text-text">Coming next</h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {upcomingModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <Card key={mod.title} className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-inset ring-primary/25">
                    <Icon className="h-5 w-5" />
                  </div>
                  <Badge tone="slate">{mod.phase}</Badge>
                </div>
                <h3 className="mt-4 text-base font-semibold text-text">{mod.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-text-muted">{mod.description}</p>
              </Card>
            );
          })}
        </div>
      </div>

      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-product-title"
            className="ui-card w-full max-w-md rounded-2xl p-6"
          >
            <h2 id="delete-product-title" className="text-lg font-semibold text-text">
              Delete this product?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-text-muted">
              <span className="font-medium text-text">{pendingDelete.title}</span> will be
              removed from your account, including its image. This cannot be undone.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                onClick={() => setPendingDelete(null)}
                disabled={deleting}
              >
                Cancel
              </Button>
              <Button variant="danger" onClick={confirmDelete} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Delete product'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
