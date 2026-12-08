import React, { useEffect, useState } from 'react';
import {
  deleteFirebaseUserAccount,
  translateFirebaseAuthError,
  updateFirebaseProfile,
  USER_EMAIL_MAX_LENGTH,
  USER_NAME_MAX_LENGTH,
} from '../lib/firebase';
import type { AppRoute, UserProfile } from '../types';

interface UserInfoPageProps {
  user: UserProfile | null;
  onUserUpdated: (user: UserProfile) => void;
  onAccountDeleted: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function UserInfoPage({
  user,
  onUserUpdated,
  onAccountDeleted,
  onNavigate,
}: UserInfoPageProps) {
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [newPassword, setNewPassword] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  if (!user) {
    return (
      <main className="flex-1 max-w-3xl w-full mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            회원 정보 관리
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            등록된 회원 정보를 확인하고 수정하거나, 회원 탈퇴를 진행할 수 있습니다.
          </p>
        </div>

        <article className="p-gutter-xl rounded-none border border-light-outline-variant bg-light-surface-container-lowest shadow-[4px_4px_0px_0px_#000000] flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            로그인이 필요합니다
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            회원 정보 조회, 수정 및 회원 탈퇴 기능을 이용하려면 먼저 로그인해 주세요.
          </p>
          <div className="flex flex-wrap items-center gap-gutter-md pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="inline-flex items-center justify-center px-gutter-lg py-3 rounded border border-light-outline-variant bg-light-primary text-light-on-primary shadow-[4px_4px_0px_0px_#000000] hover:opacity-90 font-label text-label-lg cursor-pointer"
            >
              로그인 페이지로 이동
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/signup')}
              className="inline-flex items-center justify-center px-gutter-lg py-3 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:opacity-90 font-label text-label-lg cursor-pointer"
            >
              회원가입
            </button>
          </div>
        </article>
      </main>
    );
  }

  const isGoogleUser = user.provider === 'google.com';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSuccess(false);
    setErrorMessage(null);

    if (newPassword && (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword))) {
      setErrorMessage('새 비밀번호는 영문과 숫자를 조합해 8자 이상 입력해 주세요.');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateFirebaseProfile({
        name: name.trim(),
        email: isGoogleUser ? user.email : email.trim(),
        newPassword: !isGoogleUser && newPassword ? newPassword : undefined,
      });
      onUserUpdated(updated);
      setNewPassword('');
      setSaveSuccess(true);
    } catch (err) {
      setErrorMessage(translateFirebaseAuthError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setErrorMessage(null);
    try {
      await deleteFirebaseUserAccount();
      onAccountDeleted();
    } catch (err) {
      setErrorMessage(translateFirebaseAuthError(err));
      setDeleting(false);
    }
  };

  return (
    <main className="flex-1 max-w-3xl w-full mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
      {/* Page Header */}
      <div className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
          회원 정보 관리
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          등록된 회원 정보를 확인하고 수정하거나, 회원 탈퇴를 진행할 수 있습니다.
        </p>
      </div>

      {/* Identity Summary Banner */}
      <section
        aria-label="계정 요약"
        className="p-gutter-lg rounded-none border border-light-outline-variant bg-light-surface-container-lowest shadow-[4px_4px_0px_0px_#000000] flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
      >
        <div className="flex items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-full bg-light-primary-container border border-light-outline-variant text-light-on-primary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              person
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-headline text-headline-sm text-light-on-surface">{user.name}</span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              {user.email}
            </span>
          </div>
        </div>
        <span className="font-label text-label-sm px-3 py-1 rounded-full bg-light-secondary text-light-on-secondary border border-light-outline-variant w-fit whitespace-nowrap">
          {isGoogleUser ? 'Google 계정 연결됨' : user.statusLabel || '정상 이용 중'}
        </span>
      </section>

      {/* Account Info Edit Card */}
      <article className="p-gutter-lg rounded-none border border-light-outline-variant bg-light-surface-container-lowest shadow-[4px_4px_0px_0px_#000000] flex flex-col gap-gutter-lg">
        <header className="flex flex-col gap-gutter-xs border-b border-light-outline-variant pb-gutter-md">
          <h2 className="font-headline text-headline-sm text-light-on-surface">기본 정보</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            이름과 이메일 주소 등 기본 회원 정보를 관리합니다.
          </p>
        </header>

        <form onSubmit={handleSave} className="flex flex-col gap-gutter-md">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">이름</span>
              <input
                type="text"
                name="name"
                required
                maxLength={USER_NAME_MAX_LENGTH}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSaveSuccess(false);
                }}
                className="w-full px-3 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-body-md focus:border-light-tertiary focus:ring-1 focus:ring-light-tertiary focus:outline-none transition-colors duration-state-change"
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
                  maxLength={USER_EMAIL_MAX_LENGTH}
                  disabled={isGoogleUser}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setSaveSuccess(false);
                  }}
                  inputMode="email"
                  className="w-full pl-10 pr-3 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-body-md disabled:opacity-70 focus:border-light-tertiary focus:ring-1 focus:ring-light-tertiary focus:outline-none transition-colors duration-state-change"
                />
              </div>
            </label>
          </div>

          {!isGoogleUser ? (
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">새 비밀번호</span>
              <input
                type="password"
                name="new_password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setSaveSuccess(false);
                }}
                autoComplete="new-password"
                placeholder="변경을 원할 경우에만 입력하세요"
                className="w-full px-3 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-tertiary focus:ring-1 focus:ring-light-tertiary focus:outline-none transition-colors duration-state-change"
              />
            </label>
          ) : (
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Google 계정을 통해 로그인하여 이메일 및 비밀번호는 Google 계정에서 관리됩니다.
            </p>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="px-gutter-md py-2.5 rounded bg-light-error-container border border-light-outline-variant text-light-on-error-container"
            >
              <span className="font-body text-body-sm">{errorMessage}</span>
            </div>
          )}

          {saveSuccess && (
            <div
              role="status"
              className="px-gutter-md py-2.5 rounded bg-light-primary-container border border-light-outline-variant text-light-on-primary-container"
            >
              <span className="font-body text-body-sm">회원 정보가 저장되었습니다.</span>
            </div>
          )}

          <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center px-gutter-lg py-2.5 rounded border border-light-outline-variant bg-light-primary text-light-on-primary hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-opacity duration-state-change cursor-pointer"
            >
              <span className="font-label text-label-lg">
                {saving ? '저장 중...' : '회원 정보 저장'}
              </span>
            </button>
          </footer>
        </form>
      </article>

      {/* Account Deletion Section */}
      <article className="p-gutter-lg rounded-none border border-light-outline-variant bg-light-surface-container-lowest shadow-[4px_4px_0px_0px_#000000] flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-error">회원 탈퇴</h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              회원 탈퇴를 진행하면 계정 정보가 삭제되며 복구할 수 없습니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded border border-light-outline-variant bg-light-error text-light-on-error hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-error focus-visible:ring-offset-2 transition-opacity duration-state-change shrink-0 whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              delete_forever
            </span>
            <span className="font-label text-label-lg">회원 탈퇴</span>
          </button>
        </div>

        {confirmDeleteOpen && (
          <div className="p-gutter-md rounded border border-light-outline-variant bg-light-error-container text-light-on-error-container flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <p className="font-body text-body-md">정말로 회원 탈퇴를 진행하시겠습니까?</p>
            <div className="flex items-center gap-gutter-sm shrink-0">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteOpen(false)}
                className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-error text-light-on-error font-label text-label-md disabled:opacity-60 cursor-pointer"
              >
                {deleting ? '탈퇴 처리 중...' : '탈퇴 확인'}
              </button>
            </div>
          </div>
        )}
      </article>
    </main>
  );
}
