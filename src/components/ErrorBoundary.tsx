import { Component, type ErrorInfo, type ReactNode } from 'react'

type State = { failed: boolean }

/** Last safety net: if a screen crashes, show a message with a reload button instead of a blank page. */
class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('The app crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="auth-loading" lang="ar" dir="rtl" role="alert">
        <div className="crash-screen">
          <p>صار خطأ غير متوقع.</p>
          <button className="auth-primary" onClick={() => window.location.reload()} type="button">
            إعادة تحميل اللعبة
          </button>
        </div>
      </main>
    )
  }
}

export default ErrorBoundary
