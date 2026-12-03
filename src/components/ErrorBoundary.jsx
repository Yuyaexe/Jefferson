import React from 'react'

/**
 * Evita tela azul vazia: mostra o erro e permite recarregar.
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('RPG Maestro crash:', error, info?.componentStack)
  }

  handleReload = () => {
    window.location.reload()
  }

  handleResetSession = () => {
    try {
      localStorage.removeItem('rpg-maestro-store')
    } catch {
      // ignore
    }
    window.location.reload()
  }

  render() {
    if (this.state.error) {
      return (
        <div className="fatal-error">
          <h1>Algo quebrou a tela</h1>
          <p>{this.state.error?.message || String(this.state.error)}</p>
          <div className="fatal-error-actions">
            <button type="button" onClick={this.handleReload}>
              Recarregar
            </button>
            <button type="button" onClick={this.handleResetSession}>
              Limpar sessão e recarregar
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
