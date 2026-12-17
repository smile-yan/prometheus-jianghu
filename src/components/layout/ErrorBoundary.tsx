import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

/**
 * 顶层错误边界：渲染出现未预期异常时给出可恢复的提示页，避免整页白屏。
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fatal" role="alert">
          <div className="fatal-seal">乱</div>
          <h1>江湖起了风浪</h1>
          <p>页面在运功时出了岔子。你的修为存档仍然安好，重新加载即可继续。</p>
          <button className="btn btn-primary" type="button" onClick={() => window.location.reload()}>
            重新加载
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
