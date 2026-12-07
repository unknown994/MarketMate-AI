import { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BriefcaseBusiness,
  Check,
  Camera,
  ChevronDown,
  CircleHelp,
  Menu,
  MessageCircle,
  Megaphone,
  Sparkles,
  Target,
  WandSparkles,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { HeroScene } from '../components/HeroScene';
import { demoModeEnabled } from '../lib/firebase';

const currentYear = new Date().getFullYear();

const featureCards = [
  {
    number: '01',
    icon: WandSparkles,
    title: 'Create content that sounds like you',
    copy: 'Turn a product idea into platform-ready captions, stories, and offers in a few thoughtful prompts.',
    className: 'feature-lilac',
  },
  {
    number: '02',
    icon: Target,
    title: 'Know who you’re speaking to',
    copy: 'Explore potential customer groups and useful messaging angles, clearly labeled as AI hypotheses.',
    className: 'feature-peach',
  },
  {
    number: '03',
    icon: BarChart3,
    title: 'Learn from what you measure',
    copy: 'Bring in your own campaign results, see the important ratios, and make your next move with context.',
    className: 'feature-sage',
  },
];

const steps = [
  ['Tell us about your business', 'A few details help MarketMate make recommendations that fit your work.'],
  ['Choose what you want to grow', 'Pick an objective, product, audience, or campaign you want to work on.'],
  ['Make it yours and measure', 'Review the AI draft, make it your own, then track the results you actually collect.'],
];

const faqs = [
  {
    question: 'Do I need marketing experience to use MarketMate?',
    answer: 'No. The workflows explain each step in plain language and keep the inputs focused on your business.',
  },
  {
    question: 'Does MarketMate publish directly to social media?',
    answer: 'Not currently. You can create, edit, save, and copy content, but publishing integrations are not enabled.',
  },
  {
    question: 'Are audience suggestions verified customer data?',
    answer: 'No. AI audience suggestions are hypotheses to help you think through potential segments, not verified demographics or customer records.',
  },
  {
    question: 'Can I try the product before connecting Firebase?',
    answer: demoModeEnabled
      ? 'Yes. Demo mode stores your workspace in this browser only. Create an account for a cloud-backed workspace.'
      : 'The local demo is only available during development. Create an account to use the production workspace.',
  },
];

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="landing">
      <section className="hero" id="top">
        <HeroScene />
        <div className="hero-vignette" />
        <header className="landing-header">
          <Link className="landing-brand" to="/">
            <span className="brand-mark"><Sparkles size={16} /></span>
            <span>MarketMate <b>AI</b></span>
          </Link>
          <nav className={`landing-nav${menuOpen ? ' open' : ''}`} aria-label="Main navigation">
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
            <a href="#getting-started" onClick={() => setMenuOpen(false)}>Getting started</a>
            <Link to="/login" className="nav-login" onClick={() => setMenuOpen(false)}>Sign in</Link>
          </nav>
          <div className="landing-actions">
            <Link className="nav-cta" to="/register">Get started <ArrowUpRight size={14} /></Link>
          </div>
          <button
            type="button"
            className="landing-menu-button"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </header>

        <div className="hero-center">
          <div className="hero-glass">
            <p className="hero-kicker">Your business deserves better marketing.</p>
            <h1>MarketMate <span>AI</span></h1>
            <p className="hero-copy">
              Create smarter campaigns, understand your customers, and grow your business with your AI-powered marketing assistant.
            </p>
            <div className="hero-buttons">
              <Link className="button button-cream" to="/register">
                Get started <ArrowRight size={15} />
              </Link>
              <a className="hero-secondary" href="#features">
                Explore features <ArrowDown size={14} />
              </a>
            </div>
          </div>
        </div>

        <div className="hero-bottom-note">
          <span className="note-dot" />
          Marketing clarity, made for small business
        </div>
        <a className="scroll-cue" href="#intro" aria-label="Scroll to learn more">
          <ArrowDown size={15} />
        </a>
      </section>

      <main>
        <section className="intro-section section-wrap" id="intro">
          <div className="intro-mark"><Sparkles size={19} /></div>
          <p className="eyebrow">A little more breathing room</p>
          <h2>Big-picture marketing.<br /><span>Without the big-agency price.</span></h2>
          <p className="section-lead">
            MarketMate is a practical AI marketing assistant for local shops, cafés, makers, and independent businesses. Bring your ideas; we’ll help turn them into a plan.
          </p>
          <div className="intro-note">
            <span>Made for real small-business days</span>
            <span className="note-separator" />
            <span>No marketing team required</span>
          </div>
        </section>

        <section className="how-section" id="how-it-works">
          <div className="section-wrap">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Simple by design</p>
                <h2>From “what if?”<br />to “let’s try it.”</h2>
              </div>
              <p className="section-lead">A clear, guided workflow keeps the marketing work manageable—one useful next step at a time.</p>
            </div>
            <div className="steps-grid">
              {steps.map(([title, copy], index) => (
                <article className="step-card" key={title}>
                  <span className="step-number">0{index + 1}</span>
                  <div className={`step-illustration step-illustration-${index + 1}`}>
                    {index === 0 ? <BriefcaseIllustration /> : index === 1 ? <Sparkles size={32} /> : <Check size={30} />}
                  </div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="features-section section-wrap" id="features">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Your everyday marketing toolkit</p>
              <h2>Useful tools.<br /><span>Clear next steps.</span></h2>
            </div>
            <Link to="/register" className="text-link">Explore your workspace <ArrowRight size={16} /></Link>
          </div>
          <div className="features-grid">
            {featureCards.map(({ number, icon: Icon, title, copy, className }) => (
              <article className={`feature-card ${className}`} key={number}>
                <div className="feature-top">
                  <span className="feature-icon"><Icon size={20} /></span>
                  <span className="feature-index">{number}</span>
                </div>
                <h3>{title}</h3>
                <p>{copy}</p>
                <Link to="/register" aria-label={`Try ${title}`}><ArrowUpRight size={18} /></Link>
              </article>
            ))}
          </div>
        </section>

        <section className="autopilot-section">
          <div className="autopilot-orbit"><div /><div /><div /><Sparkles size={24} /></div>
          <div className="autopilot-copy">
            <p className="eyebrow">Your thoughtful co-pilot</p>
            <h2>Meet your AI<br />marketing autopilot.</h2>
            <p>Start with a product, your goal, and the budget you have in mind. Get a draft strategy with content ideas, a simple schedule, and KPIs worth tracking.</p>
            <ul>
              <li><Check size={15} /> Built around your business details</li>
              <li><Check size={15} /> Every audience idea marked as a hypothesis</li>
              <li><Check size={15} /> Always reviewed and approved by you</li>
            </ul>
            <Link className="button button-dark" to="/register">Build a strategy <ArrowRight size={15} /></Link>
          </div>
        </section>

        <section className="benefits-section section-wrap">
          <div className="benefit-copy">
            <p className="eyebrow">For the people doing it all</p>
            <h2>More time for<br />the work you love.</h2>
            <p className="section-lead">Spend less time staring at a blank page. Keep your campaigns, content, and ideas together in one calm, practical workspace.</p>
            <Link to="/register" className="text-link">See what you can make <ArrowRight size={16} /></Link>
          </div>
          <div className="benefit-list">
            <article><span><Camera size={18} /></span><div><h3>One idea, many formats</h3><p>Draft platform-aware captions, stories, and messages from a single brief.</p></div></article>
            <article><span><Target size={18} /></span><div><h3>Audience ideas with context</h3><p>Explore possible customer needs without confusing hypotheses for research data.</p></div></article>
            <article><span><BarChart3 size={18} /></span><div><h3>Numbers you can trust</h3><p>Enter your own results and see exactly how key campaign ratios are calculated.</p></div></article>
            <article><span><MessageCircle size={18} /></span><div><h3>Made for local businesses</h3><p>Simple language and focused workflows, without agency jargon.</p></div></article>
          </div>
        </section>

        <section className="categories-section">
          <div className="section-wrap">
            <p className="eyebrow">A little room for every kind of business</p>
            <h2>From your neighborhood<br />to everyone’s feed.</h2>
            <div className="category-pills">
              {['Cafés & restaurants', 'Local shops', 'Beauty & wellness', 'Makers & artists', 'Freelancers', 'Home services', 'Small online stores', 'And your next idea'].map((category) => (
                <span key={category}>{category}</span>
              ))}
            </div>
          </div>
        </section>

        <section className="workflow-section section-wrap" id="workflow">
          <div className="workflow-card">
            <div>
              <p className="eyebrow">A sample workflow</p>
              <h2>From a new menu<br />item to a small launch.</h2>
              <p>Describe the seasonal drink, choose “local visits,” and draft a week of Instagram and WhatsApp ideas. Review the content, set your budget, and record the results yourself.</p>
              <Link className="text-link" to="/register">Try the workflow <ArrowRight size={16} /></Link>
            </div>
            <div className="workflow-timeline">
              <div><span className="timeline-icon"><BriefcaseBusiness size={15} /></span><span><b>Describe</b><small>Seasonal drink · local café</small></span><i>01</i></div>
              <div><span className="timeline-icon timeline-icon-violet"><WandSparkles size={15} /></span><span><b>Draft</b><small>Social posts · short launch plan</small></span><i>02</i></div>
              <div><span className="timeline-icon timeline-icon-peach"><Megaphone size={15} /></span><span><b>Plan</b><small>Choose channels · set a budget</small></span><i>03</i></div>
              <div><span className="timeline-icon timeline-icon-sage"><BarChart3 size={15} /></span><span><b>Learn</b><small>Enter real results · refine the next one</small></span><i>04</i></div>
            </div>
          </div>
        </section>

        <section className="pricing-section section-wrap" id="getting-started">
          <p className="eyebrow">Getting started</p>
          <h2>Set up your<br /><span>marketing workspace.</span></h2>
          <p className="section-lead">
            {demoModeEnabled
              ? 'Explore in local demo mode, or create an account to save your work in a cloud workspace.'
              : 'Create an account to save your marketing work and use AI-powered suggestions.'}
          </p>
          <div className="pricing-grid">
            {demoModeEnabled && (
              <article className="price-card">
                <span className="price-plan">Local demo</span>
                <h3>Explore at your pace</h3>
                <p>Use a local browser workspace to see how MarketMate fits your routine.</p>
                <ul><li><Check size={15} /> Business profile and campaigns</li><li><Check size={15} /> Local content library</li><li><Check size={15} /> Clearly marked AI demo mode</li></ul>
                <Link className="button button-outline" to="/register">Try demo mode <ArrowRight size={15} /></Link>
              </article>
            )}
            <article className="price-card price-card-featured">
              <span className="price-plan">Your workspace</span>
              <h3>Keep your marketing work together</h3>
              <p>Save business details, campaign plans, and content drafts in your account.</p>
              <ul><li><Check size={15} /> Email-verified account access</li><li><Check size={15} /> Cloud-saved workspace and drafts</li><li><Check size={15} /> AI suggestions tailored to your business</li></ul>
              <Link className="button button-dark" to="/register">Create an account <ArrowRight size={15} /></Link>
            </article>
          </div>
        </section>

        <section className="faq-section">
          <div className="section-wrap faq-layout">
            <div>
              <p className="eyebrow">Good to know</p>
              <h2>A few things<br />you might wonder.</h2>
              <p className="section-lead">Review these answers or see the sample workflow for a quick overview.</p>
              <a className="text-link" href="#workflow">See the sample workflow <ArrowUpRight size={15} /></a>
            </div>
            <div className="faq-list">
              {faqs.map(({ question, answer }) => (
                <details key={question}>
                  <summary><span>{question}</span><ChevronDown size={17} /></summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <Link className="landing-brand" to="/"><span className="brand-mark"><Sparkles size={15} /></span><span>MarketMate <b>AI</b></span></Link>
        <p>Professional marketing intelligence, made simple.</p>
        <div><a href="#features">Features</a><a href="#getting-started">Getting started</a><Link to="/login">Sign in</Link></div>
        <span className="footer-copy">© {currentYear} MarketMate AI</span>
      </footer>
    </div>
  );
}

function BriefcaseIllustration() {
  return (
    <div className="briefcase-illustration">
      <BriefcaseBusiness size={28} />
      <CircleHelp size={13} />
    </div>
  );
}
