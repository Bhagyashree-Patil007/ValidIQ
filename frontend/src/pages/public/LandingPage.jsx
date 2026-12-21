import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  CircleDollarSign,
  MessageSquareText,
  Rocket,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  TrendingUp,
  Users,
  BookmarkCheck,
  Search,
  Layers,
} from 'lucide-react';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import Card from '../../components/common/Card.jsx';
import { PRODUCT_CATEGORIES } from '../../utils/constants.js';

const features = [
  {
    icon: ThumbsUp,
    title: 'Consumer Voting',
    description:
      'Collect clean, duplicate-free interest votes so you can immediately measure whether people want your idea.',
  },
  {
    icon: MessageSquareText,
    title: 'Structured Feedback',
    description:
      'Capture written reviews, likes, dislikes, and practical improvement suggestions tied directly to each product.',
  },
  {
    icon: CircleDollarSign,
    title: 'Price Sensitivity Insights',
    description:
      'Learn what price ranges consumers are actually comfortable paying before locking in your manufacturing or launch price.',
  },
  {
    icon: BookmarkCheck,
    title: 'Pre-Order Interest Signals',
    description:
      'Track genuine purchase intent with zero payment friction—strictly expression of interest, no checkout required.',
  },
  {
    icon: BarChart3,
    title: 'Interactive Analytics',
    description:
      'Monitor vote ratios, feedback volume, pricing distribution, and demand trends inside a clear founder dashboard.',
  },
  {
    icon: BrainCircuit,
    title: 'Gemini AI Validation Reports',
    description:
      'Turn raw consumer reviews into sentiment breakdowns, repeated complaints, and prioritized launch recommendations.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Publish your concept',
    description:
      'Share your product title, category, expected price, description, and visuals in minutes.',
  },
  {
    number: '02',
    title: 'Gather real signals',
    description:
      'Consumers browse, vote, submit likes/dislikes, pick preferred price ranges, and express pre-order interest.',
  },
  {
    number: '03',
    title: 'Analyze with Gemini AI',
    description:
      'Review measured stats alongside AI-summarized sentiment, common complaints, and improvement ideas.',
  },
  {
    number: '04',
    title: 'Launch with clarity',
    description:
      'Refine features and pricing before investing heavily in development, inventory, or marketing.',
  },
];

