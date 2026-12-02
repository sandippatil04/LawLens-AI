import { useEffect, useRef, useState } from 'react'
import { Bot, Mic, MicOff, Send, Volume2, VolumeX, RotateCcw, Loader2, Sparkles, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { sendAgentMessage } from '../lib/api'

const LANGUAGES = [
  { value: 'en-IN', label: 'English (India)' },
  { value: 'hi-IN', label: 'Hindi' },
  { value: 'mr-IN', label: 'Marathi' },
  { value: 'gu-IN', label: 'Gujarati' },
]

export default function VoiceAgentPage() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hello! I am your LawLens voice agent. You can ask a legal question, find a lawyer, or ask me to open a LawLens page. Click the microphone and speak, or type a message below.' },
  ])
  const [input, setInput] = useState('')
  const [listening, setListening] = useState(false)
  const [busy, setBusy] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [language, setLanguage] = useState(() => localStorage.getItem('lawlens_language') || 'en')
  const [status, setStatus] = useState('Ready')
  const [error, setError] = useState('')
  const [conversationId, setConversationId] = useState(null)
  const [recognizedText, setRecognizedText] = useState('')
  const recognitionRef = useRef(null)
  const endRef = useRef(null)
  const navigate = useNavigate()

  const languageCode = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : language === 'gu' ? 'gu-IN' : 'en-IN'

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, busy])

  useEffect(() => () => {
    try { recognitionRef.current?.abort?.() } catch {}
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
  }, [])

  const speak = (text) => {
    if (!voiceEnabled || !('speechSynthesis' in window) || !text) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = languageCode
    utterance.rate = 0.96
    utterance.onstart = () => setSpeaking(true)
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(utterance)
  }

  const sendMessage = async (rawText) => {
    const message = (rawText ?? input).trim()
    if (!message || busy) return
    setInput('')
    setError('')
    setRecognizedText('')
    setMessages((old) => [...old, { role: 'user', content: message }])
    setBusy(true)
    setStatus('Thinking…')
    try {
      const data = await sendAgentMessage(message, conversationId)
      if (data.conversation_id) setConversationId(data.conversation_id)
      const answer = data.response || 'I could not prepare a response. Please try again.'
      setMessages((old) => [...old, { role: 'assistant', content: answer, action: data.action, navigation: data.navigation, requires_confirmation: data.requires_confirmation }])
      setStatus('Ready')
      if (data.navigation && typeof data.navigation === 'string' && data.navigation.startsWith('/')) {
        navigate(data.navigation)
      }
      if (data.action === 'REQUEST_FILE') {
        setStatus('Document selection is not connected in this voice-test page yet.')
      }
      speak(answer)
    } catch (e) {
      setError(`${e.message}. Check that the backend is running and that you are logged in.`)
      setStatus('Could not reach agent')
    } finally {
      setBusy(false)
    }
  }

  const startListening = () => {
    setError('')
    if (!('SpeechRecognition' in window) && !('webkitSpeechRecognition' in window)) {
      setError('Speech recognition is not supported by this browser. Use the text box or open LawLens in desktop Chrome or Edge.')
      return
    }
    try { window.speechSynthesis?.cancel() } catch {}
    setSpeaking(false)
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new Recognition()
    recognition.lang = languageCode
    recognition.continuous = false
    recognition.interimResults = true
    recognition.maxAlternatives = 1
    recognition.onstart = () => { setListening(true); setStatus('Listening…') }
    recognition.onresult = (event) => {
      let interim = ''
      let finalText = ''
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) finalText += event.results[i][0].transcript
        else interim += event.results[i][0].transcript
      }
      setRecognizedText(finalText || interim)
      if (finalText.trim()) {
        setListening(false)
        setStatus('Sending your message…')
        sendMessage(finalText.trim())
      }
    }
    recognition.onerror = (event) => {
      setListening(false)
      setStatus('Ready')
      if (event.error !== 'no-speech' && event.error !== 'aborted') setError(`Microphone error: ${event.error}. Check browser microphone permission.`)
    }
    recognition.onend = () => { setListening(false); setStatus((current) => current === 'Listening…' ? 'Ready' : current) }
    recognitionRef.current = recognition
    try { recognition.start() } catch (e) { setListening(false); setError(e.message || 'Could not start microphone.') }
  }

  const stopListening = () => {
    try { recognitionRef.current?.stop?.() } catch {}
    setListening(false)
    setStatus('Ready')
  }

  const resetConversation = () => {
    stopListening()
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    setSpeaking(false)
    setConversationId(null)
    setInput('')
    setError('')
    setRecognizedText('')
    setMessages([{ role: 'assistant', content: 'New conversation started. What can I help you with?' }])
    setStatus('Ready')
  }

  return (
    <div className="mx-auto flex h-full max-w-5xl flex-col p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent"><Sparkles size={14} /> Voice Agent Test</div>
          <h1 className="font-serif text-2xl font-bold text-text sm:text-3xl">Talk to LawLens AI</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">Test natural conversation with your LangGraph agent using your browser's speech features.</p>
        </div>
        <button onClick={resetConversation} className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-medium text-text hover:bg-surface-2"><RotateCcw size={16} /> New conversation</button>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-3">
        <label className="flex items-center gap-2 text-sm text-text">Voice language
          <select value={languageCode} onChange={(e) => { const next = e.target.value; setLanguage(next === 'hi-IN' ? 'hi' : next === 'mr-IN' ? 'mr' : next === 'gu-IN' ? 'gu' : 'en'); localStorage.setItem('lawlens_language', next === 'hi-IN' ? 'hi' : next === 'mr-IN' ? 'mr' : next === 'gu-IN' ? 'gu' : 'en'); if ('speechSynthesis' in window) window.speechSynthesis.cancel() }} className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm text-text">
            {LANGUAGES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <button onClick={() => { setVoiceEnabled((v) => !v); if (voiceEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel(); setSpeaking(false) }} className="ml-auto inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-text hover:bg-surface-2">{voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}{voiceEnabled ? 'Spoken replies on' : 'Spoken replies off'}</button>
        <span className="w-full text-xs text-muted sm:w-auto">{status}</span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {messages.map((message, index) => <div key={`${index}-${message.role}`} className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {message.role === 'assistant' && <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><Bot size={19} /></div>}
            <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === 'user' ? 'bg-accent text-accent-fg' : 'bg-surface-2 text-text'}`}>
              {message.content}
              {message.role === 'assistant' && message.requires_confirmation && <div className="mt-2 text-xs font-semibold text-accent">Confirmation required before action.</div>}
            </div>
            {message.role === 'user' && <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-text"><UserRound size={18} /></div>}
          </div>)}
          {busy && <div className="flex items-center gap-2 text-sm text-muted"><Loader2 className="animate-spin" size={16} /> LawLens is thinking…</div>}
          {recognizedText && listening && <div className="rounded-xl border border-dashed border-border p-3 text-sm text-muted">Hearing: {recognizedText}</div>}
          <div ref={endRef} />
        </div>
        {error && <div role="alert" className="mx-4 mb-3 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        <div className="border-t border-border p-3 sm:p-4">
          <div className="flex items-center gap-2">
            <button aria-label={listening ? 'Stop listening' : 'Start voice input'} onClick={listening ? stopListening : startListening} disabled={busy} className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition ${listening ? 'bg-red-600 text-white animate-pulse' : 'bg-accent text-accent-fg hover:opacity-90'} disabled:cursor-not-allowed disabled:opacity-50`}>
              {listening ? <MicOff size={20} /> : <Mic size={20} />}
            </button>
            <form onSubmit={(e) => { e.preventDefault(); sendMessage() }} className="flex min-w-0 flex-1 gap-2">
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Speak or type: Find an advocate nearby…" className="min-w-0 flex-1 rounded-xl border border-border bg-bg px-4 py-3 text-sm text-text outline-none focus:border-accent" disabled={busy} />
              <button type="submit" disabled={busy || !input.trim()} aria-label="Send message" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-fg disabled:cursor-not-allowed disabled:opacity-50"><Send size={18} /></button>
            </form>
            {speaking && <button aria-label="Stop spoken response" onClick={() => { window.speechSynthesis.cancel(); setSpeaking(false) }} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border text-text" title="Stop speaking"><VolumeX size={18} /></button>}
          </div>
          <p className="mt-2 text-center text-xs text-muted">Browser voice test only — Sarvam STT/TTS will be connected later. Microphone access usually requires localhost or HTTPS.</p>
        </div>
      </div>
    </div>
  )
}
