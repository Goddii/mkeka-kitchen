import { Component } from "react";

/** Last-resort fallback so a render error never leaves a blank screen. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div role="alert" className="flex min-h-[100dvh] flex-col items-center justify-center bg-ivory px-6 text-center">
        <h1 className="font-serif text-4xl">Something went wrong.</h1>
        <p className="mt-3 max-w-sm text-sm text-stone">Please refresh the page. If it keeps happening, reach us on WhatsApp.</p>
        <a href="/" className="btn-primary mt-8">Back to home</a>
      </div>
    );
  }
}
