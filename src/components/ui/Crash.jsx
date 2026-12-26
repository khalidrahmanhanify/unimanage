import { Component } from 'react'
import { TriangleAlert } from 'lucide-react'
import { Empty } from './Bits'
import { Button } from './Button'

/** Keeps a fault in one page from taking the whole app down. */
export class Crash extends Component {
  state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  render() {
    if (!this.state.broken) return this.props.children
    return (
      <div className="mx-auto max-w-[1240px] rounded-2xl bg-card shadow-card">
        <Empty
          icon={TriangleAlert}
          title="This page stopped working"
          action={<Button variant="primary" onClick={() => window.location.reload()}>Reload the Page</Button>}
        >
          Your data in Oracle is not affected. Reload the page to carry on.
        </Empty>
      </div>
    )
  }
}
