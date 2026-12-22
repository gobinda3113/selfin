import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="card m-4 border border-danger/30">
          <div className="flex items-start gap-3">
            <span aria-hidden="true" className="material-symbols-outlined text-danger text-[26px]">error_outline</span>
            <div>
              <p className="font-semibold">This section failed to load</p>
              <p className="text-body-sm text-on-surface-variant">
                The rest of the app still works. Try reloading the page if the problem stays.
              </p>
              <button type="button" className="btn-outline mt-3" onClick={() => window.location.reload()}>
                Reload page
              </button>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
