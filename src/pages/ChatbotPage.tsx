import React, { useEffect, useRef, useState } from 'react';
import { requestCounselorReply } from '../lib/api';
import {
  appendUserChatTurn,
  CHAT_MESSAGE_MAX_LENGTH,
  loadUserChatMessages,
  resetUserChatMessages,
} from '../lib/firebase';
import type { ChatMessage, UserProfile } from '../types';

interface ChatbotPageProps {
  user: UserProfile | null;
}

function formatKoreanTime(date = new Date()): string {
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const period = hours < 12 ? '오전' : '오후';
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  return `${period} ${displayHour}:${minutes}`;
}

function getGuestDefaultMessages(): ChatMessage[] {
  return [
    {
      id: 'guest-welcome',
      role: 'assistant',
      text: '안녕하세요, 학습자님. 길잡이 학습상담 챗봇입니다. 현재 고민 중인 학습 주제나 질문하고 싶은 내용을 입력해 주세요.',
      timestamp: '오후 4:20',
    },
    {
      id: 'guest-sample-user',
      role: 'user',
      text: '전공 시험이 2주 남았는데 과목별 복습 순서를 어떻게 잡으면 좋을지 상담받고 싶습니다.',
      timestamp: '오후 4:21',
    },
    {
      id: 'guest-sample-bot',
      role: 'assistant',
      text: '시험까지 2주가 남은 시점에서는 출제 비중이 높은 핵심 과목과 현재 이해도가 부족한 단원을 먼저 정리하는 것이 좋습니다. 현재 수강 중인 과목과 하루에 확보할 수 있는 학습 시간을 입력해 주시겠어요?',
      timestamp: '오후 4:21',
    },
  ];
}

