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
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
        <div className="pointer-events-none absolute inset-0 bg-grid-slate [mask-image:radial-gradient(ellipse_at_top,white_35%,transparent_75%)]" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 lg:px-8 lg:pb-28 lg:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left column */}
            <div className="animate-fade-in-up lg:col-span-7">
              <Badge tone="indigo" className="mb-5">
                <Sparkles className="h-3.5 w-3.5" />
                AI-Assisted Product Validation
              </Badge>

              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
                Validate your product idea{' '}
                <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  before you build it.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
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

              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-500">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Role-based Founder & Consumer access
                </span>
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-indigo-500" />
                  No payments required for pre-orders
                </span>
              </div>
            </div>

            {/* Right column — Illustrative Preview Snapshot */}
            <div className="lg:col-span-5">
              <div className="relative rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl shadow-slate-900/5">
                <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                      Illustrative Preview
                    </p>
                    <h2 className="mt-0.5 text-base font-bold text-slate-900">
                      Validation Snapshot
                    </h2>
                  </div>
                  <Badge tone="slate">Sample UI</Badge>
                </div>

                <div className="space-y-4">
                  {/* Mock metric row */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-inset ring-slate-200/70">
                      <p className="text-[11px] font-medium text-slate-500">Interest</p>
                      <p className="mt-1 text-xl font-bold text-slate-900">84%</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-inset ring-slate-200/70">
                      <p className="text-[11px] font-medium text-slate-500">Target Price</p>
                      <p className="mt-1 text-xl font-bold text-slate-900">$29–39</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-inset ring-slate-200/70">
                      <p className="text-[11px] font-medium text-slate-500">Pre-Orders</p>
                      <p className="mt-1 text-xl font-bold text-indigo-600">62</p>
                    </div>
                  </div>

                  {/* Sentiment bar */}
                  <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-4">
                    <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-600">
                      <span>Feedback Sentiment Mix</span>
                      <span className="text-slate-400">Example</span>
                    </div>
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div className="w-[68%] bg-emerald-500" />
                      <div className="w-[20%] bg-amber-400" />
                      <div className="w-[12%] bg-rose-400" />
                    </div>
                    <div className="mt-2.5 flex justify-between text-[11px] text-slate-500">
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
                  <div className="rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/90 to-violet-50/60 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
                      <BrainCircuit className="h-4 w-4" />
                      AI Summary Insight (Example)
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700">
                      Consumers appreciate the minimal design and portability. Repeated
                      requests focus on adding a travel pouch and keeping launch pricing
                      under $40.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Strip */}
      <section className="border-b border-slate-200/70 bg-slate-50 py-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-4 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2">
            <Layers className="h-4 w-4 text-indigo-500" />8 Product Categories
          </span>
          <span className="inline-flex items-center gap-2">
            <Users className="h-4 w-4 text-indigo-500" />
            Founder & Consumer Roles
          </span>
          <span className="inline-flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-indigo-500" />
            Measured Demand Analytics
          </span>
          <span className="inline-flex items-center gap-2">
            <BrainCircuit className="h-4 w-4 text-indigo-500" />
            Google Gemini AI Insights
          </span>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge tone="indigo">Platform Features</Badge>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Everything you need to test demand with confidence
            </h2>
            <p className="mt-4 text-base text-slate-600">
              Replace guesswork with real consumer signals, clear pricing data, and
              AI-structured improvement reports.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} hover className="p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quick Process Section */}
      <section className="border-y border-slate-200/70 bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl">
              <Badge tone="slate">Validation Flow</Badge>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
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
                className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6"
              >
                <span className="text-sm font-bold text-indigo-600">{step.number}</span>
                <h3 className="mt-3 text-base font-semibold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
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
            <div className="relative overflow-hidden rounded-3xl bg-slate-900 p-8 text-white shadow-xl sm:p-10">
              <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-indigo-500/20 blur-3xl" />
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600/20 text-indigo-300 ring-1 ring-inset ring-indigo-500/30">
                <Rocket className="h-6 w-6" />
              </div>
              <h3 className="mt-6 text-2xl font-bold tracking-tight">For Founders</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Pitch concepts early, track honest demand signals, and let Gemini AI
                highlight what to improve before spending on production.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-200">
                {[
                  'Create, edit & manage product ideas with images',
                  'Track votes, price ranges & pre-order interest',
                  'View Recharts analytics built from real DB records',
                  'Generate structured AI validation reports',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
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
            <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100">
                <Search className="h-6 w-6" />
              </div>
              <h3 className="mt-6 text-2xl font-bold tracking-tight text-slate-900">
                For Consumers
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Discover upcoming products, shape the features you actually want, and
                signal fair pricing—without buying anything upfront.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-700">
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
      <section className="border-t border-slate-200/70 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Built for ideas across every category
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              An extensible category system designed to grow as your platform expands.
            </p>
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            {PRODUCT_CATEGORIES.map((category) => (
              <span
                key={category}
                className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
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
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 px-6 py-14 text-center text-white shadow-xl shadow-indigo-900/15 sm:px-12">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to validate smarter?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base text-indigo-100">
              Create your founder or consumer account layout today and get ready to turn
              early feedback into stronger product launches.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3.5">
              <Button
                to="/register"
                size="lg"
                className="bg-white text-indigo-700 hover:bg-indigo-50"
              >
                Create free account
                <ArrowRight className="h-4.5 w-4.5" />
              </Button>
              <Button
                to="/how-it-works"
                size="lg"
                variant="ghost"
                className="text-white ring-1 ring-inset ring-white/30 hover:bg-white/10 hover:text-white"
              >
                Learn how it works
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
