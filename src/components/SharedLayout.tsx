import React, { useState } from 'react';
import type { AppRoute, UserProfile } from '../types';

interface SharedLayoutProps {
  currentRoute: AppRoute;
  user: UserProfile | null;
  onNavigate: (route: AppRoute) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export function SharedLayout({
  currentRoute,
  user,
  onNavigate,
  onLogout,
  children,
}: SharedLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ route: AppRoute; label: string }> = [
    { route: '/', label: '홈' },
    { route: '/chatbot', label: '학습 상담 챗봇' },
    { route: '/user-info', label: '회원 정보 관리' },
  ];

  const handleLinkClick = (e: React.MouseEvent, route: AppRoute) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      <header className="sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-6xl mx-auto px-page-margin h-16 flex items-center justify-between gap-gutter-md">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="flex items-center gap-gutter-sm text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded shrink-0 whitespace-nowrap"
          >
            <span className="w-8 h-8 rounded border border-light-outline-variant bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                school
              </span>
            </span>
            <span className="font-headline text-headline-sm text-light-on-surface whitespace-nowrap">
              길잡이 학습상담
            </span>
          </a>

          <nav aria-label="주 메뉴" className="hidden md:flex items-center gap-gutter-lg">
            {navItems.map((item) => {
              const isActive = currentRoute === item.route;
              return (
                <a
                  key={item.route}
                  href={item.route}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => handleLinkClick(e, item.route)}
                  className={`font-label text-label-lg py-5 whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                    isActive
                      ? 'text-light-on-surface border-b-2 border-light-on-surface'
                      : 'text-light-on-surface-variant hover:text-light-secondary'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-gutter-sm shrink-0">
            {user ? (
              <>
                <a
                  href="/user-info"
                  onClick={(e) => handleLinkClick(e, '/user-info')}
                  className="hidden sm:inline-flex items-center justify-center gap-1.5 px-gutter-md py-2 rounded-lg border border-light-outline-variant bg-light-primary-container text-light-on-primary-container hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-opacity duration-state-change whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    person
                  </span>
                  <span className="font-label text-label-md">{user.name}님</span>
                </a>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center justify-center px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change whitespace-nowrap cursor-pointer"
                >
                  <span className="font-label text-label-lg">로그아웃</span>
                </button>
              </>
            ) : (
              <>
                <a
                  href="/login"
                  onClick={(e) => handleLinkClick(e, '/login')}
                  className="inline-flex items-center justify-center px-gutter-md py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-opacity duration-state-change whitespace-nowrap"
                >
                  <span className="font-label text-label-lg">로그인</span>
                </a>
                <a
                  href="/signup"
                  onClick={(e) => handleLinkClick(e, '/signup')}
                  className="inline-flex items-center justify-center px-gutter-md py-2 rounded border border-light-outline-variant bg-light-primary text-light-on-primary hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-opacity duration-state-change whitespace-nowrap"
                >
                  <span className="font-label text-label-lg">회원가입</span>
                </a>
              </>
            )}

            <button
              type="button"
              aria-label="메뉴 열기"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="모바일 메뉴"
            className="md:hidden border-t border-light-outline-variant bg-light-surface-container-lowest px-page-margin py-gutter-md flex flex-col gap-gutter-sm"
          >
            {navItems.map((item) => {
              const isActive = currentRoute === item.route;
              return (
                <a
                  key={item.route}
                  href={item.route}
                  onClick={(e) => handleLinkClick(e, item.route)}
                  className={`px-3 py-2.5 rounded border font-label text-label-lg ${
                    isActive
                      ? 'border-light-outline-variant bg-light-primary text-light-on-primary'
                      : 'border-transparent text-light-on-surface-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        )}
      </header>

      {children}

      <footer className="border-t border-light-outline-variant bg-light-surface-container-lowest">
        <div className="max-w-6xl mx-auto px-page-margin py-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            © 2026 길잡이 학습상담. 모든 권리 보유.
          </span>
          <div className="flex items-center gap-gutter-lg">
            {navItems.map((item) => (
              <a
                key={item.route}
                href={item.route}
                onClick={(e) => handleLinkClick(e, item.route)}
                className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

interface AuthLayoutProps {
  onNavigate: (route: AppRoute) => void;
  children: React.ReactNode;
}

export function AuthLayout({ onNavigate, children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-surface text-light-on-surface font-body px-page-margin py-gutter-xl">
      <header className="max-w-md w-full mx-auto flex items-center justify-center">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="flex items-center gap-gutter-sm text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded whitespace-nowrap"
        >
          <span className="w-8 h-8 rounded border border-light-outline-variant bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              school
            </span>
          </span>
          <span className="font-headline text-headline-sm text-light-on-surface">
            길잡이 학습상담
          </span>
        </a>
      </header>

      <main className="max-w-md w-full mx-auto my-auto py-gutter-xl">{children}</main>

      <footer className="max-w-md w-full mx-auto text-center">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
        >
          메인 페이지로 돌아가기
        </a>
      </footer>
    </div>
  );
}
