import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || '애플리케이션 실행 중 오류가 발생했습니다.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-light-surface px-page-margin py-gutter-xl text-light-on-surface font-body">
          <div className="max-w-lg w-full p-gutter-xl border border-light-outline-variant bg-light-surface-container-lowest shadow-[4px_4px_0px_0px_#000000] flex flex-col gap-gutter-md">
            <h1 className="font-headline text-headline-md text-light-error">
              문제가 발생했습니다
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-fit px-gutter-lg py-2.5 rounded border border-light-outline-variant bg-light-primary text-light-on-primary font-label text-label-lg cursor-pointer"
            >
              새로고침
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
