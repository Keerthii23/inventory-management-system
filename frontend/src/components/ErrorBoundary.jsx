import { Component } from 'react'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred.',
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="app-content">
          <div className="card">
            <h1 className="page-title">Something went wrong</h1>
            <p className="page-subtitle" style={{ marginBottom: '16px' }}>
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.assign('/')}
            >
              Return to Dashboard
            </button>
          </div>
        </section>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
