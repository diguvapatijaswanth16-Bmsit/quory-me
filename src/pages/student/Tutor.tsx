import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get, post } from '../../lib/api';
import { Alert, Button, Card, Chip, Loading, cn } from '../../components/ui';
import { Icon } from '../../components/icons';
import { Mascot } from '../../components/Mascot';
import { useApi } from '../../lib/useApi';
import { useAuth } from '../../lib/auth';
import { LANGUAGES, TUTOR_COPY, isLanguageCode, nativeName, type LanguageCode } from '../../lib/languages';
import type { GapView } from '../../../shared/types';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  concept_id?: string | null;
  created_at?: string;
}

interface TutorResponse {
  reply: string;
  source: 'llm' | 'local';
  conceptId: string;
  language: LanguageCode;
  suggestions: string[];
  note: string | null;
}

const SPEECH_LOCALE: Record<LanguageCode, string> = { en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN', te: 'te-IN', ta: 'ta-IN' };
const MAX_PHOTO_EDGE = 1400;

// Shrink a photo in the browser so a camera picture still fits the request.
async function photoToDataUrl(file: File): Promise<string | null> {
  if (!file.type.startsWith('image/')) return null;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.75);
  } catch {
    return null;
  }
}

export default function Tutor() {
  const [params] = useSearchParams();
  const conceptParam = params.get('concept') ?? '';
  const { profile, refresh } = useAuth();
  const savedLanguage: LanguageCode = isLanguageCode(profile?.language) ? profile.language : 'en';
  const [language, setLanguage] = useState<LanguageCode>(savedLanguage);
  const [responseLanguage, setResponseLanguage] = useState<LanguageCode>(savedLanguage);
  const copy = TUTOR_COPY[language];
  const progress = useApi<{ gaps: GapView[] }>('/student/progress');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [conceptId, setConceptId] = useState(conceptParam);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>(TUTOR_COPY[savedLanguage].starters);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const recognition = useRef<any>(null);

  useEffect(() => {
    setLanguage(savedLanguage);
    setSuggestions(TUTOR_COPY[savedLanguage].starters);
    // Only follow the saved language when the student changes it elsewhere;
    // a detected language for a single reply must not rewrite the preference.
  }, [savedLanguage]);

  async function saveLanguage(next: LanguageCode) {
    setLanguage(next);
    setSuggestionDefaults(next);
    try {
      await post('/student/language', { language: next });
      await refresh();
    } catch (err: any) {
      setError(err?.message ?? 'Could not save your language preference.');
    }
  }

  function setSuggestionDefaults(next: LanguageCode) {
    setSuggestions(TUTOR_COPY[next].starters);
  }

  useEffect(() => {
    get<{ messages: Message[] }>('/student/tutor/history')
      .then((data) => setMessages(data.messages))
      .catch(() => setMessages([]))
      .finally(() => setLoadingHistory(false));
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  useEffect(() => {
    setConceptId(conceptParam);
  }, [conceptParam]);

  useEffect(() => () => recognition.current?.abort?.(), []);

  async function attachPhoto(file: File | undefined) {
    if (!file) return;
    setVoiceNotice(null);
    const dataUrl = await photoToDataUrl(file);
    if (!dataUrl) {
      setVoiceNotice(copy.photoError);
      return;
    }
    setPhoto(dataUrl);
  }

  function toggleListening() {
    if (listening) {
      recognition.current?.stop?.();
      setListening(false);
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceNotice(copy.micUnsupported);
      return;
    }
    const instance = new SpeechRecognition();
    instance.lang = SPEECH_LOCALE[language] ?? 'en-IN';
    instance.continuous = false;
    instance.interimResults = false;
    instance.onresult = (event: any) => {
      const transcript = Array.from(event.results as ArrayLike<any>)
        .map((result: any) => result[0]?.transcript ?? '')
        .join(' ')
        .trim();
      if (transcript) setInput((current) => (current ? `${current} ${transcript}` : transcript));
    };
    instance.onerror = () => {
      setVoiceNotice(copy.micUnsupported);
      setListening(false);
    };
    instance.onend = () => setListening(false);
    recognition.current = instance;
    setVoiceNotice(null);
    try {
      instance.start();
      setListening(true);
    } catch {
      setVoiceNotice(copy.micUnsupported);
      setListening(false);
    }
  }

  async function send(text: string) {
    const message = text.trim();
    if ((!message && !photo) || sending) return;
    const question = message || copy.photoOnlyMessage;
    setSending(true);
    setError(null);
    setNote(null);
    setVoiceNotice(null);
    const optimistic: Message = { id: `local-${Date.now()}`, role: 'user', content: question };
    setMessages((current) => [...current, optimistic]);
    setInput('');
    recognition.current?.stop?.();
    setListening(false);
    try {
      const response = await post<TutorResponse>('/student/tutor', { message: question, conceptId: conceptId || undefined, language, image: photo ?? undefined });
      setPhoto(null);
      setMessages((current) => [...current, { id: `reply-${Date.now()}`, role: 'assistant', content: response.reply, concept_id: response.conceptId }]);
      setSuggestions(response.suggestions);
      if (isLanguageCode(response.language)) setResponseLanguage(response.language);
      setNote(response.note ?? (response.source === 'local' ? 'Answered by the built-in curriculum engine.' : null));
      if (!conceptId) setConceptId(response.conceptId);
    } catch (err: any) {
      setError(err?.message ?? copy.errorFallback);
      setMessages((current) => current.filter((item) => item.id !== optimistic.id));
    } finally {
      setSending(false);
    }
  }

  const gaps = progress.data?.gaps ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{copy.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">{copy.subtitle}</p>
          <p className="mt-2 text-[11px] font-semibold text-brand-700">
            {copy.saved.replace('{lang}', nativeName(responseLanguage))} {copy.mirrors}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="reply-language" className="text-xs font-semibold text-muted">
              {copy.replyLanguage}
            </label>
            <select
              id="reply-language"
              className="input mt-0 w-auto py-2"
              value={language}
              onChange={(event) => {
                if (isLanguageCode(event.target.value)) void saveLanguage(event.target.value);
              }}
            >
              {LANGUAGES.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.native}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="concept" className="text-xs font-semibold text-muted">
              {copy.focusConcept}
            </label>
            <select id="concept" className="input mt-0 w-auto max-w-[240px] py-2" value={conceptId} onChange={(event) => setConceptId(event.target.value)}>
              <option value="">{copy.autoConcept}</option>
              {gaps.map((gap) => (
                <option key={gap.conceptId} value={gap.conceptId}>
                  {gap.conceptName}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_0.8fr]">
        <Card className="flex h-[600px] flex-col overflow-hidden">
          <div className="flex items-center gap-3 border-b border-line px-4 py-3">
            <Mascot size={42} />
            <div>
              <p className="text-sm font-bold text-ink">Ask me</p>
              <p className="text-[11px] text-muted">Class-level explanations · reads your gap map</p>
            </div>
            <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Online
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {loadingHistory ? <Loading label="Loading conversation" /> : null}
            {!loadingHistory && messages.length === 0 ? (
              <div className="rounded-2xl border border-line bg-mist/60 p-4">
                <p className="text-sm font-semibold text-ink">{copy.emptyTitle}</p>
                <p className="mt-1 text-sm text-slate-600">{copy.emptyBody}</p>
              </div>
            ) : null}

            {messages.map((message) => (
              <div key={message.id} className={cn('flex', message.role === 'user' ? 'justify-end' : 'justify-start')}>
                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line',
                    message.role === 'user' ? 'bg-brand-600 text-white' : 'border border-line bg-white text-slate-700',
                  )}
                >
                  {message.role === 'assistant' ? <p className="mb-1 text-[10px] font-bold tracking-wider text-brand-600 uppercase">Ask me</p> : null}
                  {message.content}
                </div>
              </div>
            ))}

            {sending ? (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-sm text-muted">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-brand-400" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-brand-400 [animation-delay:120ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-brand-400 [animation-delay:240ms]" />
                  {copy.thinking}
                </div>
              </div>
            ) : null}
            <div ref={endRef} />
          </div>

          {error ? (
            <div className="px-4 pb-2">
              <Alert tone="rose">{error}</Alert>
            </div>
          ) : null}
          {note ? (
            <div className="px-4 pb-2">
              <p className="rounded-lg bg-brand-50 px-3 py-2 text-[11px] leading-relaxed text-brand-900">{note}</p>
            </div>
          ) : null}

          <div className="border-t border-line p-3">
            {photo ? (
              <div className="mb-2 flex items-center gap-2">
                <img src={photo} alt="" className="h-14 w-14 rounded-lg border border-line object-cover" />
                <button
                  type="button"
                  onClick={() => setPhoto(null)}
                  className="rounded-full p-1 text-slate-500 hover:text-rose-600"
                  aria-label={copy.removePhoto}
                  title={copy.removePhoto}
                >
                  <Icon name="close" className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}
            {voiceNotice ? <p className="mb-2 text-[11px] font-semibold text-rose-600">{voiceNotice}</p> : null}
            <div className="mb-2 flex flex-wrap gap-1.5">
              {suggestions.slice(0, 3).map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => void send(suggestion)}
                  disabled={sending}
                  className="rounded-full border border-line px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
            <form
              className="flex items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void send(input);
              }}
            >
              <input
                ref={photoInput}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  void attachPhoto(file);
                }}
              />
              <button
                type="button"
                onClick={() => photoInput.current?.click()}
                className="rounded-lg border border-line p-2 text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                aria-label={copy.photoCta}
                title={copy.photoCta}
              >
                <Icon name="camera" />
              </button>
              <button
                type="button"
                onClick={toggleListening}
                aria-pressed={listening}
                className={cn(
                  'rounded-lg border p-2',
                  listening
                    ? 'border-rose-300 bg-rose-50 text-rose-600'
                    : 'border-line text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700',
                )}
                aria-label={copy.speakCta}
                title={listening ? copy.listening : copy.speakCta}
              >
                <Icon name="mic" />
              </button>
              <textarea
                className="input mt-0 min-h-[46px] flex-1 resize-none py-2.5"
                rows={1}
                value={input}
                maxLength={900}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void send(input);
                  }
                }}
                placeholder={copy.placeholder}
                aria-label="Message the tutor"
              />
              <Button type="submit" loading={sending} disabled={!input.trim() && !photo} icon="send" aria-label={copy.send}>
                {copy.send}
              </Button>
            </form>
            <p className="mt-1.5 text-[10px] text-muted">The tutor never replaces your teacher. It is grounded in this chapter's curriculum and your recorded evidence.</p>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="card-pad">
            <p className="text-sm font-bold text-ink">Already knows from your evidence</p>
            <p className="mt-1 text-xs text-muted">Only evidence-backed gaps are passed as context.</p>
            <div className="mt-3 space-y-2">
              {gaps.length ? (
                gaps.slice(0, 4).map((gap) => (
                  <button
                    key={gap.conceptId}
                    onClick={() => setConceptId(gap.conceptId)}
                    className={cn(
                      'w-full rounded-xl border px-3 py-2 text-left transition',
                      conceptId === gap.conceptId ? 'border-brand-400 bg-brand-50' : 'border-line hover:border-brand-300',
                    )}
                  >
                    <p className="text-sm font-semibold text-ink">{gap.conceptName}</p>
                    <p className="text-[11px] text-muted">{Math.round(gap.confidence * 100)}% confidence · {gap.evidenceCount} evidence</p>
                  </button>
                ))
              ) : (
                <p className="rounded-xl border border-dashed border-line px-3 py-4 text-sm text-muted">No open gaps recorded yet. Complete a diagnostic to give the tutor context.</p>
              )}
            </div>
          </Card>

          <Card className="card-pad">
            <p className="text-sm font-bold text-ink">How the tutor is built</p>
            <ul className="mt-2 space-y-2 text-xs leading-relaxed text-slate-600">
              <li className="flex gap-2">
                <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" /> The model is called from the server only. No API key ever reaches your browser.
              </li>
              <li className="flex gap-2">
                <Icon name="book" className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" /> Answers are grounded in the chapter's concept content, not open-ended guessing.
              </li>
              <li className="flex gap-2">
                <Icon name="target" className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" /> The tutor never decides a diagnosis. That comes from validated answers and the diagnostic engine.
              </li>
            </ul>
          </Card>

          <Card className="card-pad">
            <p className="text-sm font-bold text-ink">{copy.replyLanguage}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {LANGUAGES.map((option) => (
                <button
                  key={option.code}
                  type="button"
                  onClick={() => void saveLanguage(option.code)}
                  aria-pressed={language === option.code}
                  className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
                >
                  <Chip tone={language === option.code ? 'brand' : 'slate'}>{option.native}</Chip>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              {copy.mirrors} {copy.saved.replace('{lang}', nativeName(language))}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
