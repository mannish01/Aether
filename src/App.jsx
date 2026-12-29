import React, { useState, useEffect } from 'react';
import {
  Image as ImageIcon,
  Map as MapIcon,
  Mic,
  Wand2,
  Music,
  Film,
  Download,
  Check,
  X,
  ArrowDown,
  Monitor,
  Terminal,
  Laptop,
  Sparkles,
  Shield,
  Zap,
} from 'lucide-react';
import Navbar3D from './components/Navbar3D.jsx';
import PinButton from './components/ui/PinButton.jsx';
import MorphText from './components/ui/MorphText.jsx';
import ScrollFillText from './components/ui/ScrollFillText.jsx';
import DeskComputer from './components/pinui/DeskComputer.jsx';
import ThinkingTimeline from './components/pinui/ThinkingTimeline.jsx';
import OdometerNumber from './components/pinui/OdometerNumber.jsx';
import PromptDemo from './components/pinui/PromptDemo.jsx';
import PixiHeroField from './components/PixiHeroField.jsx';
import FaqSection from './components/FaqSection.jsx';
import PixelLogo from './components/ui/PixelLogo.jsx';

function detectOS() {
  if (typeof navigator === 'undefined') return 'linux';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('mac')) return 'mac';
  if (ua.includes('win')) return 'windows';
  return 'linux';
}

const FEATURES = [
  {
    id: '01',
    Icon: ImageIcon,
    title: 'Archival Intelligence',
    desc: 'Every line of your script automatically pulls high-resolution public-domain photos and records clean attribution credits.',
  },
  {
    id: '02',
    Icon: MapIcon,
    title: 'Procedural Cartography',
    desc: 'Mention a city, border, or route in narration and Aether plots pins, camera zooms, and animated great-circle arcs automatically.',
  },
  {
    id: '03',
    Icon: Mic,
    title: 'Voice-Locked Cuts',
    desc: 'Drop in your recorded voice-over or TTS track. Words, captions, and visual cuts snap precisely to every spoken beat.',
  },
  {
    id: '04',
    Icon: Wand2,
    title: 'Agentic Shot Editing',
    desc: 'Click any clip and tell the agent: “show Berlin on the map” or “make it tighter”. Everything else stays untouched with full undo.',
  },
  {
    id: '05',
    Icon: Music,
    title: 'Auto-Ducked Score & SFX',
    desc: 'Atmospheric documentary beds and subtle transitions sit naturally underneath your voice without drowning a single word.',
  },
  {
    id: '06',
    Icon: Film,
    title: 'Local GPU Rendering',
    desc: 'No cloud queues, no watermarks. Export crisp 1080p and 4K MP4 films straight from your own machine.',
  },
];

const SHOWCASE_GENRES = [
  {
    title: 'True Crime',
    meta: 'Monochrome archives · Slow push-ins · Serif captions',
    sample: 'The Missing Mona Lisa (1911)',
    glow: 'from-[#f59e0b]/25 via-[#0d1118] to-[#07090d]',
    tag: 'Investigative',
  },
  {
    title: 'Map Wars',
    meta: 'High-contrast geopolitics · Animated routes · Crisp cuts',
    sample: 'The Berlin Airlift (1948)',
    glow: 'from-[#2363f5]/35 via-[#0d1118] to-[#07090d]',
    tag: 'Geopolitics',
  },
  {
    title: 'Deep History',
    meta: 'Warm archival film · Museum pacing · Editorial cards',
    sample: 'Library of Alexandria',
    glow: 'from-[#10b981]/25 via-[#0d1118] to-[#07090d]',
    tag: 'History',
  },
  {
    title: 'Science & Essays',
    meta: 'Clean diagrams · Minimal overlays · Modern rhythm',
    sample: 'How Deep Sea Cables Work',
    glow: 'from-[#8b5cf6]/30 via-[#0d1118] to-[#07090d]',
    tag: 'Explainer',
  },
];

