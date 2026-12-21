import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Download,
  ImageOff,
  Lightbulb,
  MessageSquareText,
  Loader2,
  RefreshCw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Vote,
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
  downloadProductValidationReport,
  getProductImageUrl,
  getProductInsights,
  getProductValidation,
} from '../../services/productService.js';
import { formatCurrency, formatDate } from '../../utils/formatters.js';

async function getReportErrorMessage(error) {
  const fallback = getApiErrorMessage(
    error,
    'Unable to generate the PDF report. Please try again.'
  );
  const responseData = error.response?.data;

  if (typeof Blob === 'undefined' || !(responseData instanceof Blob)) {
    return fallback;
  }

  const text = await responseData.text().catch(() => '');
  if (!text) {
    return fallback;
  }

  try {
    const payload = JSON.parse(text);
    return typeof payload.message === 'string' ? payload.message : fallback;
  } catch (parseError) {
    if (parseError instanceof SyntaxError) {
      return fallback;
    }
    throw parseError;
  }
}

export default function FounderProductValidationPage() {
  const { id } = useParams();
  const [validation, setValidation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const [insights, setInsights] = useState(null);
  const [loadingInsights, setLoadingInsights] = useState(true);
  const [insightsError, setInsightsError] = useState('');
  const [insightsRetry, setInsightsRetry] = useState(0);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadValidation = async () => {
      setLoading(true);
      setError('');
      setValidation(null);
      setImageUnavailable(false);

      try {
        const data = await getProductValidation(id, {
          signal: controller.signal,
        });
        if (active) {
          setValidation(data);
        }
      } catch (requestError) {
        if (active && requestError.code !== 'ERR_CANCELED') {
          setError(
            getApiErrorMessage(
              requestError,
              'Unable to load feedback for this product.'
            )
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadValidation();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadInsights = async () => {
      setLoadingInsights(true);
      setInsightsError('');
      setInsights(null);

      try {
        const data = await getProductInsights(id, {
          signal: controller.signal,
        });
        if (!data.insights || !['ready', 'insufficient_feedback'].includes(data.insights.status)) {
          throw new Error('The AI insights response was incomplete.');
        }
        if (active) {
          setInsights(data.insights);
        }
      } catch (requestError) {
        if (active && requestError.code !== 'ERR_CANCELED') {
          setInsightsError(
            getApiErrorMessage(
              requestError,
              'Unable to generate AI insights for this product.'
            )
          );
        }
      } finally {
        if (active) {
          setLoadingInsights(false);
        }
      }
    };

    loadInsights();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id, insightsRetry]);

  const product = validation?.product;
  const summary = validation?.summary;
  const feedback = Array.isArray(validation?.feedback) ? validation.feedback : [];
  const imageUrl = product?.image ? getProductImageUrl(product.image) : '';
  const insightMetrics = insights?.actualMetrics;
  const sentimentDistribution = insights?.sentimentDistribution;
  const sentimentTotal = sentimentDistribution
    ? sentimentDistribution.positive +
      sentimentDistribution.negative +
      sentimentDistribution.neutral
    : 0;

  const downloadReport = async () => {
    if (!product || reportLoading) {
      return;
    }

    setReportLoading(true);
    setReportError('');
    try {
      const reportBlob = await downloadProductValidationReport(id);
      const objectUrl = URL.createObjectURL(reportBlob);
      const anchor = document.createElement('a');
      const slug = product.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60);
      anchor.href = objectUrl;
      anchor.download = `validiq-${slug || 'product'}-validation-report.pdf`;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (requestError) {
      try {
        setReportError(await getReportErrorMessage(requestError));
      } catch {
        setReportError(
          getApiErrorMessage(
            requestError,
            'Unable to generate the PDF report. Please try again.'
          )
        );
      }
    } finally {
      setReportLoading(false);
    }
  };

  const summaryItems = summary
    ? [
        {
          label: 'Interested',
          value: summary.interestedVotes,
          icon: ThumbsUp,
          tone: 'text-emerald-200 bg-emerald-500/10 ring-emerald-400/20',
        },
        {
          label: 'Not interested',
          value: summary.notInterestedVotes,
          icon: ThumbsDown,
          tone: 'text-rose-200 bg-secondary/10 ring-secondary/20',
        },
        {
          label: 'Total votes',
          value: summary.totalVotes,
          icon: Vote,
          tone: 'text-sky-200 bg-primary/10 ring-primary/20',
        },
        {
          label: 'Feedback entries',
          value: summary.totalFeedback,
          icon: MessageSquareText,
          tone: 'text-cyan-200 bg-cyan-500/10 ring-cyan-400/20',
        },
      ]
    : [];

  const sentimentItems = sentimentDistribution
    ? [
        {
          label: 'Positive',
          value: sentimentDistribution.positive,
          tone: 'border-emerald-400/20 bg-emerald-500/10 text-emerald-200',
        },
        {
          label: 'Neutral',
          value: sentimentDistribution.neutral,
          tone: 'border-border bg-surface-raised text-text-muted',
        },
        {
          label: 'Negative',
          value: sentimentDistribution.negative,
          tone: 'border-secondary/25 bg-secondary/10 text-rose-200',
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Button to="/founder/dashboard" variant="ghost">
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Button>
        {product && !loading && !error && (
          <Button
            variant="secondary"
            onClick={downloadReport}
            disabled={reportLoading}
          >
            {reportLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {reportLoading ? 'Generating report...' : 'Download PDF Report'}
          </Button>
        )}
      </div>

      {reportError && (
        <div className="mb-5">
          <Alert type="error" title="PDF report unavailable">
            {reportError}
          </Alert>
        </div>
      )}

      <div className="mb-6">
        <p className="text-sm font-semibold text-primary-text">Founder workspace</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-text sm:text-3xl">
          Product feedback
        </h1>
        <p className="mt-2 text-sm text-text-muted">
          Review consumer interest votes and comments for your product.
        </p>
      </div>

      {loading && <Loader label="Loading product feedback..." />}

      {!loading && error && (
        <Alert type="error" title="Feedback unavailable">
          <p>{error}</p>
          <div className="mt-3">
            <Button to="/founder/dashboard" variant="secondary" size="sm">
              Back to dashboard
            </Button>
          </div>
        </Alert>
      )}

      {!loading && !error && product && summary && (
        <>
          <Card className="overflow-hidden">
            <div className="grid sm:grid-cols-[minmax(12rem,0.8fr)_minmax(0,1.2fr)]">
              {imageUrl && !imageUnavailable ? (
                <img
                  src={imageUrl}
                  alt={product.title}
                  className="h-48 w-full bg-surface-raised object-cover sm:h-full sm:min-h-56"
                  onError={() => setImageUnavailable(true)}
                />
              ) : (
                <div className="flex min-h-48 items-center justify-center bg-surface-raised text-text-muted sm:min-h-56">
                  <ImageOff className="h-8 w-8" aria-hidden="true" />
                  <span className="sr-only">No product image available</span>
                </div>
              )}
              <div className="p-5 sm:p-7">
                <Badge tone="slate">{product.category}</Badge>
                <h2 className="mt-3 text-xl font-semibold text-text">
                  {product.title}
                </h2>
                <p className="mt-2 text-lg font-bold text-primary-text">
                  {formatCurrency(product.expectedPrice)}
                </p>
              </div>
            </div>
          </Card>

          <section className="mt-6" aria-label="Voting summary">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-text-muted">
              Actual platform data
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              {summaryItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.label} className="p-4 sm:p-5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.tone}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-2xl font-bold text-text">
                          {item.value}
                        </p>
                        <p className="text-xs font-medium text-text-muted sm:text-sm">
                          {item.label}
                        </p>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>

          <section className="mt-8" aria-labelledby="ai-insights-title">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="ai-insights-title"
                  className="flex items-center gap-2 text-xl font-semibold text-text"
                >
                  <Sparkles className="h-5 w-5 text-secondary" aria-hidden="true" />
                  AI product insights
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  AI-generated interpretations are separate from the recorded
                  platform statistics above.
                </p>
              </div>
            </div>

            <Alert type="info" className="mt-4">
              Redacted feedback text is processed by Google Gemini to generate
              these insights. Consumer account details are not sent.
            </Alert>

            {loadingInsights && (
              <div className="mt-4">
                <Loader label="Generating AI product insights..." />
              </div>
            )}

            {!loadingInsights && insightsError && (
              <div className="mt-4">
                <Alert type="error" title="AI insights unavailable">
                  <p>{insightsError}</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-3"
                    onClick={() => setInsightsRetry((attempt) => attempt + 1)}
                  >
                    <RefreshCw className="h-4 w-4" />
                    Retry
                  </Button>
                </Alert>
              </div>
            )}

            {!loadingInsights &&
              !insightsError &&
              insights?.status === 'insufficient_feedback' && (
                <div className="mt-4">
                  <EmptyState
                    icon={MessageSquareText}
                    title={
                      insightMetrics?.totalFeedback === 0
                        ? 'No feedback to analyze yet'
                        : 'More feedback is needed'
                    }
                    description={insights.message}
                  />
                </div>
              )}

            {!loadingInsights &&
              !insightsError &&
              insights?.status === 'ready' && (
                <div className="mt-5 space-y-4">
                  <Card className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold text-text">
                          Recorded product signals
                        </h3>
                        <p className="mt-1 text-sm text-text-muted">
                          Exact counts from ValidIQ records; not AI estimates.
                        </p>
                      </div>
                      <Badge tone="slate">Actual data</Badge>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        ['Interested votes', insightMetrics.interestedVotes],
                        ['Not interested votes', insightMetrics.notInterestedVotes],
                        ['Total votes', insightMetrics.totalVotes],
                        ['Feedback submissions', insightMetrics.totalFeedback],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="rounded-xl border border-border bg-surface-raised/70 px-3 py-3"
                        >
                          <p className="text-xl font-bold text-text">{value}</p>
                          <p className="mt-1 text-xs font-medium text-text-muted">
                            {label}
                          </p>
                        </div>
                      ))}
                    </div>
                  </Card>

                  <Card className="p-5 sm:p-6">
                    <h3 className="text-base font-semibold text-text">
                      Sentiment analysis
                    </h3>
                    <p className="mt-1 text-sm text-text-muted">
                      Feedback is classified individually; distribution counts
                      are calculated from those classifications.
                    </p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      {sentimentItems.map((item) => {
                        const percentage = sentimentTotal
                          ? Math.round((item.value / sentimentTotal) * 100)
                          : 0;
                        return (
                          <div
                            key={item.label}
                            className={`rounded-xl border p-4 ${item.tone}`}
                          >
                            <p className="text-sm font-semibold">{item.label}</p>
                            <p className="mt-2 text-2xl font-bold">
                              {item.value}
                              <span className="ml-2 text-sm font-medium">
                                ({percentage}%)
                              </span>
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </Card>

                  <Card className="p-5 sm:p-6">
                    <h3 className="text-base font-semibold text-text">
                      Consumer feedback summary
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-text">
                      {insights.feedbackSummary}
                    </p>
                    <h4 className="mt-5 text-sm font-semibold text-text">
                      Common themes
                    </h4>
                    {insights.commonThemes.length > 0 ? (
                      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                        {insights.commonThemes.map((theme) => (
                          <li
                            key={theme}
                            className="rounded-lg border border-primary/20 bg-primary/10 px-3 py-2 text-sm text-sky-100"
                          >
                            {theme}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-sm text-text-muted">
                        No repeated themes were established by the available feedback.
                      </p>
                    )}
                  </Card>

                  <div className="grid gap-4 lg:grid-cols-2">
                    <Card className="p-5 sm:p-6">
                      <h3 className="flex items-center gap-2 text-base font-semibold text-emerald-200">
                        <ThumbsUp className="h-4 w-4" aria-hidden="true" />
                        Product strengths
                      </h3>
                      {insights.strengths.length > 0 ? (
                        <ul className="mt-3 list-disc space-y-2 pl-5">
                          {insights.strengths.map((item) => (
                            <li key={item} className="text-sm leading-6 text-text">
                              {item}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3 text-sm text-text-muted">
                          No strengths were established by the available feedback.
                        </p>
                      )}
                    </Card>

                    <Card className="p-5 sm:p-6">
                      <h3 className="flex items-center gap-2 text-base font-semibold text-rose-200">
                        <ThumbsDown className="h-4 w-4" aria-hidden="true" />
                        Weaknesses and problems
                      </h3>
                      <h4 className="mt-3 text-sm font-medium text-text">
                        Weaknesses
                      </h4>
                      <ul className="mt-2 list-disc space-y-2 pl-5">
                        {insights.weaknesses.length > 0 ? (
                          insights.weaknesses.map((item) => (
                            <li key={item} className="text-sm leading-6 text-text">
                              {item}
                            </li>
                          ))
                        ) : (
                          <li className="text-sm text-text-muted">
                            No weaknesses were established.
                          </li>
                        )}
                      </ul>
                      <h4 className="mt-4 text-sm font-medium text-text">
                        Frequently mentioned problems
                      </h4>
                      <ul className="mt-2 list-disc space-y-2 pl-5">
                        {insights.recurringProblems.length > 0 ? (
                          insights.recurringProblems.map((item) => (
                            <li key={item} className="text-sm leading-6 text-text">
                              {item}
                            </li>
                          ))
                        ) : (
                          <li className="text-sm text-text-muted">
                            No recurring problems were established.
                          </li>
                        )}
                      </ul>
                    </Card>
                  </div>

                  <Card className="p-5 sm:p-6">
                    <h3 className="flex items-center gap-2 text-base font-semibold text-sky-200">
                      <Lightbulb className="h-4 w-4" aria-hidden="true" />
                      Practical improvement suggestions
                    </h3>
                    {insights.improvementSuggestions.length > 0 ? (
                      <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-text">
                        {insights.improvementSuggestions.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ol>
                    ) : (
                      <p className="mt-3 text-sm text-text-muted">
                        No specific improvements were supported by the available feedback.
                      </p>
                    )}
                  </Card>

                  <Card className="border-secondary/25 bg-secondary/5 p-5 shadow-surface sm:p-6">
                    <h3 className="text-base font-semibold text-rose-100">
                      Overall product validation
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-text">
                      {insights.overallValidation}
                    </p>
                    <p className="mt-3 border-t border-secondary/20 pt-3 text-xs leading-5 text-text-muted">
                      {insights.evidenceNote} Analyzed {insights.feedbackAnalyzed} of{' '}
                      {insightMetrics.totalFeedback} feedback submissions after
                      local identifier redaction.
                      {insights.feedbackSampled
                        ? ' Only the latest 100 submissions were considered.'
                        : ''}
                    </p>
                  </Card>
                </div>
              )}
          </section>

          <section className="mt-8" aria-labelledby="consumer-feedback-title">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="consumer-feedback-title"
                  className="text-lg font-semibold text-text"
                >
                  Consumer feedback
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  Comments are shown without consumer account details.
                </p>
              </div>
              <Badge tone="slate">
                {summary.totalFeedback}{' '}
                {summary.totalFeedback === 1 ? 'entry' : 'entries'}
              </Badge>
            </div>

            {feedback.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={MessageSquareText}
                  title="No feedback yet"
                  description="Consumer comments for this product will appear here."
                />
              </div>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {feedback.map((item) => (
                  <Card key={item._id} className="p-5">
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-text">
                      {item.feedback}
                    </p>
                    <p className="mt-4 border-t border-border pt-3 text-xs text-text-muted">
                      Submitted {formatDate(item.createdAt)}
                      {item.updatedAt &&
                      new Date(item.updatedAt).getTime() !==
                        new Date(item.createdAt).getTime()
                        ? ` · Edited ${formatDate(item.updatedAt)}`
                        : ''}
                    </p>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
