import { useEffect, useRef, useState } from 'react'
import {
  ShoppingBag,
  Briefcase,
  Home,
  FileText,
  Send,
  Mic,
  MicOff,
  FilePlus,
  Sparkles,
  Download,
  Loader2,
  Volume2,
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { categories, languages } from '../config'
import {
  queryLegalAssistant,
  queryMultilingualAssistant,
  speechToEnglish,
  downloadQAReport,
} from '../lib/api'
import { useNavigate } from 'react-router-dom'

const iconMap = {
  consumer: ShoppingBag,
  employment: Briefcase,
  property: Home,
  contract: FileText,
}

export default function ChatPage() {
  const [activeCategory, setActiveCategory] = useState('consumer')
  const [language, setLanguage] = useState(
    () => localStorage.getItem('lawlens_language') || 'en'
  )
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [recording, setRecording] = useState(false)
  const [error, setError] = useState('')
  const [reporting, setReporting] = useState(false)

  const end = useRef(null)
  const mediaRecorder = useRef(null)
  const audioChunks = useRef([])
  const recognitionRef = useRef(null)
  const audioRef = useRef(null)
  const audioSessionRef = useRef(0)
  const [playingAudio, setPlayingAudio] = useState(false)
  const [playingMessageIndex, setPlayingMessageIndex] = useState(null)
  const navigate = useNavigate()

  const selectedLanguage = languages.find((x) => x.code === language) || languages[0]

  useEffect(() => {
    const onLanguage = (e) => {
      const next = e.detail || 'en'
      setLanguage(next)
      setError('')
    }
    window.addEventListener('lawlens-language-changed', onLanguage)
    return () => window.removeEventListener('lawlens-language-changed', onLanguage)
  }, [])

  useEffect(() => {
    if (end.current) {
      end.current.scrollIntoView({ behavior: 'smooth' })
    }
    return undefined
  }, [messages, busy])

  const stopAudio = () => {
    audioSessionRef.current += 1
    const audio = audioRef.current
    if (audio) {
      audio.pause()
      audio.currentTime = 0
      audioRef.current = null
    }
    setPlayingAudio(false)
    setPlayingMessageIndex(null)
  }

  const playAudioChunks = async (audioList = [], messageIndex = null) => {
    if (!audioList.length) return

    // Only one audio player is allowed at a time.
    stopAudio()
    const session = audioSessionRef.current + 1
    audioSessionRef.current = session
    setPlayingAudio(true)
    setPlayingMessageIndex(messageIndex)

    try {
      for (const encoded of audioList) {
        // If the user pressed Stop while this chunk was playing, abort the sequence.
        if (audioSessionRef.current !== session) break

        await new Promise((resolve) => {
          const audio = new Audio(`data:audio/wav;base64,${encoded}`)
          audioRef.current = audio

          const finish = () => {
            audio.onended = null
            audio.onerror = null
            if (audioRef.current === audio) audioRef.current = null
            resolve()
          }

          audio.onended = finish
          audio.onerror = finish
          audio.play().catch(finish)
        })

        if (audioSessionRef.current !== session) break
      }
    } finally {
      // Do not reset state if another audio was started immediately after this one.
      if (audioSessionRef.current === session) {
        setPlayingAudio(false)
        setPlayingMessageIndex(null)
      }
    }
  }


  const send = async (text = input, options = {}) => {
    text = text.trim()
    if (!text || busy) return

    setInput('')
    setError('')
    const userDisplayText = options.displayText || text
    setMessages((m) => [...m, { role: 'user', text: userDisplayText }])
    setBusy(true)

    try {
      let data

      if (language === 'en') {
        // English is completely independent of Sarvam.
        data = await queryLegalAssistant(text, activeCategory, 5)
        data.display_answer = data.answer
        data.audio = []
      } else {
        // Sarvam is used only for non-English languages.
        data = await queryMultilingualAssistant(
          text,
          language,
          activeCategory,
          5,
          true,
          Boolean(options.inputIsEnglish)
        )
      }

      const assistantMessageIndex = messages.length + 1
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          text: data.display_answer || data.answer,
          englishText: data.answer,
          sources: data.sources || [],
          followups: data.follow_up_questions || [],
          in_scope: data.in_scope,
          audio: data.audio || [],
        },
      ])

      if (language !== 'en' && data.audio?.length) {
        playAudioChunks(data.audio, assistantMessageIndex)
      }
    } catch (e) {
      setError(e.message)
      setMessages((m) => m.slice(0, -1))
    } finally {
      setBusy(false)
    }
  }

  const startEnglishVoice = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      setError('Voice input is not supported by this browser. Try Chrome or Edge.')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-IN'
    recognition.interimResults = false
    recognition.continuous = false

    recognition.onstart = () => setRecording(true)
    recognition.onend = () => setRecording(false)
    recognition.onerror = () => {
      setRecording(false)
      setError('Could not capture your voice. Please try again.')
    }
    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript
      setInput(text)
      setTimeout(() => send(text), 0)
    }

    recognitionRef.current = recognition
    recognition.start()
  }

  const startIndianVoice = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError('Audio recording is not supported by this browser.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      audioChunks.current = []

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunks.current.push(event.data)
      }

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop())
        setRecording(false)

        // Normalize the browser's WebM MIME string. Some browsers return
        // `audio/webm;codecs=opus`; the backend normalizes it before sending
        // to Sarvam, while this keeps the recorded Blob consistently WebM.
        const blob = new Blob(audioChunks.current, {
          type: 'audio/webm',
        })

        if (!blob.size) {
          setError('No audio was recorded.')
          return
        }

        setBusy(true)
        setError('')

        try {
          const stt = await speechToEnglish(blob, language)
          if (!stt.text) throw new Error('Could not understand the audio.')

          // stt.text is English for the RAG pipeline; original_text is kept
          // visible in the selected Indian language so the conversation feels
          // genuinely multilingual.
          await send(stt.text, {
            displayText: stt.original_text || stt.text,
            inputIsEnglish: true,
          })
        } catch (e) {
          setError(e.message)
          setBusy(false)
        }
      }

      mediaRecorder.current = recorder
      recorder.start()
      setRecording(true)
    } catch {
      setError('Microphone permission was denied or unavailable.')
    }
  }

  const toggleVoice = () => {
    if (recording) {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
        recognitionRef.current = null
      }
      if (mediaRecorder.current?.state !== 'inactive') {
        mediaRecorder.current.stop()
      }
      return
    }

    if (language === 'en') startEnglishVoice()
    else startIndianVoice()
  }

  const lastAnswer = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant' && m.in_scope !== false)

  const report = async () => {
    if (!lastAnswer) return

    const q = [...messages]
      .reverse()
      .find((m) => m.role === 'user')

    setReporting(true)

    try {
      const blob = await downloadQAReport({
        query: q?.text || '',
        answer: lastAnswer.englishText || lastAnswer.text,
        category: activeCategory,
        sources: lastAnswer.sources || [],
      })

      const a = document.createElement('a')
      const url = URL.createObjectURL(blob)
      a.href = url
      a.download = 'lawlens_legal_report.pdf'
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(e.message)
    } finally {
      setReporting(false)
    }
  }

  useEffect(() => {
    return () => {
      // Unmount cleanup must only release resources; do not call setState here.
      audioSessionRef.current += 1
      if (audioRef.current) {
        try { audioRef.current.pause() } catch {}
        try { audioRef.current.currentTime = 0 } catch {}
        audioRef.current = null
      }
      if (recognitionRef.current) {
        try { recognitionRef.current.abort?.() } catch {}
        recognitionRef.current = null
      }
      if (mediaRecorder.current && mediaRecorder.current.state !== 'inactive') {
        try { mediaRecorder.current.stop() } catch {}
      }
      mediaRecorder.current = null
    }
  }, [])

  return (
    <div className="mx-auto flex h-full max-w-5xl flex-col px-4 py-5 lg:px-6">
      <div className="mb-4">
        <h1 className="section-title">Legal Assistant</h1>
        <p className="mt-1 text-sm text-muted">
          Ask questions about Indian law and get answers grounded in your connected legal knowledge base.
        </p>
      </div>

      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {categories.map((c) => {
          const Icon = iconMap[c.id]
          return (
            <button
              key={c.id}
              onClick={() => {
                setActiveCategory(c.id)
                setMessages([])
              }}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
                activeCategory === c.id
                  ? 'bg-accent text-accent-fg'
                  : 'border border-border bg-surface text-muted hover:bg-surface-2'
              }`}
            >
              <Icon className="h-4 w-4" />
              {c.label}
            </button>
          )
        })}
      </div>

      <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {messages.length === 0 && (
            <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft">
                <Sparkles className="h-7 w-7 text-accent" />
              </div>

              <h2 className="mt-4 font-serif text-xl font-semibold">
                What would you like to know?
              </h2>

              <p className="mt-1 max-w-md text-sm text-muted">
                Ask a legal question. LawLens will retrieve relevant sources and provide practical next steps.
              </p>

              <div className="mt-5 grid max-w-xl gap-2 sm:grid-cols-2">
                {[
                  'What documents do I need for a consumer complaint?',
                  'Explain my employment termination rights',
                  'What should I review in a rental agreement?',
                  'How does a business contract dispute work?',
                ].map((q) => (
                  <button
                    key={q}
                    onClick={() => send(q)}
                    className="rounded-xl border border-border bg-surface px-3 py-2.5 text-left text-xs hover:border-accent hover:bg-accent-soft"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div
              key={i}
              className={`mb-4 flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`${
                  m.role === 'user'
                    ? 'max-w-[80%] bg-accent text-accent-fg'
                    : 'w-full max-w-[90%] bg-surface-2 text-text'
                } rounded-2xl px-4 py-3 text-sm leading-6`}
              >
                {m.role === 'user' ? (
                  <p className="whitespace-pre-wrap">{m.text}</p>
                ) : (
                  <div className="leading-6">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        h1: ({ children }) => <h1 className="mb-3 mt-5 text-xl font-bold first:mt-0">{children}</h1>,
                        h2: ({ children }) => <h2 className="mb-2 mt-5 text-lg font-bold first:mt-0">{children}</h2>,
                        h3: ({ children }) => <h3 className="mb-2 mt-4 text-base font-semibold">{children}</h3>,
                        p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
                        ul: ({ children }) => <ul className="mb-3 ml-5 list-disc space-y-1">{children}</ul>,
                        ol: ({ children }) => <ol className="mb-3 ml-5 list-decimal space-y-1">{children}</ol>,
                        li: ({ children }) => <li className="pl-1">{children}</li>,
                        strong: ({ children }) => <strong className="font-bold">{children}</strong>,
                        em: ({ children }) => <em className="italic">{children}</em>,
                        a: ({ href, children }) => (
                          <a href={href} target="_blank" rel="noopener noreferrer" className="text-accent underline">
                            {children}
                          </a>
                        ),
                        blockquote: ({ children }) => <blockquote className="my-3 border-l-4 border-accent pl-4 italic">{children}</blockquote>,
                        code: ({ children }) => <code className="rounded bg-surface px-1 py-0.5 text-xs">{children}</code>,
                        hr: () => <hr className="my-4 border-border" />,
                      }}
                    >
                      {m.text}
                    </ReactMarkdown>

                    {m.audio?.length > 0 && (
                      <button
                        onClick={() =>
                          playingAudio && playingMessageIndex === i
                            ? stopAudio()
                            : playAudioChunks(m.audio, i)
                        }
                        className={`mt-2 inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted hover:text-accent ${
                          playingAudio && playingMessageIndex === i ? 'border-danger text-danger' : ''
                        }`}
                      >
                        {playingAudio && playingMessageIndex === i ? (
                          <>⏹ Stop voice</>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" />
                            Listen in {selectedLanguage.label}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}

                {m.sources?.length > 0 && (
                  <div className="mt-4 border-t border-border pt-3">
                    <p className="mb-2 text-xs font-semibold text-muted">Sources</p>
                    {m.sources.map((s) => (
                      <div key={s.chunk_id} className="mb-2 rounded-lg border border-border bg-surface p-2 text-xs">
                        <b>{s.act_name}</b>{' — '}{s.section}
                        <p className="mt-1 text-muted">{s.text_snippet}</p>
                      </div>
                    ))}
                  </div>
                )}

                {m.followups?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {m.followups.map((q) => (
                      <button key={q} onClick={() => send(q)} className="chip">
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {busy && (
            <div className="flex items-center gap-2 text-sm text-muted">
              <Loader2 className="h-4 w-4 animate-spin" />
              {language === 'en'
                ? 'Searching the legal knowledge base and generating an answer…'
                : 'Translating, searching the legal knowledge base, and preparing your answer…'}
            </div>
          )}

          <div ref={end} />
        </div>

        {error && (
          <div className="border-t border-danger/20 bg-danger-soft px-4 py-2 text-xs text-danger">
            {error}
          </div>
        )}

        <div className="border-t border-border-soft p-3">
          <div className="flex items-end gap-2">
            <button
              onClick={toggleVoice}
              disabled={busy}
              className={`btn-outline h-11 w-11 p-0 ${recording ? 'border-danger text-danger' : ''}`}
              title={recording ? 'Stop voice input' : `Voice input (${selectedLanguage.label})`}
            >
              {recording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
              rows={1}
              placeholder={`Ask a legal question in ${selectedLanguage.label}…`}
              className="textarea min-h-11"
            />

            <button
              onClick={() => send()}
              disabled={!input.trim() || busy}
              className="btn-primary h-11 w-11 p-0"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between">
            <div className="flex gap-2">
              <button
                onClick={() => navigate('/generate-document')}
                className="text-xs text-muted hover:text-accent"
              >
                <FilePlus className="mr-1 inline h-3.5 w-3.5" />
                Generate document
              </button>
            </div>

            {lastAnswer && (
              <button
                disabled={reporting}
                onClick={report}
                className="text-xs text-muted hover:text-accent"
              >
                {reporting ? (
                  <Loader2 className="mr-1 inline h-3 w-3 animate-spin" />
                ) : (
                  <Download className="mr-1 inline h-3 w-3" />
                )}
                PDF report
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