const PLATFORMS = [
  {
    id: 'mac',
    name: 'macOS',
    chip: 'Apple Silicon & Intel',
    format: '.dmg universal installer',
    size: 'v0.1 · Early Access',
    Icon: Laptop,
  },
  {
    id: 'windows',
    name: 'Windows',
    chip: 'Windows 10 / 11 (x64)',
    format: '.exe signed setup',
    size: 'v0.1 · Early Access',
    Icon: Monitor,
  },
  {
    id: 'linux',
    name: 'Linux',
    chip: 'Ubuntu, Arch, Fedora',
    format: '.AppImage & .deb',
    size: 'v0.1 · Early Access',
    Icon: Terminal,
  },
];

const PLANS = [
  {
    name: 'Starter',
    monthly: 0,
    annual: 0,
    desc: 'Try the local engine with your own script and API key.',
    features: [
      'Desktop app (Mac, Windows, Linux)',
      'Local smart storyboard engine',
      'Wikimedia Commons archival search',
      '720p local video export',
      'Unlimited undo history',
    ],
    cta: 'Get Starter',
    featured: false,
  },
  {
    name: 'Creator',
    monthly: 12,
    annual: 9,
    desc: 'For YouTube creators shipping documentaries every week.',
    features: [
      'Everything in Starter',
      'Agentic AI Co-Editor (BYO key or cloud)',
      '4K local GPU rendering + no watermarks',
      'Animated 3D maps & route builder',
      'Auto-ducked score & SFX packs',
    ],
    cta: 'Join Creator Beta',
    featured: true,
  },
  {
    name: 'Studio',
    monthly: 29,
    annual: 24,
    desc: 'Built for editing teams, channels, and agencies.',
    features: [
      'Everything in Creator',
      'Custom brand presets & font kits',
      'Whisper word-level forced alignment',
      'Team project manifests & credits export',
      'Priority desktop builds & support',
    ],
    cta: 'Contact Studio',
    featured: false,
  },
];

