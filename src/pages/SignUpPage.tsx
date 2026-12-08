import React, { useState } from 'react';
import {
  signInWithGoogleAccount,
  signUpWithEmailPassword,
  translateFirebaseAuthError,
} from '../lib/firebase';
import type { AppRoute, UserProfile } from '../types';

interface SignUpPageProps {
  onSignUpSuccess: (user: UserProfile) => void;
  onNavigate: (route: AppRoute) => void;
}

function GoogleIcon() {
  return (
    <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.14H1.04v3.14C3.05 21.17 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.03c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.17H1.04C.38 7.49 0 8.99 0 11.67c0 2.68.38 4.18 1.04 5.5l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.79 0 3.4.62 4.67 1.83l3.5-3.5C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.83 1.04 6.17l3.99 3.14c.98-2.95 3.73-4.56 6.97-4.56Z"
      />
    </svg>
  );
}

export function SignUpPage({ onSignUpSuccess, onNavigate }: SignUpPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length > 40) {
      setErrorMessage('이름을 1자 이상 40자 이하로 입력해 주세요.');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setErrorMessage('비밀번호는 영문, 숫자 조합 8자 이상 입력해 주세요.');
      return;
    }
    if (password !== passwordConfirm) {
      setErrorMessage('비밀번호와 비밀번호 확인이 일치하지 않습니다.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await signUpWithEmailPassword({
        name: trimmedName,
        email: email.trim(),
        password,
      });
      onSignUpSuccess(created);
    } catch (err) {
      setErrorMessage(translateFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setErrorMessage(null);
    setGoogleSubmitting(true);
    try {
      const created = await signInWithGoogleAccount();
      onSignUpSuccess(created);
    } catch (err) {
      setErrorMessage(translateFirebaseAuthError(err));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const busy = submitting || googleSubmitting;

  return (
    <article className="p-gutter-xl rounded-none border border-light-outline-variant bg-light-surface-container-lowest shadow-[4px_4px_0px_0px_#000000] flex flex-col gap-gutter-lg">
      <header className="flex flex-col gap-gutter-xs text-center">
        <h1 className="font-headline text-headline-md text-light-on-surface">회원가입</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          새 계정을 만들고 학습 상담 챗봇을 이용해 보세요.
        </p>
      </header>

      {errorMessage && (
        <div
          role="alert"
          className="px-gutter-md py-2.5 rounded bg-light-error-container border border-light-outline-variant text-light-on-error-container"
        >
          <span className="font-body text-body-sm">{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface">이름</span>
          <input
            type="text"
            name="name"
            required
            maxLength={40}
            disabled={busy}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="김서연"
            autoComplete="name"
            className="w-full px-3 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-tertiary focus:ring-1 focus:ring-light-tertiary focus:outline-none transition-colors duration-state-change"
          />
        </label>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface">이메일 주소</span>
          <div className="relative flex items-center">
            <span
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            >
              mail
            </span>
            <input
              type="email"
              name="email"
              required
              maxLength={120}
              disabled={busy}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@study.kr"
              inputMode="email"
              autoComplete="email"
              className="w-full pl-10 pr-3 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-tertiary focus:ring-1 focus:ring-light-tertiary focus:outline-none transition-colors duration-state-change"
            />
          </div>
        </label>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface">비밀번호</span>
          <input
            type="password"
            name="password"
            required
            disabled={busy}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            placeholder="비밀번호를 입력하세요"
            aria-describedby="signup-password-hint"
            className="w-full px-3 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-tertiary focus:ring-1 focus:ring-light-tertiary focus:outline-none transition-colors duration-state-change"
          />
          <span id="signup-password-hint" className="font-body text-body-sm text-light-on-surface-variant">
            영문, 숫자 조합 8자 이상 입력해 주세요.
          </span>
        </label>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface">비밀번호 확인</span>
          <input
            type="password"
            name="password_confirm"
            required
            disabled={busy}
            value={passwordConfirm}
            onChange={(e) => setPasswordConfirm(e.target.value)}
            autoComplete="new-password"
            placeholder="비밀번호를 다시 입력하세요"
            aria-describedby="signup-password-confirm-hint"
            className="w-full px-3 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-tertiary focus:ring-1 focus:ring-light-tertiary focus:outline-none transition-colors duration-state-change"
          />
          <span
            id="signup-password-confirm-hint"
            className="font-body text-body-sm text-light-on-surface-variant"
          >
            확인을 위해 동일한 비밀번호를 입력해 주세요.
          </span>
        </label>

        <button
          type="submit"
          disabled={busy}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded border border-light-outline-variant bg-light-primary text-light-on-primary hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-opacity duration-state-change mt-2 cursor-pointer"
        >
          <span className="font-label text-label-lg">
            {submitting ? '가입 처리 중...' : '회원가입 완료'}
          </span>
        </button>

        <div className="flex items-center gap-gutter-sm my-1">
          <span className="flex-1 h-px bg-light-outline-variant" />
          <span className="font-body text-body-sm text-light-on-surface-variant">또는</span>
          <span className="flex-1 h-px bg-light-outline-variant" />
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogleSignUp}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface shadow-[2px_2px_0px_0px_#000000] hover:bg-light-surface-container-low disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change cursor-pointer"
        >
          <GoogleIcon />
          <span className="font-label text-label-lg whitespace-nowrap">
            {googleSubmitting ? 'Google 연결 중...' : 'Google 계정으로 회원가입'}
          </span>
        </button>
      </form>

      <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-center gap-gutter-xs">
        <span className="font-body text-body-md text-light-on-surface-variant">
          이미 계정이 있으신가요?
        </span>
        <a
          href="/login"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/login');
          }}
          className="font-label text-label-lg text-light-on-surface hover:text-light-secondary underline"
        >
          로그인
        </a>
      </footer>
    </article>
  );
}
