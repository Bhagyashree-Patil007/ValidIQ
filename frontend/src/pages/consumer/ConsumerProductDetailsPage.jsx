import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ImageOff,
  MessageSquareText,
  Pencil,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { useParams } from 'react-router-dom';
import Alert from '../../components/common/Alert.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import Card from '../../components/common/Card.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Loader from '../../components/common/Loader.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import {
  createProductFeedback,
  deleteProductFeedback,
  getDiscoverableProductById,
  getMyProductFeedback,
  getMyProductVote,
  getProductImageUrl,
  saveMyProductVote,
  updateProductFeedback,
} from '../../services/productService.js';
import { PRODUCT_VOTES } from '../../utils/constants.js';
import { formatCurrency, formatDate } from '../../utils/formatters.js';

const MAX_FEEDBACK_LENGTH = 1000;

export default function ConsumerProductDetailsPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loadingProduct, setLoadingProduct] = useState(true);
  const [productError, setProductError] = useState('');
  const [imageUnavailable, setImageUnavailable] = useState(false);

  const [currentVote, setCurrentVote] = useState('');
  const [loadingActivity, setLoadingActivity] = useState(true);
  const [savingVote, setSavingVote] = useState(false);
  const [voteError, setVoteError] = useState('');
  const [voteNotice, setVoteNotice] = useState('');

  const [feedbackItems, setFeedbackItems] = useState([]);
  const [feedbackText, setFeedbackText] = useState('');
  const [editingFeedbackId, setEditingFeedbackId] = useState('');
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');
  const [feedbackNotice, setFeedbackNotice] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deletingFeedback, setDeletingFeedback] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadProduct = async () => {
      setLoadingProduct(true);
      setProductError('');
      setProduct(null);
      setImageUnavailable(false);

      try {
        const data = await getDiscoverableProductById(id, {
          signal: controller.signal,
        });
        if (active) {
          setProduct(data.product);
        }
      } catch (error) {
        if (active && error.code !== 'ERR_CANCELED') {
          setProductError(getApiErrorMessage(error, 'Unable to load this product.'));
        }
      } finally {
        if (active) {
          setLoadingProduct(false);
        }
      }
    };

    loadProduct();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadActivity = async () => {
      setLoadingActivity(true);
      setCurrentVote('');
      setFeedbackItems([]);
      setVoteError('');
      setFeedbackError('');
      setVoteNotice('');
      setFeedbackNotice('');

      const [voteResult, feedbackResult] = await Promise.allSettled([
        getMyProductVote(id, { signal: controller.signal }),
        getMyProductFeedback(id, { signal: controller.signal }),
      ]);

      if (!active) {
        return;
      }

      if (voteResult.status === 'fulfilled') {
        setCurrentVote(voteResult.value.vote?.vote || '');
      } else if (voteResult.reason.code !== 'ERR_CANCELED') {
        setVoteError(getApiErrorMessage(voteResult.reason, 'Unable to load your vote.'));
      }

      if (feedbackResult.status === 'fulfilled') {
        setFeedbackItems(
          Array.isArray(feedbackResult.value.feedback)
            ? feedbackResult.value.feedback
            : []
        );
      } else if (feedbackResult.reason.code !== 'ERR_CANCELED') {
        setFeedbackError(
          getApiErrorMessage(feedbackResult.reason, 'Unable to load your feedback.')
        );
      }

      setLoadingActivity(false);
    };

    loadActivity();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id]);

  const handleVote = async (vote) => {
    setSavingVote(true);
    setVoteError('');
    setVoteNotice('');
    try {
      const data = await saveMyProductVote(id, vote);
      setCurrentVote(data.vote.vote);
      setVoteNotice('Your vote has been saved.');
    } catch (error) {
      setVoteError(getApiErrorMessage(error, 'Unable to save your vote.'));
    } finally {
      setSavingVote(false);
    }
  };

  const resetFeedbackForm = () => {
    setFeedbackText('');
    setEditingFeedbackId('');
    setFeedbackError('');
  };

  const handleFeedbackSubmit = async (event) => {
    event.preventDefault();
    if (savingFeedback) {
      return;
    }

    const trimmedFeedback = feedbackText.trim();
    if (trimmedFeedback.length < 10) {
      setFeedbackError('Feedback must be at least 10 characters long.');
      return;
    }
    if (trimmedFeedback.length > MAX_FEEDBACK_LENGTH) {
      setFeedbackError('Feedback cannot exceed 1000 characters.');
      return;
    }

    setSavingFeedback(true);
    setFeedbackError('');
    setFeedbackNotice('');
    try {
      const data = editingFeedbackId
        ? await updateProductFeedback(editingFeedbackId, trimmedFeedback)
        : await createProductFeedback(id, trimmedFeedback);

      setFeedbackItems((items) => {
        if (editingFeedbackId) {
          return items.map((item) =>
            item._id === editingFeedbackId ? data.feedback : item
          );
        }
        return [data.feedback, ...items];
      });
      setFeedbackNotice(data.message);
      resetFeedbackForm();
    } catch (error) {
      setFeedbackError(getApiErrorMessage(error, 'Unable to save your feedback.'));
    } finally {
      setSavingFeedback(false);
    }
  };

  const handleDeleteFeedback = async () => {
    if (!pendingDelete || deletingFeedback) {
      return;
    }

    setDeletingFeedback(true);
    setFeedbackError('');
    setFeedbackNotice('');
    try {
      const data = await deleteProductFeedback(pendingDelete._id);
      setFeedbackItems((items) =>
        items.filter((item) => item._id !== pendingDelete._id)
      );
      setPendingDelete(null);
      setFeedbackNotice(data.message);
      if (editingFeedbackId === pendingDelete._id) {
        resetFeedbackForm();
      }
    } catch (error) {
      setFeedbackError(getApiErrorMessage(error, 'Unable to delete your feedback.'));
      setPendingDelete(null);
    } finally {
      setDeletingFeedback(false);
    }
  };

  const imageUrl = product?.image ? getProductImageUrl(product.image) : '';

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Button to="/consumer/dashboard" variant="ghost" className="mb-5">
        <ArrowLeft className="h-4 w-4" />
        Back to discovery
      </Button>

      {loadingProduct && <Loader label="Loading product details..." />}

      {!loadingProduct && productError && (
        <Alert type="error" title="Product unavailable">
          <p>{productError}</p>
          <div className="mt-4">
            <Button to="/consumer/dashboard" variant="secondary" size="sm">
              Browse products
            </Button>
          </div>
        </Alert>
      )}

      {!loadingProduct && !productError && product && (
        <>
          <Card className="overflow-hidden">
            <div className="grid md:grid-cols-2">
              {imageUrl && !imageUnavailable ? (
                <img
                  src={imageUrl}
                  alt={product.title}
                  className="h-64 w-full bg-slate-100 object-cover sm:h-80 md:h-full md:min-h-[28rem]"
                  onError={() => setImageUnavailable(true)}
                />
              ) : (
                <div className="flex min-h-64 items-center justify-center bg-slate-100 text-slate-400 sm:min-h-80 md:min-h-[28rem]">
                  <ImageOff className="h-10 w-10" aria-hidden="true" />
                  <span className="sr-only">No product image available</span>
                </div>
              )}

              <div className="p-6 sm:p-8 lg:p-10">
                <Badge tone="indigo">{product.category}</Badge>
                <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {product.title}
                </h1>
                <p className="mt-4 text-2xl font-bold text-indigo-700">
                  {formatCurrency(product.expectedPrice)}
                </p>
                <div className="mt-7 border-t border-slate-200 pt-6">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                    About this idea
                  </h2>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                    {product.description}
                  </p>
                </div>
              </div>
            </div>
          </Card>

          <section className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card className="p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-slate-900">
                Share your interest
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Your vote can be changed whenever your opinion changes.
              </p>

              {voteError && (
                <div className="mt-4">
                  <Alert type="error" title="Could not load or save your vote">
                    {voteError}
                  </Alert>
                </div>
              )}
              {voteNotice && (
                <div className="mt-4">
                  <Alert type="success">{voteNotice}</Alert>
                </div>
              )}

              {loadingActivity ? (
                <Loader label="Loading your vote..." />
              ) : (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <Button
                    variant={
                      currentVote === PRODUCT_VOTES.INTERESTED
                        ? 'primary'
                        : 'secondary'
                    }
                    aria-pressed={currentVote === PRODUCT_VOTES.INTERESTED}
                    disabled={savingVote}
                    onClick={() => handleVote(PRODUCT_VOTES.INTERESTED)}
                  >
                    <ThumbsUp className="h-4 w-4" />
                    Interested
                  </Button>
                  <Button
                    variant={
                      currentVote === PRODUCT_VOTES.NOT_INTERESTED
                        ? 'primary'
                        : 'secondary'
                    }
                    aria-pressed={currentVote === PRODUCT_VOTES.NOT_INTERESTED}
                    disabled={savingVote}
                    onClick={() => handleVote(PRODUCT_VOTES.NOT_INTERESTED)}
                  >
                    <ThumbsDown className="h-4 w-4" />
                    Not interested
                  </Button>
                </div>
              )}
            </Card>

            <Card className="p-5 sm:p-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Your feedback
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Share a useful comment with this product&apos;s founder. Your
                  feedback is visible to you and the founder in ValidIQ.
                </p>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Redacted feedback text may be processed by Google Gemini to
                  generate product insights. Avoid including personal details.
                </p>
              </div>

              {feedbackError && (
                <div className="mt-4">
                  <Alert type="error" title="Feedback update failed">
                    {feedbackError}
                  </Alert>
                </div>
              )}
              {feedbackNotice && (
                <div className="mt-4">
                  <Alert type="success">{feedbackNotice}</Alert>
                </div>
              )}

              <form onSubmit={handleFeedbackSubmit} noValidate className="mt-4">
                <label
                  htmlFor="product-feedback"
                  className="block text-sm font-medium text-slate-700"
                >
                  {editingFeedbackId ? 'Edit feedback' : 'Add feedback'}
                </label>
                <textarea
                  id="product-feedback"
                  name="feedback"
                  rows={4}
                  value={feedbackText}
                  maxLength={MAX_FEEDBACK_LENGTH}
                  onChange={(event) => {
                    setFeedbackText(event.target.value);
                    setFeedbackError('');
                  }}
                  disabled={savingFeedback}
                  placeholder="What do you like, or what could make this idea better?"
                  aria-describedby="feedback-guidance"
                  className={`mt-1.5 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition-colors focus:outline-none focus:ring-2 ${
                    feedbackError
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
                  }`}
                />
                <div className="mt-1 flex flex-col justify-between gap-1 text-xs sm:flex-row">
                  {feedbackError ? (
                    <p className="font-medium text-rose-600" role="alert">
                      {feedbackError}
                    </p>
                  ) : (
                    <p id="feedback-guidance" className="text-slate-500">
                      Feedback must be 10–1000 characters.
                    </p>
                  )}
                  <p className="text-right text-slate-500">
                    {feedbackText.trim().length}/{MAX_FEEDBACK_LENGTH}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button type="submit" disabled={savingFeedback}>
                    {savingFeedback
                      ? 'Saving...'
                      : editingFeedbackId
                        ? 'Save changes'
                        : 'Submit feedback'}
                  </Button>
                  {editingFeedbackId && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={resetFeedbackForm}
                      disabled={savingFeedback}
                    >
                      <X className="h-4 w-4" />
                      Cancel edit
                    </Button>
                  )}
                </div>
              </form>

              <div className="mt-6 border-t border-slate-200 pt-5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Your submitted feedback
                </h3>
                {loadingActivity ? (
                  <Loader label="Loading your feedback..." />
                ) : feedbackItems.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      icon={MessageSquareText}
                      title="No feedback submitted"
                      description="Your comments for this product will appear here."
                    />
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    {feedbackItems.map((item) => (
                      <Card key={item._id} className="bg-slate-50/80 p-4">
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                          {item.feedback}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs text-slate-500">
                            Updated {formatDate(item.updatedAt || item.createdAt)}
                          </p>
                          <div className="flex gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              aria-label="Edit your feedback"
                              onClick={() => {
                                setEditingFeedbackId(item._id);
                                setFeedbackText(item.feedback);
                                setFeedbackError('');
                                setFeedbackNotice('');
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              aria-label="Delete your feedback"
                              onClick={() => setPendingDelete(item)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </section>
        </>
      )}

      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-feedback-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 id="delete-feedback-title" className="text-lg font-semibold text-slate-900">
              Delete this feedback?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              This comment will be removed from your account and the founder&apos;s
              feedback view.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                onClick={() => setPendingDelete(null)}
                disabled={deletingFeedback}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleDeleteFeedback}
                disabled={deletingFeedback}
              >
                {deletingFeedback ? 'Deleting...' : 'Delete feedback'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