export default function App() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [annual, setAnnual] = useState(true);
  const [modalPlatform, setModalPlatform] = useState(null);
  const [email, setEmail] = useState('');
  const [joined, setJoined] = useState(false);

  const os = detectOS();
  const osLabel = os === 'mac' ? 'macOS' : os === 'windows' ? 'Windows' : 'Linux';

  useEffect(() => {
    let rafId = null;
    const update = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.max(0, Math.min(1, window.scrollY / max)));
    };
    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const handleJoin = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setJoined(true);
    setTimeout(() => {
      setEmail('');
    }, 300);
  };

  return (
    <div className="relative min-h-screen bg-[#07090d] text-white overflow-x-clip">
      {/* Subtle ambient background (no big globe) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          backgroundColor: '#07090d',
          backgroundImage:
            'radial-gradient(ellipse 70% 45% at 50% 0%, rgba(35,99,245,0.16), transparent 65%), radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 28px 28px',
        }}
      />

      {/* Hard 3D Extruded Navbar */}
      <Navbar3D
        onDownload={() => {
          setJoined(false);
          setModalPlatform(osLabel);
        }}
      />

      {/* ONE CONTINUOUS SCROLLING JOURNEY */}
      <main id="top" className="relative z-10">
        {/* 1. HERO with subtle interactive PixiJS constellation background */}
        <section className="relative min-h-[100svh] flex flex-col items-center justify-center text-center px-5 pt-24 pb-16 overflow-hidden">
          <PixiHeroField />
          <div className="relative z-10 max-w-4xl mx-auto space-y-7">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#101624]/80 border border-[#2363f5]/40 backdrop-blur-md text-xs text-[#9fbeff]">
              <Sparkles className="w-3.5 h-3.5 text-[#5f90ff]" />
              <span>Agentic Desktop Editor · macOS, Windows &amp; Linux</span>
            </div>

            <h1 className="font-display text-[2.75rem] sm:text-7xl font-bold tracking-[-0.03em] leading-[1.03] text-white">
              Write the story.
              <br />
              Ship the{' '}
              <span className="text-[#5f90ff]">
                <MorphText words={['documentary.', 'investigation.', 'map essay.', 'video film.']} />
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#a4b0c6] max-w-xl mx-auto leading-relaxed">
              The local-first AI editing app that finds archival footage, animates maps, syncs to your voice, and lets you revise any shot with one prompt.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <PinButton
                size="lg"
                variant="primary"
                onClick={() => {
                  setJoined(false);
                  setModalPlatform(osLabel);
                }}
              >
                <Download className="w-4 h-4" />
                Get early access ({osLabel})
              </PinButton>
              <a href="#features">
                <PinButton size="lg" variant="glass">
                  Explore features <ArrowDown className="w-4 h-4" />
                </PinButton>
              </a>
            </div>

            <div className="pt-8 flex items-center justify-center gap-6 text-[11px] font-mono-tech text-[#7e8ba4]">
              <span className="inline-flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-[#5f90ff]" /> Local-first</span>
              <span className="inline-flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-[#5f90ff]" /> GPU render</span>
              <span className="inline-flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-[#5f90ff]" /> BYO AI key</span>
            </div>
          </div>
        </section>

        {/* Connected luminous spine line running continuously between sections */}
        <div className="w-px h-20 mx-auto bg-gradient-to-b from-transparent via-[#2363f5]/70 to-[#2363f5]/20" />

        {/* 2. SCROLL-FILL MANIFESTO */}
        <section className="py-24 sm:py-36 px-5">
          <div className="max-w-4xl mx-auto">
            <ScrollFillText
              text="The slow part of documentary editing — hunting public archives, animating maps, syncing every caption, and grading each shot — now happens automatically inside one native agentic studio."
              accentWords={['documentary', 'archives,', 'maps,', 'agentic']}
              className="font-display text-3xl sm:text-5xl font-semibold"
            />
          </div>
        </section>

        <div className="w-px h-20 mx-auto bg-gradient-to-b from-[#2363f5]/20 via-[#2363f5]/70 to-transparent" />

        {/* 3. FEATURES FLOW */}
        <section id="features" className="py-24 px-5 scroll-mt-20">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="max-w-2xl space-y-3">
              <div className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#5f90ff]">Capabilities</div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
                Built like pro software. Driven by language.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {FEATURES.map(({ id, Icon, title, desc }) => (
                <div
                  key={id}
                  className="group p-6 rounded-2xl bg-[#0d121d]/75 backdrop-blur-md border border-white/[0.08] hover:border-[#2363f5]/60 transition-all duration-300 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-[#2363f5]/15 border border-[#2363f5]/35 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Icon className="w-4 h-4 text-[#7da5ff]" />
                    </div>
                    <span className="font-mono-tech text-[11px] text-[#5f6e8a]">{id}</span>
                  </div>
                  <h3 className="font-display font-semibold text-lg text-white">{title}</h3>
                  <p className="text-sm text-[#99a7c2] leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
            {/* Pin UI Thinking Timeline */}
            <div className="pt-8 max-w-3xl mx-auto">
              <ThinkingTimeline />
            </div>
          </div>
        </section>

        {/* 4. WHAT YOU CAN BUILD */}
        <section id="showcase" className="py-24 px-5 scroll-mt-20">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-xl space-y-3">
                <div className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#5f90ff]">Showcase</div>
                <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
                  One engine. Every genre.
                </h2>
              </div>
              <p className="text-sm text-[#99a7c2] max-w-sm">
                Swap pacing, color grading, map palettes, and typography presets with one click.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SHOWCASE_GENRES.map((item) => (
                <div
                  key={item.title}
                  className={`group p-7 rounded-3xl bg-gradient-to-br ${item.glow} border border-white/[0.09] hover:border-white/25 backdrop-blur-md transition-all duration-300 flex flex-col justify-between min-h-[210px]`}
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-white/[0.08] border border-white/10 text-[11px] font-medium text-white/90">
                      {item.tag}
                    </span>
                    <span className="font-mono-tech text-[11px] text-white/50">{item.sample}</span>
                  </div>
                  <div className="pt-10 space-y-1.5">
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-white group-hover:translate-x-1 transition-transform">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#a8b6cf]">{item.meta}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Interactive Prompt-to-Shot Demo */}
            <div className="pt-10 max-w-4xl mx-auto space-y-4">
              <div className="text-center space-y-1">
                <h3 className="font-display text-xl sm:text-2xl font-semibold text-white">
                  Edit any shot with a sentence
                </h3>
                <p className="text-xs sm:text-sm text-[#99a7c2]">
                  Click a prompt below to watch a single shot transform while the rest of your film stays untouched.
                </p>
              </div>
              <PromptDemo />
            </div>
          </div>
        </section>

        {/* 5. DESKTOP APP DOWNLOADS */}
        <section id="download" className="py-24 px-5 scroll-mt-20">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <div className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#5f90ff]">Desktop App</div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
                Native speed on every OS.
              </h2>
              <p className="text-sm sm:text-base text-[#99a7c2]">
                Aether ships as a standalone desktop editor for macOS, Windows, and Linux — your footage never leaves your drive.
              </p>
            </div>

            {/* Pin UI Desk Computer Interactive Showcase */}
            <DeskComputer
              onSelectOs={(osName) => {
                setJoined(false);
                setModalPlatform(osName);
              }}
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6">
              {PLATFORMS.map((p) => {
                const isUserOs = p.id === os;
                return (
                  <div
                    key={p.id}
                    className={`p-6 rounded-2xl backdrop-blur-md border transition-all flex flex-col justify-between gap-6 ${
                      isUserOs
                        ? 'bg-[#101829]/90 border-[#2363f5]/70 shadow-[0_0_40px_rgba(35,99,245,0.2)]'
                        : 'bg-[#0d121d]/75 border-white/[0.08] hover:border-white/25'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <p.Icon className="w-6 h-6 text-[#7da5ff]" />
                        {isUserOs && (
                          <span className="px-2 py-0.5 rounded-full bg-[#2363f5]/20 border border-[#5f90ff]/40 text-[10px] font-medium text-[#9fbeff]">
                            Detected
                          </span>
                        )}
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-display text-xl font-bold text-white">{p.name}</h3>
                        <p className="text-xs text-[#99a7c2]">{p.chip}</p>
                        <p className="font-mono-tech text-[11px] text-[#6d7d99] pt-1">{p.format}</p>
                      </div>
                    </div>

                    <PinButton
                      variant={isUserOs ? 'primary' : 'glass'}
                      className="w-full"
                      onClick={() => {
                        setJoined(false);
                        setModalPlatform(p.name);
                      }}
                    >
                      <Download className="w-4 h-4" />
                      {p.size}
                    </PinButton>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. PRICING */}
        <section id="pricing" className="py-24 px-5 scroll-mt-20">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-4">
              <div className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#5f90ff]">Pricing</div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
                Simple plans. Zero cloud tax.
              </h2>

              <div className="inline-flex items-center p-1 rounded-full bg-[#101624] border border-white/[0.1]">
                <button
                  onClick={() => setAnnual(false)}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                    !annual ? 'bg-white text-[#07090d]' : 'text-[#99a7c2] hover:text-white'
                  }`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setAnnual(true)}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                    annual ? 'bg-white text-[#07090d]' : 'text-[#99a7c2] hover:text-white'
                  }`}
                >
                  Annual · Save 25%
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
              {PLANS.map((plan) => (
                <div
                  key={plan.name}
                  className={`p-7 rounded-3xl backdrop-blur-md border flex flex-col justify-between gap-7 ${
                    plan.featured
                      ? 'bg-[#101829]/90 border-[#2363f5] shadow-[0_0_50px_rgba(35,99,245,0.22)]'
                      : 'bg-[#0d121d]/75 border-white/[0.08]'
                  }`}
                >
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-xl font-bold text-white">{plan.name}</h3>
                      {plan.featured && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#2363f5] text-[10px] font-semibold text-white">
                          Popular
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-1">
                      <OdometerNumber
                        value={annual ? plan.annual : plan.monthly}
                        className="text-5xl font-bold text-white"
                      />
                      <span className="text-sm text-[#8a99b5]">/mo</span>
                    </div>

                    <p className="text-xs text-[#99a7c2] leading-relaxed">{plan.desc}</p>

                    <ul className="space-y-2.5 pt-2 border-t border-white/[0.08]">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5 text-xs text-[#d6e0f2]">
                          <Check className="w-3.5 h-3.5 text-[#5f90ff] shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <PinButton
                    variant={plan.featured ? 'primary' : 'white'}
                    className="w-full"
                    onClick={() => {
                      setJoined(false);
                      setModalPlatform(`${plan.name} Plan`);
                    }}
                  >
                    {plan.cta}
                  </PinButton>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. FAQ */}
        <FaqSection />

        {/* 8. CLOSING CTA */}
        <section className="py-24 px-5">
          <div className="max-w-4xl mx-auto text-center p-10 sm:p-16 rounded-3xl bg-gradient-to-b from-[#11192c]/90 to-[#0a0e17]/90 border border-[#2363f5]/35 backdrop-blur-xl space-y-6">
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              Ready to ship your next film?
            </h2>
            <p className="text-sm sm:text-base text-[#a4b0c6] max-w-lg mx-auto">
              Desktop builds for macOS, Windows, and Linux are coming next. Reserve your early access spot now.
            </p>
            <PinButton
              size="lg"
              variant="primary"
              onClick={() => {
                setJoined(false);
                setModalPlatform(osLabel);
              }}
            >
              <Download className="w-4 h-4" /> Reserve {osLabel} build
            </PinButton>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="border-t border-white/[0.08] py-12 px-5 bg-[#05070b]">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <PixelLogo size={24} />
                <span className="font-display font-bold text-white text-sm tracking-tight">aether</span>
              </div>
              <p className="text-xs text-[#73829e] max-w-xs">
                Local-first agentic documentary editor for macOS, Windows, and Linux.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs text-[#9cb0d1]">
              <a href="#features" className="hover:text-white transition-colors">Features</a>
              <a href="#showcase" className="hover:text-white transition-colors">Showcase</a>
              <a href="#download" className="hover:text-white transition-colors">Desktop App</a>
              <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
              <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
            </div>
          </div>

          <div className="max-w-6xl mx-auto mt-8 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#5e6e8b]">
            <span>© {new Date().getFullYear()} Aether. All rights reserved.</span>
            <div className="flex items-center gap-3 font-mono-tech">
              <span>macOS</span>
              <span>·</span>
              <span>Windows</span>
              <span>·</span>
              <span>Linux</span>
            </div>
          </div>
        </footer>
      </main>

      {/* Early Access / Download Modal */}
      {modalPlatform && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0e131e] border border-white/[0.12] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">
                {joined ? 'You’re on the list' : `Aether for ${modalPlatform}`}
              </h3>
              <button
                onClick={() => setModalPlatform(null)}
                className="text-[#8a99b5] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {joined ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm text-[#9fbeff]">
                  <Check className="w-5 h-5 text-[#2363f5]" />
                  <span>We’ll email you as soon as the native desktop build drops.</span>
                </div>
                <PinButton variant="white" className="w-full" onClick={() => setModalPlatform(null)}>
                  Back to site
                </PinButton>
              </div>
            ) : (
              <form onSubmit={handleJoin} className="space-y-4">
                <p className="text-xs text-[#99a7c2] leading-relaxed">
                  The native desktop app is in active development for macOS, Windows, and Linux. Enter your email for early access builds.
                </p>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@studio.com"
                  className="w-full rounded-xl bg-[#07090d] border border-white/[0.12] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#2363f5]"
                />
                <PinButton type="submit" variant="primary" className="w-full">
                  Notify me at launch
                </PinButton>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
