import React, { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  ExternalLink,
  Globe,
  Loader2,
  Music2,
  Play,
  Send,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { useAuth } from '../context/AuthContext';
import {
  deleteUserAiSession,
  FirestoreAiSession,
  FirestoreAudioPreset,
  listUserAiSessions,
  listUserAudioPresets,
  saveAiSessionToFirestore,
  saveAudioPresetToFirestore,
} from '../services/firestoreSync';
import { GroundedSource } from '../services/gemini';
import {
  MusicalScale,
  renderPatternToWav,
  stepNoteFrequency,
  SynthMood,
  triggerSynthStep,
} from '../utils/brandAudioSynth';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  modelUsed?: string;
  sources?: GroundedSource[];
  searchQueries?: string[];
}

const SUGGESTED_PROMPTS = [
  'Build a 90-day SEO + Google Ads growth plan for a B2B SaaS startup.',
  'What are the latest Google Search ranking best practices for service businesses?',
  'How should an e-commerce store split budget between Meta Ads and Google Shopping?',
];

export function AiLabPage() {
  const { firebaseUser, signInWithGoogle } = useAuth();
  const [activeTab, setActiveTab] = useState<'chat' | 'audio'>('chat');

  // Chat state
  const [model, setModel] = useState<'gemini-4-hydrogen' | 'gemini-3.1-flash-lite'>('gemini-4-hydrogen');
  const [useSearch, setUseSearch] = useState(true);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Welcome to the NEEVEX AI Strategy & Search Lab. Ask any question about digital marketing, SEO, Google Ads, Meta Ads, or web conversion optimization. Toggle Live Google Search Grounding for real-time web research with citations.',
      modelUsed: 'gemini-4-hydrogen',
    },
  ]);
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [savedSessions, setSavedSessions] = useState<FirestoreAiSession[]>([]);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  // Audio Synth state
  const [bpm, setBpm] = useState(118);
  const [scale, setScale] = useState<MusicalScale>('pentatonic');
  const [mood, setMood] = useState<SynthMood>('Tech Pluck');
  const [pattern, setPattern] = useState<number[]>([1, 0, 3, 5, 2, 0, 4, 6, 1, 0, 5, 3, 4, 0, 6, 8]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState(-1);
  const [presetName, setPresetName] = useState('NEEVEX Launch Loop');
  const [audioPresets, setAudioPresets] = useState<FirestoreAudioPreset[]>([]);
  const [exportingWav, setExportingWav] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const seqTimerRef = useRef<number | null>(null);
  const stepIndexRef = useRef(0);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!firebaseUser) {
      setSavedSessions([]);
      setAudioPresets([]);
      return;
    }
    void listUserAiSessions().then(setSavedSessions).catch(() => {});
    void listUserAudioPresets().then(setAudioPresets).catch(() => {});
  }, [firebaseUser]);

  useEffect(() => {
    if (!isPlaying) {
      if (seqTimerRef.current !== null) {
        window.clearInterval(seqTimerRef.current);
        seqTimerRef.current = null;
      }
      setActiveStep(-1);
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const stepMs = (60 / bpm / 2) * 1000;
    const playCurrent = () => {
      const idx = stepIndexRef.current % pattern.length;
      setActiveStep(idx);
      const deg = pattern[idx];
      if (deg > 0) {
        const freq = stepNoteFrequency(scale, deg - 1, 57);
        triggerSynthStep(ctx, ctx.destination, ctx.currentTime + 0.01, freq, stepMs / 1000 * 0.9, mood);
      }
      stepIndexRef.current = (idx + 1) % pattern.length;
    };

    playCurrent();
    seqTimerRef.current = window.setInterval(playCurrent, stepMs);
    return () => {
      if (seqTimerRef.current !== null) {
        window.clearInterval(seqTimerRef.current);
        seqTimerRef.current = null;
      }
    };
  }, [isPlaying, bpm, scale, mood, pattern]);

  useEffect(() => {
    return () => {
      if (seqTimerRef.current !== null) window.clearInterval(seqTimerRef.current);
      if (audioCtxRef.current) void audioCtxRef.current.close();
    };
  }, []);

  async function sendPrompt(promptText?: string) {
    const text = (promptText ?? input).trim();
    if (!text || chatBusy) return;

    setChatError(null);
    setSaveToast(null);
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!promptText) setInput('');
    setChatBusy(true);

    try {
      const history = nextMessages
        .filter((m) => m.id !== 'welcome')
        .slice(0, -1)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          useSearch,
          message: text,
          history,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not get AI response.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: data.reply,
          modelUsed: data.modelUsed,
          sources: data.sources || [],
          searchQueries: data.searchQueries || [],
        },
      ]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'AI request failed.');
    } finally {
      setChatBusy(false);
    }
  }

  async function handleSaveSession() {
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    const lastModel = [...messages].reverse().find((m) => m.role === 'model' && m.id !== 'welcome');
    const firstUser = messages.find((m) => m.role === 'user');
    if (!lastModel || !firstUser) return;

    const id = await saveAiSessionToFirestore({
      title: firstUser.text.slice(0, 120),
      model: lastModel.modelUsed || model,
      useSearch,
      summary: lastModel.text.slice(0, 3900),
      messageCount: messages.length,
    });
    setSaveToast(`Session saved (${id.slice(0, 12)}).`);
    setSavedSessions(await listUserAiSessions());
  }

  async function handleExportWav() {
    setExportingWav(true);
    try {
      const blob = await renderPatternToWav(pattern, bpm, scale, mood, 2);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${presetName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'neevex-loop'}.wav`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExportingWav(false);
    }
  }

  async function handleSaveAudioPreset() {
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    await saveAudioPresetToFirestore({
      name: presetName.trim() || 'Brand Loop',
      bpm,
      scale,
      mood,
      pattern,
    });
    setAudioPresets(await listUserAudioPresets());
  }

  return (
    <PublicLayout>
      <SeoHead
        title="AI Strategy & Brand Audio Lab — NEEVEX"
        description="Chat with the NEEVEX Gemini AI Growth Strategist powered by live Google Search grounding, or compose brand audio loops in the Web Audio Synth Studio."
        canonicalPath="/ai-lab"
      />

      <section className="bg-[#F5F7FB] border-b border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-sm font-semibold text-[#4263EB] mb-2">NEEVEX AI & Creative Lab</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#10172A]">
              Gemini Growth Strategist & Search Grounding
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
              Research real-time marketing trends with Google Search citations or compose procedural brand soundscapes.
            </p>
          </div>

          <div className="inline-flex p-1 bg-white border border-slate-200 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                activeTab === 'chat'
                  ? 'bg-[#10172A] text-white'
                  : 'text-slate-600 hover:text-[#10172A]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Gemini Chat & Search
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('audio')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                activeTab === 'audio'
                  ? 'bg-[#10172A] text-white'
                  : 'text-slate-600 hover:text-[#10172A]'
              }`}
            >
              <Music2 className="w-3.5 h-3.5" />
              Brand Audio Synth
            </button>
          </div>
        </div>
      </section>

      <section className="py-10 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {activeTab === 'chat' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 flex flex-col border border-slate-200 rounded-xl overflow-hidden bg-white">
                <div className="px-5 py-3.5 border-b border-slate-200 bg-[#F5F7FB] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <label htmlFor="aiModelSelect" className="text-xs font-semibold text-slate-600">
                      Model
                    </label>
                    <select
                      id="aiModelSelect"
                      value={model}
                      onChange={(e) =>
                        setModel(e.target.value as 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite')
                      }
                      className="text-xs font-medium bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-[#10172A]"
                    >
                      <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (Balanced)</option>
                      <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash Lite (Fast)</option>
                    </select>

                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#10172A] cursor-pointer ml-2">
                      <input
                        type="checkbox"
                        checked={useSearch}
                        onChange={(e) => setUseSearch(e.target.checked)}
                        className="rounded border-slate-300 text-[#4263EB] focus:ring-[#4263EB]"
                      />
                      <Globe className="w-3.5 h-3.5 text-[#4263EB]" />
                      Google Search Grounding
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleSaveSession()}
                    disabled={messages.length <= 1}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#10172A] bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5 text-[#4263EB]" />
                    {firebaseUser ? 'Save to Cloud' : 'Sign In to Save'}
                  </button>
                </div>

                <div className="p-5 space-y-5 h-[460px] overflow-y-auto bg-white">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-[#10172A] text-white'
                            : 'bg-[#F5F7FB] text-[#202938] border border-slate-200'
                        }`}
                      >
                        <div className="whitespace-pre-wrap">{msg.text}</div>

                        {msg.sources && msg.sources.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-slate-200/80">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">
                              Grounded Web Sources
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {msg.sources.map((src, i) => (
                                <a
                                  key={`${src.uri}_${i}`}
                                  href={src.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-medium text-[#4263EB] hover:bg-slate-50"
                                >
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                  <span className="truncate max-w-[200px]">{src.title}</span>
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {chatBusy && (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Loader2 className="w-4 h-4 animate-spin text-[#4263EB]" />
                      <span>Researching and drafting strategy...</span>
                    </div>
                  )}
                  <div ref={threadEndRef} />
                </div>

                {chatError && (
                  <div className="mx-5 mb-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    {chatError}
                  </div>
                )}
                {saveToast && (
                  <div className="mx-5 mb-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                    {saveToast}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendPrompt();
                  }}
                  className="p-4 border-t border-slate-200 bg-[#F5F7FB] flex items-center gap-3"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask for SEO audits, campaign strategy, or current market insights..."
                    className="flex-1 px-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4263EB]"
                  />
                  <button
                    type="submit"
                    disabled={chatBusy || !input.trim()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#4263EB] hover:bg-[#3651C9] disabled:opacity-50 rounded-lg transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    Send
                  </button>
                </form>
              </div>

              <div className="lg:col-span-4 space-y-6">
                <div className="border border-slate-200 rounded-xl p-5 bg-[#F5F7FB]">
                  <h2 className="font-display text-base font-bold text-[#10172A] mb-3">
                    Strategy Prompts
                  </h2>
                  <div className="space-y-2.5">
                    {SUGGESTED_PROMPTS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => void sendPrompt(p)}
                        className="w-full text-left p-3 text-xs font-medium text-[#202938] bg-white border border-slate-200 hover:border-[#4263EB] rounded-lg transition-colors"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl p-5 bg-white">
                  <h2 className="font-display text-base font-bold text-[#10172A] mb-2">
                    Saved Cloud Sessions
                  </h2>
                  {!firebaseUser ? (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-600">
                        Sign in with Google to save and manage your strategy threads in Firestore.
                      </p>
                      <button
                        type="button"
                        onClick={() => void signInWithGoogle()}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#10172A] rounded-lg"
                      >
                        Sign in with Google
                      </button>
                    </div>
                  ) : savedSessions.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No saved sessions yet. Click "Save to Cloud" after a response.
                    </p>
                  ) : (
                    <ul className="space-y-2.5">
                      {savedSessions.map((s) => (
                        <li
                          key={s.id}
                          className="p-3 rounded-lg bg-[#F5F7FB] border border-slate-200 text-xs space-y-1"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold text-[#10172A] line-clamp-1">{s.title}</p>
                            <button
                              type="button"
                              onClick={() =>
                                void deleteUserAiSession(s.id).then(() =>
                                  listUserAiSessions().then(setSavedSessions)
                                )
                              }
                              className="text-slate-400 hover:text-red-600"
                              aria-label="Delete session"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-slate-600 line-clamp-2">{s.summary}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 border border-slate-200 rounded-xl p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#10172A]">
                      Web Audio Brand Loop Studio
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      Compose a 16-step procedural sonic identity loop and export it directly as a WAV file.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsPlaying((prev) => !prev)}
                      className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg transition-colors ${
                        isPlaying ? 'bg-red-600 hover:bg-red-700' : 'bg-[#4263EB] hover:bg-[#3651C9]'
                      }`}
                    >
                      {isPlaying ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      {isPlaying ? 'Stop' : 'Play Loop'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExportWav()}
                      disabled={exportingWav}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#10172A] bg-[#F5F7FB] border border-slate-300 hover:bg-slate-200 rounded-lg"
                    >
                      <Download className="w-4 h-4" />
                      {exportingWav ? 'Rendering...' : 'Export WAV'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="bpmSlider" className="block text-xs font-semibold text-slate-600 mb-1">
                      Tempo ({bpm} BPM)
                    </label>
                    <input
                      id="bpmSlider"
                      type="range"
                      min={70}
                      max={160}
                      value={bpm}
                      onChange={(e) => setBpm(Number(e.target.value))}
                      className="w-full accent-[#4263EB]"
                    />
                  </div>
                  <div>
                    <label htmlFor="scaleSelect" className="block text-xs font-semibold text-slate-600 mb-1">
                      Scale
                    </label>
                    <select
                      id="scaleSelect"
                      value={scale}
                      onChange={(e) => setScale(e.target.value as MusicalScale)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    >
                      <option value="pentatonic">Pentatonic</option>
                      <option value="major">Major</option>
                      <option value="minor">Minor</option>
                      <option value="dorian">Dorian</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="moodSelect" className="block text-xs font-semibold text-slate-600 mb-1">
                      Synth Voice
                    </label>
                    <select
                      id="moodSelect"
                      value={mood}
                      onChange={(e) => setMood(e.target.value as SynthMood)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    >
                      <option value="Tech Pluck">Tech Pluck</option>
                      <option value="Warm Pad">Warm Pad</option>
                      <option value="Deep Pulse">Deep Pulse</option>
                    </select>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-600 mb-2">
                    16-Step Melodic Pattern (Click a step to cycle pitch or mute)
                  </p>
                  <div className="grid grid-cols-8 sm:grid-cols-16 gap-2">
                    {pattern.map((val, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setPattern((prev) =>
                            prev.map((v, i) => (i === idx ? (v + 1) % 9 : v))
                          )
                        }
                        className={`h-14 rounded-lg border text-xs font-mono font-bold transition-colors flex flex-col items-center justify-center ${
                          activeStep === idx
                            ? 'ring-2 ring-[#805AD5] border-[#805AD5]'
                            : 'border-slate-200'
                        } ${
                          val > 0
                            ? 'bg-[#10172A] text-white'
                            : 'bg-[#F5F7FB] text-slate-400'
                        }`}
                      >
                        <span>{val > 0 ? `N${val}` : '—'}</span>
                        <span className="text-[10px] opacity-60">{idx + 1}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#F5F7FB] border border-slate-200 text-xs text-slate-600">
                  Cloud Lyria AI music generation requires a billing-enabled API key in <strong>Settings &gt; Secrets</strong>. This built-in Web Audio Synth Studio generates and exports real WAV audio locally with zero external cost.
                </div>
              </div>

              <div className="lg:col-span-4 border border-slate-200 rounded-xl p-5 bg-[#F5F7FB] space-y-4">
                <h3 className="font-display text-base font-bold text-[#10172A]">
                  Save Loop Preset (Firestore)
                </h3>
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Preset name"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => void handleSaveAudioPreset()}
                  className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#10172A] hover:bg-[#1E293B] rounded-lg"
                >
                  {firebaseUser ? 'Save Preset to Firestore' : 'Sign in with Google to Save'}
                </button>

                {audioPresets.length > 0 && (
                  <div className="pt-3 border-t border-slate-200 space-y-2">
                    <p className="text-xs font-semibold text-slate-600">Your Saved Presets</p>
                    {audioPresets.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setPresetName(p.name);
                          setBpm(p.bpm);
                          setScale(p.scale as MusicalScale);
                          setMood(p.mood as SynthMood);
                          if (p.pattern.length === 16) setPattern(p.pattern);
                        }}
                        className="w-full text-left p-3 rounded-lg bg-white border border-slate-200 hover:border-[#4263EB] text-xs"
                      >
                        <span className="font-semibold text-[#10172A] block">{p.name}</span>
                        <span className="text-slate-500">
                          {p.bpm} BPM · {p.scale} · {p.mood}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
