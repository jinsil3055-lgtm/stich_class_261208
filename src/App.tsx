import { onAuthStateChanged } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthLayout, SharedLayout } from './components/SharedLayout';
import { auth, ensureUserProfile, logoutFirebaseUser } from './lib/firebase';
import { ChatbotPage } from './pages/ChatbotPage';
import { LoginPage } from './pages/LoginPage';
import { MainPage } from './pages/MainPage';
import { SignUpPage } from './pages/SignUpPage';
import { UserInfoPage } from './pages/UserInfoPage';
import type { AppRoute, UserProfile } from './types';

function parseRoute(pathname: string): AppRoute {
  if (pathname === '/login') return '/login';
  if (pathname === '/signup') return '/signup';
  if (pathname === '/chatbot') return '/chatbot';
  if (pathname === '/user-info') return '/user-info';
  return '/';
}

const ROUTE_TITLES: Record<AppRoute, string> = {
  '/': '메인 페이지 — 길잡이 학습상담',
  '/login': '로그인 페이지 — 길잡이 학습상담',
  '/signup': '회원가입 페이지 — 길잡이 학습상담',
  '/chatbot': '챗봇 입력 페이지 — 길잡이 학습상담',
  '/user-info': '회원 정보 관리 페이지 — 길잡이 학습상담',
};

function AppContent() {
  const [route, setRoute] = useState<AppRoute>(() => parseRoute(window.location.pathname));
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [mainNotice, setMainNotice] = useState<string | null>(null);

  useEffect(() => {
    document.title = ROUTE_TITLES[route];
  }, [route]);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setAuthReady(true);
        return;
      }

      try {
        const profile = await ensureUserProfile(firebaseUser);
        setUser(profile);
      } catch (err) {
        console.error('Failed to load Firebase user profile:', err);
        setUser({
          id: firebaseUser.uid,
          name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || '학습자',
          email: firebaseUser.email || '',
          statusLabel: '정상 이용 중',
          provider: firebaseUser.providerData.some((p) => p.providerId === 'google.com')
            ? 'google.com'
            : 'password',
          emailVerified: firebaseUser.emailVerified,
          createdAt: new Date().toISOString(),
        });
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    if (window.location.pathname !== nextRoute) {
      window.history.pushState(null, '', nextRoute);
    }
    window.scrollTo(0, 0);
  }, []);

  const handleLogout = async () => {
    await logoutFirebaseUser();
    setUser(null);
    setMainNotice('로그아웃되었습니다.');
    navigate('/');
  };

  const handleAuthSuccess = (authedUser: UserProfile) => {
    setUser(authedUser);
    setMainNotice(null);
    navigate('/chatbot');
  };

  const handleAccountDeleted = () => {
    setUser(null);
    setMainNotice('회원 탈퇴가 완료되어 계정 정보가 삭제되었습니다.');
    navigate('/');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface text-light-on-surface font-body">
        <div className="px-gutter-lg py-gutter-md border border-light-outline-variant bg-light-surface-container-lowest shadow-[4px_4px_0px_0px_#000000]">
          <span className="font-label text-label-md">길잡이 학습상담을 불러오는 중입니다...</span>
        </div>
      </div>
    );
  }

  if (route === '/login') {
    return (
      <AuthLayout onNavigate={navigate}>
        <LoginPage onLoginSuccess={handleAuthSuccess} onNavigate={navigate} />
      </AuthLayout>
    );
  }

  if (route === '/signup') {
    return (
      <AuthLayout onNavigate={navigate}>
        <SignUpPage onSignUpSuccess={handleAuthSuccess} onNavigate={navigate} />
      </AuthLayout>
    );
  }

  return (
    <SharedLayout
      currentRoute={route}
      user={user}
      onNavigate={navigate}
      onLogout={handleLogout}
    >
      {route === '/' && (
        <MainPage
          user={user}
          notice={mainNotice}
          onDismissNotice={() => setMainNotice(null)}
          onNavigate={navigate}
        />
      )}
      {route === '/chatbot' && <ChatbotPage user={user} />}
      {route === '/user-info' && (
        <UserInfoPage
          user={user}
          onUserUpdated={setUser}
          onAccountDeleted={handleAccountDeleted}
          onNavigate={navigate}
        />
      )}
    </SharedLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
