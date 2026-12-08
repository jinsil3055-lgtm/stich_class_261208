import type { ChatMessage } from '../types';

export async function requestCounselorReply(payload: {
  message: string;
  userName: string;
  history: ChatMessage[];
}): Promise<string> {
  const response = await fetch('/api/chat/reply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: payload.message,
      userName: payload.userName,
      history: payload.history.map((m) => ({ role: m.role, text: m.text })),
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    replyText?: string;
    error?: string;
  };
  if (!response.ok || !data.replyText) {
    throw new Error(data.error || `챗봇 응답 요청에 실패했습니다. (${response.status})`);
  }
  return data.replyText;
}
