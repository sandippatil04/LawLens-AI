import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AudioLines, Bot, Mic, MicOff, X, Minimize2, Maximize2, Volume2, VolumeX, Loader2 } from 'lucide-react'
import { sendAgentMessage } from '../lib/api'

const WAKE = /\b(?:hello|hey|hi)\s+(?:law\s*lens|lawrence|lawlens)\b/i
const STOP = /\b(?:stop listening|go to sleep|sleep now|goodbye lawlens|goodbye lawrence|that's all)\b/i
const langOptions = [
  { value: 'en-IN', label: 'English (India)' },
  { value: 'hi-IN', label: 'Hindi' },
  { value: 'mr-IN', label: 'Marathi' },
  { value: 'gu-IN', label: 'Gujarati' },
]

export default function LawLensVoiceAssistant() {
  const navigate = useNavigate()
  const [enabled, setEnabled] = useState(() => localStorage.getItem('lawlens_wake_enabled') === 'true')
  const [awake, setAwake] = useState(false)
  const [listening, setListening] = useState(false)
  const [busy, setBusy] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [language, setLanguage] = useState(() => localStorage.getItem('lawlens_voice_language') || 'en-IN')
  const [status, setStatus] = useState('Say “Hello LawLens” to wake me')
  const [error, setError] = useState('')
  const [lastUser, setLastUser] = useState('')
  const [lastAnswer, setLastAnswer] = useState('')
  const [conversationId, setConversationId] = useState(() => sessionStorage.getItem('lawlens_agent_conversation') || null)
  const recognitionRef = useRef(null)
  const shouldListenRef = useRef(false)
  const awakeRef = useRef(false)
  const busyRef = useRef(false)
  const speakingRef = useRef(false)
  const enabledRef = useRef(enabled)
  const conversationIdRef = useRef(conversationId)
  const startRef = useRef(null)
  const sendRef = useRef(null)
  const langRef = useRef(language)
  const voiceEnabledRef = useRef(voiceEnabled)

  useEffect(() => { enabledRef.current = enabled }, [enabled])
  useEffect(() => { awakeRef.current = awake }, [awake])
  useEffect(() => { conversationIdRef.current = conversationId }, [conversationId])
  useEffect(() => { langRef.current = language }, [language])
  useEffect(() => { voiceEnabledRef.current = voiceEnabled }, [voiceEnabled])

  const startListening = useCallback(() => {
    if (!shouldListenRef.current || !enabledRef.current || busyRef.current || speakingRef.current) return
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) {
      setError('Wake-word listening is not supported in this browser. Use desktop Chrome or Edge.');
      setStatus('Voice unsupported');
      return
    }
    try {
      recognitionRef.current?.onend && (recognitionRef.current.onend = null)
      try { recognitionRef.current?.abort?.() } catch {}
      const recognition = new Recognition()
      recognition.lang = langRef.current
      recognition.continuous = true
      recognition.interimResults = true
      recognition.maxAlternatives = 1
      recognition.onstart = () => { setListening(true); setStatus(awakeRef.current ? 'Listening — speak naturally' : 'Listening for “Hello LawLens”') }
      recognition.onresult = (event) => {
        let finalText = ''
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          if (event.results[i].isFinal) finalText += `${event.results[i][0].transcript} `
        }
        const text = finalText.trim()
        if (!text) return
        if (!awakeRef.current) {
          if (!WAKE.test(text)) return
          const rest = text.replace(WAKE, '').replace(/^[,.:;\s-]+/, '').trim()
          awakeRef.current = true
          setAwake(true)
          setExpanded(true)
          setError('')
          try { recognition.stop() } catch {}
          if (rest) {
            window.setTimeout(() => sendRef.current?.(rest), 120)
          } else {
            say('I’m here. How can I help you today?')
          }
          return
        }
        if (STOP.test(text)) {
          awakeRef.current = false
          setAwake(false)
          try { recognition.stop() } catch {}
          say('Okay. I’ll wait for you to say Hello LawLens again.')
          return
        }
        try { recognition.stop() } catch {}
        sendRef.current?.(text)
      }
      recognition.onerror = (event) => {
        setListening(false)
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          shouldListenRef.current = false
          setEnabled(false)
          localStorage.setItem('lawlens_wake_enabled', 'false')
          setError('Microphone permission was denied. Allow microphone access in browser settings, then enable wake listening again.')
          setStatus('Microphone permission needed')
        } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
          setError(`Microphone issue: ${event.error}`)
        }
      }
      recognition.onend = () => {
        setListening(false)
        if (shouldListenRef.current && enabledRef.current && !busyRef.current && !speakingRef.current) {
          window.setTimeout(() => startRef.current?.(), 350)
        }
      }
      recognitionRef.current = recognition
      recognition.start()
    } catch (e) {
      setListening(false)
      setError(e?.message || 'Could not start microphone. Check browser permissions.')
    }
  }, [])

  const say = useCallback((text) => {
    if (!voiceEnabledRef.current || !('speechSynthesis' in window)) {
      setStatus(awakeRef.current ? 'Awake — waiting for your next request' : 'Listening for wake phrase')
      window.setTimeout(() => startRef.current?.(), 150)
      return
    }
    try { window.speechSynthesis.cancel() } catch {}
    speakingRef.current = true
    setSpeaking(true)
    setStatus('Speaking…')
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = langRef.current
    utterance.rate = 0.98
    utterance.onend = () => {
      speakingRef.current = false
      setSpeaking(false)
      setStatus(awakeRef.current ? 'Awake — listening for your next request' : 'Listening for “Hello LawLens”')
      window.setTimeout(() => startRef.current?.(), 200)
    }
    utterance.onerror = () => {
      speakingRef.current = false
      setSpeaking(false)
      window.setTimeout(() => startRef.current?.(), 200)
    }
    window.speechSynthesis.speak(utterance)
  }, [])

  const sendMessage = useCallback(async (message) => {
    const clean = (message || '').trim()
    if (!clean || busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setError('')
    setLastUser(clean)
    setStatus('Thinking…')
    try {
      const data = await sendAgentMessage(clean, conversationIdRef.current)
      if (data.conversation_id) {
        conversationIdRef.current = data.conversation_id
        setConversationId(data.conversation_id)
        sessionStorage.setItem('lawlens_agent_conversation', data.conversation_id)
      }
      const answer = data.response || 'I could not prepare a response. Please try again.'
      setLastAnswer(answer)
      if (data.navigation && typeof data.navigation === 'string' && data.navigation.startsWith('/')) {
        navigate(data.navigation)
      } else if (data.action === 'REQUEST_FILE' || data.tool_result?.action === 'REQUEST_FILE') {
        navigate('/document-analysis')
      }
      busyRef.current = false
      setBusy(false)
      say(answer)
    } catch (e) {
      const messageText = `${e?.message || 'Request failed'}. Check that you are logged in and the LawLens backend is running.`
      setError(messageText)
      setLastAnswer(messageText)
      busyRef.current = false
      setBusy(false)
      say('I couldn’t reach the LawLens service. Please check your connection and try again.')
    }
  }, [navigate, say])

  useEffect(() => { startRef.current = startListening }, [startListening])
  useEffect(() => { sendRef.current = sendMessage }, [sendMessage])

  const enableWake = () => {
    setError('')
    if (!('SpeechRecognition' in window) && !('webkitSpeechRecognition' in window)) {
      setError('This browser does not support wake-word listening. Use desktop Chrome or Edge.');
      return
    }
    shouldListenRef.current = true
    enabledRef.current = true
    setEnabled(true)
    localStorage.setItem('lawlens_wake_enabled', 'true')
    setStatus('Requesting microphone access…')
    startRef.current?.()
  }

  const disableWake = () => {
    shouldListenRef.current = false
    enabledRef.current = false
    awakeRef.current = false
    setEnabled(false)
    setAwake(false)
    setListening(false)
    setStatus('Wake listening is off')
    localStorage.setItem('lawlens_wake_enabled', 'false')
    try { recognitionRef.current?.stop?.() } catch {}
    try { window.speechSynthesis?.cancel?.() } catch {}
    speakingRef.current = false
    setSpeaking(false)
  }

  useEffect(() => {
    if (enabled) {
      shouldListenRef.current = true
      // Re-attempt listening after a reload if the browser already granted mic permission.
      const timer = window.setTimeout(() => startRef.current?.(), 700)
      return () => window.clearTimeout(timer)
    }
  }, [enabled])

  useEffect(() => () => {
    shouldListenRef.current = false
    try { recognitionRef.current?.abort?.() } catch {}
    try { window.speechSynthesis?.cancel?.() } catch {}
  }, [])

  return (
    <div className="fixed bottom-4 right-4 z-[80] w-[min(22rem,calc(100vw-2rem))] font-sans">
      {expanded && <div className="mb-3 overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
        <div className="flex items-center gap-3 border-b border-border p-3">
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${awake ? 'bg-accent text-accent-fg' : 'bg-surface-2 text-text'}`}><Bot size={21} /></div>
          <div className="min-w-0 flex-1"><div className="font-semibold text-text">LawLens Voice Assistant</div><div className="text-xs text-muted">{status}</div></div>
          <button onClick={() => setExpanded(false)} aria-label="Minimize assistant" className="rounded-lg p-2 text-muted hover:bg-surface-2"><Minimize2 size={16} /></button>
        </div>
        <div className="space-y-3 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs text-muted">Voice language</label>
            <select value={language} onChange={(e) => { setLanguage(e.target.value); langRef.current = e.target.value; localStorage.setItem('lawlens_voice_language', e.target.value); try { recognitionRef.current?.stop?.() } catch {}; if (shouldListenRef.current) window.setTimeout(() => startRef.current?.(), 300) }} className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-2 py-1.5 text-xs text-text">
              {langOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
          {lastUser && <div className="rounded-xl bg-surface-2 p-3 text-xs text-text"><div className="mb-1 font-semibold text-muted">YOU</div>{lastUser}</div>}
          {lastAnswer && <div className="max-h-40 overflow-y-auto rounded-xl bg-accent-soft p-3 text-sm leading-5 text-text"><div className="mb-1 text-xs font-semibold text-accent">LAW LENS</div>{lastAnswer}</div>}
          {error && <div className="rounded-xl border border-red-300 bg-red-50 p-2 text-xs text-red-800">{error}</div>}
          <div className="flex items-center gap-2">
            {!enabled ? <button onClick={enableWake} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2.5 text-sm font-semibold text-accent-fg"><Mic size={16} /> Enable wake phrase once</button> : <button onClick={disableWake} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-border px-3 py-2.5 text-sm text-text hover:bg-surface-2"><MicOff size={16} /> Turn off listening</button>}
            <button onClick={() => { setVoiceEnabled(v => !v); if (voiceEnabled) { try { window.speechSynthesis.cancel() } catch {}; speakingRef.current = false; setSpeaking(false) } }} title={voiceEnabled ? 'Mute spoken replies' : 'Enable spoken replies'} className="rounded-xl border border-border p-2.5 text-text hover:bg-surface-2">{voiceEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}</button>
          </div>
          <p className="text-[11px] leading-4 text-muted">{enabled ? (awake ? 'You can keep speaking naturally. Say “stop listening” to return to wake-word mode.' : 'I’m waiting for “Hello LawLens” or “Hey LawLens”.') : 'Your browser requires a one-time click to grant microphone access. After that, use the wake phrase instead of clicking the mic for every request.'}</p>
        </div>
      </div>}
      <div className="flex justify-end">
        <button onClick={() => setExpanded(v => !v)} aria-label={expanded ? 'Close LawLens assistant panel' : 'Open LawLens assistant panel'} className={`flex items-center gap-2 rounded-full border border-border px-4 py-3 shadow-xl ${awake ? 'bg-accent text-accent-fg' : 'bg-surface text-text'} hover:opacity-90`}>
          {busy ? <Loader2 size={19} className="animate-spin" /> : listening ? <AudioLines size={19} className="animate-pulse" /> : <Bot size={19} />}
          <span className="text-sm font-semibold">{awake ? 'LawLens is awake' : enabled ? 'LawLens is listening' : 'Talk to LawLens'}</span>
          {expanded ? <X size={15} /> : <Maximize2 size={15} />}
        </button>
      </div>
    </div>
  )
}
