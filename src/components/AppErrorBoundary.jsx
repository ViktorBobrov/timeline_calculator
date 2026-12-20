import { Component } from 'react';

export default class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="page">
          <h1>Калькулятор рабочих сроков</h1>
          <p className="error" role="alert">
            Что-то пошло не так. Обновите страницу.
          </p>
          <div className="share">
            <button
              type="button"
              onClick={() => {
                window.location.reload();
              }}
            >
              Обновить страницу
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}