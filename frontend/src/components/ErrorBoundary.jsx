import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('LawLens UI error:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="min-h-screen bg-bg px-6 py-12 text-text">
        <div className="mx-auto max-w-2xl rounded-2xl border border-danger/30 bg-surface p-6 shadow-soft">
          <h1 className="font-serif text-2xl font-semibold">LawLens could not load this screen</h1>
          <p className="mt-2 text-sm text-muted">A frontend runtime error occurred after navigation.</p>
          <pre className="mt-4 overflow-auto rounded-xl bg-surface-2 p-4 text-xs text-danger whitespace-pre-wrap">
            {this.state.error?.stack || this.state.error?.message || String(this.state.error)}
          </pre>
          <button className="btn-primary mt-5" onClick={() => window.location.reload()}>
            Reload LawLens
          </button>
        </div>
      </div>
    )
  }
}