export function ChatbotPage({ user }: ChatbotPageProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    let active = true;
    setErrorMessage(null);

    if (!user) {
      setMessages(getGuestDefaultMessages());
      setLoadingInitial(false);
      return;
    }

    setLoadingInitial(true);
    loadUserChatMessages(user.id, user.name)
      .then((list) => {
        if (active) setMessages(list);
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(
            err instanceof Error ? err.message : '대화 내역을 불러오는 중 오류가 발생했습니다.'
          );
        }
      })
      .finally(() => {
        if (active) setLoadingInitial(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id, user?.name]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const submitMessage = async () => {
    const trimmed = inputValue.trim().slice(0, CHAT_MESSAGE_MAX_LENGTH);
    if (!trimmed || sending) return;

    setErrorMessage(null);
    setSending(true);
    const optimisticId = `temp-${Date.now()}`;
    const tempTimestamp = formatKoreanTime();

    const optimisticUserMessage: ChatMessage = {
      id: optimisticId,
      role: 'user',
      text: trimmed,
      timestamp: tempTimestamp,
    };

    const priorHistory = messages;
    setMessages((prev) => [...prev, optimisticUserMessage]);
    setInputValue('');

    try {
      const replyText = await requestCounselorReply({
        message: trimmed,
        userName: user ? user.name : '학습자',
        history: priorHistory,
      });

      if (user) {
        const { userMessage, botMessage } = await appendUserChatTurn(
          user.id,
          trimmed,
          replyText
        );
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== optimisticId),
          userMessage,
          botMessage,
        ]);
      } else {
        const nowLabel = formatKoreanTime();
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== optimisticId),
          {
            id: `u-${Date.now()}`,
            role: 'user',
            text: trimmed,
            timestamp: nowLabel,
          },
          {
            id: `a-${Date.now() + 1}`,
            role: 'assistant',
            text: replyText,
            timestamp: nowLabel,
          },
        ]);
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      setInputValue(trimmed);
      setErrorMessage(
        err instanceof Error ? err.message : '메시지 전송 중 오류가 발생했습니다.'
      );
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitMessage();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submitMessage();
    }
  };

  const handleResetChat = async () => {
    if (sending) return;
    setErrorMessage(null);
    if (!user) {
      setMessages([
        {
          id: `guest-reset-${Date.now()}`,
          role: 'assistant',
          text: '안녕하세요, 학습자님. 길잡이 학습상담 챗봇입니다. 현재 고민 중인 학습 주제나 질문하고 싶은 내용을 입력해 주세요.',
          timestamp: formatKoreanTime(),
        },
      ]);
      return;
    }

    try {
      const freshMessages = await resetUserChatMessages(user.id, user.name);
      setMessages(freshMessages);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '대화 초기화에 실패했습니다.');
    }
  };

  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
      {/* Page Header */}
      <div className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
          학습 상담 챗봇
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          궁금한 학습 내용이나 상담 주제를 아래 메시지 입력창에 작성해 주세요.
        </p>
      </div>

      {/* Chatbot Conversation Container */}
      <section
        aria-label="챗봇 대화창"
        className="flex-1 flex flex-col rounded-none border border-light-outline-variant bg-light-surface-container-lowest shadow-[4px_4px_0px_0px_#000000] overflow-hidden min-h-[560px] max-h-[720px]"
      >
        {/* Chat Top Bar */}
        <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant bg-light-surface-container-low flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-8 h-8 rounded-full border border-light-outline-variant bg-light-secondary text-light-on-secondary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                smart_toy
              </span>
            </span>
            <div className="flex flex-col">
              <span className="font-label text-label-lg text-light-on-surface">
                길잡이 학습 상담 챗봇
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                학습 관련 질문을 입력하면 답변을 안내합니다
              </span>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <span className="font-mono text-mono-sm text-light-on-primary-container bg-light-primary-container px-2.5 py-1 rounded-full border border-light-outline-variant tabular-nums whitespace-nowrap">
              {sending ? '답변 작성 중...' : '상담 대기 중'}
            </span>
            <button
              type="button"
              onClick={handleResetChat}
              disabled={sending}
              title="대화 내역 초기화"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                refresh
              </span>
              <span>새 상담</span>
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div
          id="chat-messages"
          className="flex-1 p-gutter-lg flex flex-col gap-gutter-lg overflow-y-auto bg-light-surface-container-lowest"
        >
          {loadingInitial ? (
            <div className="py-8 text-center font-body text-body-md text-light-on-surface-variant">
              대화 내역을 불러오는 중입니다...
            </div>
          ) : (
            messages.map((msg) =>
              msg.role === 'assistant' ? (
                <div key={msg.id} className="flex items-start gap-gutter-sm max-w-2xl">
                  <span className="w-8 h-8 rounded-full border border-light-outline-variant bg-light-secondary text-light-on-secondary flex items-center justify-center shrink-0 mt-0.5">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      smart_toy
                    </span>
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="px-gutter-md py-3 rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface">
                      <p className="font-body text-body-md text-pretty whitespace-pre-wrap">
                        {msg.text}
                      </p>
                    </div>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {msg.timestamp}
                    </span>
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="flex items-start justify-end gap-gutter-sm">
                  <div className="flex flex-col items-end gap-gutter-xs max-w-2xl">
                    <div className="px-gutter-md py-3 rounded border border-light-outline-variant bg-light-primary text-light-on-primary">
                      <p className="font-body text-body-md text-pretty whitespace-pre-wrap">
                        {msg.text}
                      </p>
                    </div>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {msg.timestamp}
                    </span>
                  </div>
                </div>
              )
            )
          )}

          {sending && (
            <div className="flex items-start gap-gutter-sm max-w-2xl">
              <span className="w-8 h-8 rounded-full border border-light-outline-variant bg-light-secondary text-light-on-secondary flex items-center justify-center shrink-0 mt-0.5">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  smart_toy
                </span>
              </span>
              <div className="px-gutter-md py-3 rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant">
                <p className="font-body text-body-md">학습 상담 답변을 정리하고 있습니다...</p>
              </div>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="px-gutter-md py-3 rounded border border-light-outline-variant bg-light-error-container text-light-on-error-container flex items-center justify-between gap-gutter-sm"
            >
              <span className="font-body text-body-sm">{errorMessage}</span>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="px-2 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm shrink-0 cursor-pointer"
              >
                닫기
              </button>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Message Input Area */}
        <form
          id="chat-form"
          onSubmit={handleFormSubmit}
          className="p-gutter-md border-t border-light-outline-variant bg-light-surface-container-low flex flex-col gap-gutter-sm"
        >
          <label htmlFor="chat-message-input" className="sr-only">
            학습 상담 메시지 입력
          </label>
          <div className="flex items-end gap-gutter-sm">
            <textarea
              ref={textareaRef}
              id="chat-message-input"
              rows={2}
              maxLength={CHAT_MESSAGE_MAX_LENGTH}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={sending}
              placeholder="학습 상담 메시지를 입력하세요..."
              className="flex-1 resize-none px-3 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-tertiary focus:ring-1 focus:ring-light-tertiary focus:outline-none transition-colors duration-state-change"
            />
            <button
              type="submit"
              disabled={sending || !inputValue.trim()}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded border border-light-outline-variant bg-light-primary text-light-on-primary hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-opacity duration-state-change shrink-0 whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                send
              </span>
              <span className="font-label text-label-lg">메시지 전송</span>
            </button>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Enter 키 또는 메시지 전송 버튼을 눌러 대화를 이어갈 수 있습니다.
            </span>
          </div>
        </form>
      </section>
    </main>
  );
}
