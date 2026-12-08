import React, { useState } from 'react';
import type { AppRoute, UserProfile } from '../types';

const HERO_IMAGE_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrDbJb_ObqTivuEGO-COe8U86RbuPOVVk3M2rfIA26bifyAOj7KGtfQalj9puW8Lu9Ja0j8lMAxEYPjq77n3e9g9A0XdZXutGMmjLqsVlpO_paPcVPoITUXwB3pKvNWalYUf2V9ExsxPXPMnIP5e3yMA62m9PRMvKdma1RAXFAeCHNLMBbwUojb4ozwndI4415W19-VmGN8rc5sxOshsLMQP1wEqAvmERK_NajhWKB7tULluA3aVXc7mvM0M-PxquHSi';

interface MainPageProps {
  user: UserProfile | null;
  notice?: string | null;
  onDismissNotice?: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function MainPage({ user, notice, onDismissNotice, onNavigate }: MainPageProps) {
  const [imageError, setImageError] = useState(false);

  const go = (e: React.MouseEvent, route: AppRoute) => {
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-page-margin py-section flex flex-col gap-section">
      {notice && (
        <div
          role="status"
          className="px-gutter-lg py-gutter-md rounded-none border border-light-outline-variant bg-light-primary-container text-light-on-primary-container shadow-[4px_4px_0px_0px_#000000] flex items-center justify-between gap-gutter-md"
        >
          <span className="font-body text-body-md">{notice}</span>
          {onDismissNotice && (
            <button
              type="button"
              onClick={onDismissNotice}
              aria-label="알림 닫기"
              className="px-gutter-sm py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm cursor-pointer"
            >
              닫기
            </button>
          )}
        </div>
      )}

      {/* Focused Hero Banner */}
      <section className="rounded-none border border-light-outline-variant bg-light-surface-container-lowest shadow-[4px_4px_0px_0px_#000000] p-gutter-xl md:p-12 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-md">
            <span className="inline-flex w-fit items-center gap-1.5 px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary-container border border-light-outline-variant">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                chat_bubble
              </span>
              <span className="font-label text-label-sm">학습 상담 챗봇 웹서비스</span>
            </span>
            <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
              학습 고민을 바로 나누고 체계적으로 정리하세요
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
              파이썬 학습상담은 챗봇과의 대화를 통해 학습 방향과 궁금한 점을 편하게 상담할 수 있는
              웹서비스입니다. {user ? `${user.name}님, 지금 바로 상담을 시작해 보세요.` : '로그인 후 바로 상담을 시작해 보세요.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-md">
            <a
              href="/chatbot"
              onClick={(e) => go(e, '/chatbot')}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded border border-light-outline-variant bg-light-primary text-light-on-primary shadow-[4px_4px_0px_0px_#000000] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-opacity duration-state-change whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                chat
              </span>
              <span className="font-label text-label-lg">학습 상담 시작하기</span>
            </a>

            {user ? (
              <a
                href="/user-info"
                onClick={(e) => go(e, '/user-info')}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-opacity duration-state-change whitespace-nowrap"
              >
                <span className="font-label text-label-lg">회원 정보 관리</span>
              </a>
            ) : (
              <a
                href="/signup"
                onClick={(e) => go(e, '/signup')}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-opacity duration-state-change whitespace-nowrap"
              >
                <span className="font-label text-label-lg">회원가입 하러가기</span>
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-none overflow-hidden border border-light-outline-variant bg-light-surface-container-low">
            {!imageError ? (
              <img
                src={HERO_IMAGE_URL}
                alt="학습 상담 챗봇을 이용하며 공부하는 학습자 일러스트"
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="w-full aspect-[4/3] object-cover block"
              />
            ) : (
              <div className="w-full aspect-[4/3] bg-light-surface-container-low flex flex-col items-center justify-center p-gutter-lg text-center gap-gutter-sm">
                <div className="w-16 h-16 rounded border border-light-outline-variant bg-light-primary-container text-light-on-primary-container flex items-center justify-center shadow-[3px_3px_0px_0px_#000000]">
                  <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                    menu_book
                  </span>
                </div>
                <span className="font-headline text-headline-sm text-light-on-surface">
                  체계적인 1:1 학습 상담
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  학습 계획 수립부터 과목별 복습 전략까지
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3-Column Service Summary */}
      <section aria-labelledby="service-summary-title" className="flex flex-col gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <h2 id="service-summary-title" className="font-headline text-headline-md text-light-on-surface">
            제공 서비스 안내
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            서비스에서 이용하실 수 있는 주요 화면과 기능입니다.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          {/* Card 1: Chatbot */}
          <article className="h-full p-gutter-lg rounded-none border border-light-outline-variant bg-light-surface-container-lowest shadow-[4px_4px_0px_0px_#000000] flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-sm">
              <div className="w-10 h-10 rounded border border-light-outline-variant bg-light-primary text-light-on-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  forum
                </span>
              </div>
              <header className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-headline-sm text-light-on-surface">
                  학습 상담 챗봇
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  챗봇 입력 페이지
                </p>
              </header>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                학습 중 궁금한 내용이나 상담이 필요한 주제를 메시지 입력창에 작성해 챗봇과 대화할 수
                있습니다.
              </p>
            </div>
            <a
              href="/chatbot"
              onClick={(e) => go(e, '/chatbot')}
              className="inline-flex items-center gap-1 font-label text-label-lg text-light-on-surface hover:text-light-secondary underline w-fit"
            >
              <span>챗봇 페이지 이동</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </a>
          </article>

          {/* Card 2: Auth */}
          <article className="h-full p-gutter-lg rounded-none border border-light-outline-variant bg-light-surface-container-lowest shadow-[4px_4px_0px_0px_#000000] flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-sm">
              <div className="w-10 h-10 rounded border border-light-outline-variant bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  person_add
                </span>
              </div>
              <header className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-headline-sm text-light-on-surface">
                  간편한 회원 인증
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  로그인 · 회원가입 페이지
                </p>
              </header>
              <p className="font-body text-body-md text-light-on-surface-variant text-balance">
                신규 회원가입으로 계정을 만들고, 등록된 정보로 안전하게 로그인하여 서비스를 이용할 수
                있습니다.
              </p>
            </div>
            <a
              href="/login"
              onClick={(e) => go(e, '/login')}
              className="inline-flex items-center gap-1 font-label text-label-lg text-light-on-surface hover:text-light-secondary underline w-fit"
            >
              <span>로그인 페이지 이동</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </a>
          </article>

          {/* Card 3: User Info Management */}
          <article className="h-full p-gutter-lg rounded-none border border-light-outline-variant bg-light-surface-container-lowest shadow-[4px_4px_0px_0px_#000000] flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-sm">
              <div className="w-10 h-10 rounded border border-light-outline-variant bg-light-secondary text-light-on-secondary flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  manage_accounts
                </span>
              </div>
              <header className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-headline-sm text-light-on-surface">
                  회원 정보 관리
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  정보 수정 · 회원 탈퇴
                </p>
              </header>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                내 계정 정보를 확인하고 관리할 수 있으며, 필요 시 회원 탈퇴 버튼을 통해 계정을 삭제할
                수 있습니다.
              </p>
            </div>
            <a
              href="/user-info"
              onClick={(e) => go(e, '/user-info')}
              className="inline-flex items-center gap-1 font-label text-label-lg text-light-on-surface hover:text-light-secondary underline w-fit"
            >
              <span>정보 관리 이동</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </a>
          </article>
        </div>
      </section>
    </main>
  );
}