export default function LandingPage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border bg-transparent">
        <div className="pointer-events-none absolute inset-0 bg-grid-slate opacity-40 [mask-image:radial-gradient(ellipse_at_top,white_35%,transparent_75%)]" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-32 bottom-0 h-72 w-72 rounded-full bg-secondary/5 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 lg:px-8 lg:pb-28 lg:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left column */}
            <div className="animate-fade-in-up lg:col-span-7">
              <Badge tone="indigo" className="mb-5">
                <Sparkles className="h-3.5 w-3.5" />
                AI-Assisted Product Validation
              </Badge>

              <h1 className="text-4xl font-extrabold tracking-tight text-text sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
                Validate your product idea{' '}
                <span className="text-primary-text">
                  before you build it.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-text-muted sm:text-lg">
                Connect with real consumers to test demand, discover preferred price
                ranges, collect structured feedback, and turn reviews into clear
                actionable recommendations powered by Google Gemini AI.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Button size="lg" to="/register?role=founder">
                  Launch a concept
                  <ArrowRight className="h-4.5 w-4.5" />
                </Button>
                <Button variant="secondary" size="lg" to="/how-it-works">
                  See how it works
                </Button>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-text-muted">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Role-based Founder & Consumer access
                </span>
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-secondary" />
                  No payments required for pre-orders
                </span>
              </div>
            </div>

            {/* Right column — Illustrative Preview Snapshot */}
            <div className="lg:col-span-5">
              <Card className="relative rounded-3xl p-6 shadow-surface">
                <div className="mb-4 flex items-center justify-between border-b border-border pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary-text">
                      Illustrative Preview
                    </p>
                    <h2 className="mt-0.5 text-base font-bold text-text">
                      Validation Snapshot
                    </h2>
                  </div>
                  <Badge tone="slate">Sample UI</Badge>
                </div>

                <div className="space-y-4">
                  {/* Mock metric row */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-border bg-surface-raised/70 p-3">
                      <p className="text-[11px] font-medium text-text-muted">Interest</p>
                      <p className="mt-1 text-xl font-bold text-text">84%</p>
                    </div>
                    <div className="rounded-xl border border-border bg-surface-raised/70 p-3">
                      <p className="text-[11px] font-medium text-text-muted">Target Price</p>
                      <p className="mt-1 text-xl font-bold text-text">$29–39</p>
                    </div>
                    <div className="rounded-xl border border-border bg-surface-raised/70 p-3">
                      <p className="text-[11px] font-medium text-text-muted">Pre-Orders</p>
                      <p className="mt-1 text-xl font-bold text-secondary">62</p>
                    </div>
                  </div>

                  {/* Sentiment bar */}
                  <div className="rounded-xl border border-border bg-background-secondary/75 p-4">
                    <div className="mb-2 flex items-center justify-between text-xs font-medium text-text-muted">
                      <span>Feedback Sentiment Mix</span>
                      <span className="text-text-muted">Example</span>
                    </div>
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-surface-raised">
                      <div className="w-[68%] bg-emerald-500" />
                      <div className="w-[20%] bg-amber-400" />
                      <div className="w-[12%] bg-rose-400" />
                    </div>
                    <div className="mt-2.5 flex justify-between text-[11px] text-text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        Positive
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-amber-400" />
                        Neutral
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-rose-400" />
                        Negative
                      </span>
                    </div>
                  </div>

                  {/* AI summary box */}
                  <div className="rounded-xl border border-secondary/25 bg-gradient-to-br from-secondary/10 via-primary/5 to-surface-raised/70 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-secondary">
                      <BrainCircuit className="h-4 w-4" />
                      AI Summary Insight (Example)
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-text">
                      Consumers appreciate the minimal design and portability. Repeated
                      requests focus on adding a travel pouch and keeping launch pricing
                      under $40.
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Strip */}
      <section className="border-y border-border bg-background-secondary/65 py-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-4 px-4 text-xs font-semibold uppercase tracking-wider text-text-muted sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary-text" />8 Product Categories
          </span>
          <span className="inline-flex items-center gap-2">
            <Users className="h-4 w-4 text-secondary" />
            Founder & Consumer Roles
          </span>
          <span className="inline-flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary-text" />
            Measured Demand Analytics
          </span>
          <span className="inline-flex items-center gap-2">
            <BrainCircuit className="h-4 w-4 text-secondary" />
            Google Gemini AI Insights
          </span>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge tone="indigo">Platform Features</Badge>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-text sm:text-4xl">
              Everything you need to test demand with confidence
            </h2>
            <p className="mt-4 text-base text-text-muted">
              Replace guesswork with real consumer signals, clear pricing data, and
              AI-structured improvement reports.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} hover className="p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary-text ring-1 ring-inset ring-primary/25">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-text">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-text-muted">
                    {feature.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quick Process Section */}
      <section className="border-y border-border bg-transparent py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl">
              <Badge tone="slate">Validation Flow</Badge>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-text sm:text-4xl">
                From rough idea to launch-ready direction
              </h2>
            </div>
            <Button variant="secondary" to="/how-it-works">
              Explore full process
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <div
                key={step.number}
                className="ui-card rounded-2xl p-6"
              >
                <span className="text-sm font-bold text-primary-text">{step.number}</span>
                <h3 className="mt-3 text-base font-semibold text-text">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Founder vs Consumer Split */}
      <section className="py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2">
            {/* Founders */}
            <div className="relative overflow-hidden rounded-3xl border border-primary/25 bg-gradient-to-br from-surface/95 via-background-secondary/90 to-surface-raised/85 p-8 text-text shadow-surface backdrop-blur-xl sm:p-10">
              <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary-text ring-1 ring-inset ring-primary/25">
                <Rocket className="h-6 w-6" />
              </div>
              <h3 className="mt-6 text-2xl font-bold tracking-tight text-text">For Founders</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">
                Pitch concepts early, track honest demand signals, and let Gemini AI
                highlight what to improve before spending on production.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-text">
                {[
                  'Create, edit & manage product ideas with images',
                  'Track votes, price ranges & pre-order interest',
                  'View Recharts analytics built from real DB records',
                  'Generate structured AI validation reports',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary-text" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <Button to="/register?role=founder">
                  Join as Founder
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Consumers */}
            <div className="relative overflow-hidden rounded-3xl border border-secondary/20 bg-gradient-to-br from-surface/90 via-background-secondary/85 to-surface-raised/80 p-8 shadow-surface backdrop-blur-xl sm:p-10">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary/10 text-secondary ring-1 ring-inset ring-secondary/25">
                <Search className="h-6 w-6" />
              </div>
              <h3 className="mt-6 text-2xl font-bold tracking-tight text-text">
                For Consumers
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">
                Discover upcoming products, shape the features you actually want, and
                signal fair pricing—without buying anything upfront.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-text">
                {[
                  'Browse, search & filter ideas across 8 categories',
                  'Vote on products and share honest suggestions',
                  'Submit comfortable price ranges & pre-order interest',
                  'Track all of your voting and feedback activity',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <Button variant="secondary" to="/register?role=consumer">
                  Join as Consumer
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="border-t border-border bg-transparent py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
              Built for ideas across every category
            </h2>
            <p className="mt-3 text-sm text-text-muted">
              An extensible category system designed to grow as your platform expands.
            </p>
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            {PRODUCT_CATEGORIES.map((category) => (
              <span
                key={category}
                className="rounded-full border border-border bg-surface-raised/65 px-4 py-2 text-sm font-medium text-text-muted transition-colors hover:border-secondary/40 hover:bg-secondary/10 hover:text-secondary"
              >
                {category}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-surface/95 via-background-secondary/90 to-surface-raised/90 px-6 py-14 text-center text-text shadow-surface backdrop-blur-xl sm:px-12">
            <div className="pointer-events-none absolute -left-20 -top-20 h-60 w-60 rounded-full bg-primary/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-secondary/10 blur-3xl" />
            <div className="relative">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Ready to validate smarter?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base text-text-muted">
                Create your founder or consumer account layout today and get ready to turn
                early feedback into stronger product launches.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3.5">
                <Button to="/register" size="lg">
                  Create free account
                  <ArrowRight className="h-4.5 w-4.5" />
                </Button>
                <Button to="/how-it-works" size="lg" variant="secondary">
                  Learn how it works
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
