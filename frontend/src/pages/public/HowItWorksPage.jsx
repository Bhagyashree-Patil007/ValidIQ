import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  CircleDollarSign,
  FileCheck2,
  Lightbulb,
  MessageSquareText,
  ShieldCheck,
  ThumbsUp,
  Users,
  BookmarkCheck,
} from 'lucide-react';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import Card from '../../components/common/Card.jsx';

const founderSteps = [
  {
    step: 'Step 1',
    icon: Lightbulb,
    title: 'Post Your Product Idea',
    description:
      'Add a clear title, description, image, category, and expected launch price. Only you can edit or delete your own products.',
  },
  {
    step: 'Step 2',
    icon: Users,
    title: 'Reach Real Consumers',
    description:
      'Your concept appears in the Explore feed where consumers can search, filter by category, and inspect product details.',
  },
  {
    step: 'Step 3',
    icon: BarChart3,
    title: 'Review Validation Metrics',
    description:
      'Monitor total votes, positive interest percentage, preferred price ranges, and duplicate-free pre-order interest counts.',
  },
  {
    step: 'Step 4',
    icon: BrainCircuit,
    title: 'Generate AI Validation Report',
    description:
      'Run Google Gemini AI on your actual database feedback to uncover sentiment trends, repeated complaints, and practical improvements.',
  },
];

const signals = [
  {
    icon: ThumbsUp,
    title: 'Interest Votes',
    detail: 'One vote per consumer per product (updateable if opinions change).',
  },
  {
    icon: MessageSquareText,
    title: 'Structured Feedback',
    detail: 'Written reviews capturing likes, dislikes, and feature suggestions.',
  },
  {
    icon: CircleDollarSign,
    title: 'Price Preferences',
    detail: 'Consumer-selected target price ranges compared with your expected price.',
  },
  {
    icon: BookmarkCheck,
    title: 'Pre-Order Interest',
    detail: 'Future purchase intent only — no payments or transactions are collected.',
  },
];

const reportContents = [
  'Overall measured consumer interest',
  'Positive, neutral & negative feedback trends',
  'Most appreciated product features',
  'Repeated complaints & friction points',
  'Suggested pre-launch improvements',
  'Price preference insights',
  'Pre-order demand summary',
  'Actionable AI-generated recommendations',
];

export default function HowItWorksPage() {
  return (
    <div>
      {/* Header */}
      <section className="border-b border-slate-200/70 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <Badge tone="indigo">How ValidIQ Works</Badge>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            A clear, honest workflow for product validation
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            We separate real, measured consumer statistics from AI-generated
            interpretations so you always know what people actually said—and why it
            matters.
          </p>
        </div>
      </section>

      {/* Step-by-Step Timeline */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Four steps from idea to insight
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {founderSteps.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} className="p-7">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                        {item.step}
                      </span>
                      <h3 className="mt-1 text-lg font-semibold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Validation Signals */}
      <section className="border-y border-slate-200/70 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge tone="slate">Data Integrity</Badge>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              The four core validation signals
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              Every signal is stored in MongoDB with server-side validation and
              duplicate protection.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {signals.map((signal) => {
              const Icon = signal.icon;
              return (
                <div
                  key={signal.title}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50 p-6"
                >
                  <Icon className="h-6 w-6 text-indigo-600" />
                  <h3 className="mt-4 text-base font-semibold text-slate-900">
                    {signal.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {signal.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* AI Principles & Report Structure */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Badge tone="indigo">Responsible AI</Badge>
              <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                How Google Gemini AI supports your decisions
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                Our backend AI service (coming in Phase 9) uses the official Google
                GenAI SDK with your API key kept strictly on the server—never exposed
                to the browser.
              </p>

              <div className="mt-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                  <p className="text-sm text-slate-700">
                    Uses only real stored feedback—never invents votes or reviews.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <FileCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <p className="text-sm text-slate-700">
                    Clearly separates measured statistics from AI interpretations.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <BrainCircuit className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" />
                  <p className="text-sm text-slate-700">
                    Never sends passwords or unnecessary personal details to the AI
                    model.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <Card className="bg-slate-900 p-8 text-white border-slate-800">
                <h3 className="text-lg font-semibold">
                  What goes inside an AI Validation Report
                </h3>
                <p className="mt-1.5 text-sm text-slate-400">
                  Generated on demand for founders and cached to minimize unnecessary
                  API usage.
                </p>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {reportContents.map((item, idx) => (
                    <div
                      key={item}
                      className="flex items-start gap-3 rounded-xl bg-slate-800/70 p-3.5 ring-1 ring-inset ring-slate-700/70"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-xs font-bold text-indigo-300">
                        {idx + 1}
                      </span>
                      <span className="text-sm text-slate-200">{item}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>

          <div className="mt-14 text-center">
            <Button size="lg" to="/register">
              Start building your validation profile
              <ArrowRight className="h-4.5 w-4.5" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
