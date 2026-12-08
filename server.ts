import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

async function generateCounselorReply(
  userName: string,
  history: ChatHistoryItem[],
  latestMessage: string
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY가 설정되지 않았습니다. Settings > Secrets 패널에서 API 키를 확인해 주세요.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const conversationContents = history.slice(-16).map((msg) => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.text }],
  }));

  conversationContents.push({
    role: 'user',
    parts: [{ text: latestMessage }],
  });

  const systemInstruction = [
    `당신은 '길잡이 학습상담' 웹서비스의 다정하고 체계적인 한국어 학습 상담 챗봇입니다.`,
    `현재 상담 중인 학습자의 이름은 '${userName}'입니다.`,
    `학습자가 시험 준비, 과목별 공부 계획, 시간 관리, 슬럼프 극복, 학습 방법 등에 대해 질문하면 구체적이고 실천 가능한 단계별 조언을 한국어로 제공하세요.`,
    `답변은 너무 길지 않게 핵심을 정리해 3~6문장 또는 깔끔한 항목으로 안내하고, 필요하면 학습자의 현재 상황(과목, 가용 시간, 목표 등)을 한 가지 부드럽게 되물어 대화를 이어가세요.`,
    `마크다운 기호(#, **, \`\`\`)를 과도하게 사용하지 말고 자연스러운 한국어 문장으로 작성하세요.`,
  ].join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: conversationContents,
    config: {
      systemInstruction,
    },
  });

  const replyText = response.text?.trim();
  if (!replyText) {
    throw new Error('챗봇 응답을 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.');
  }
  return replyText;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/chat/reply', async (req: Request, res: Response) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const userName =
      typeof req.body?.userName === 'string' && req.body.userName.trim()
        ? req.body.userName.trim().slice(0, 40)
        : '학습자';
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const history: ChatHistoryItem[] = rawHistory
      .filter(
        (item: unknown): item is ChatHistoryItem =>
          typeof item === 'object' &&
          item !== null &&
          ('role' in item && (item.role === 'user' || item.role === 'assistant')) &&
          ('text' in item && typeof item.text === 'string')
      )
      .slice(-16);

    if (!message) {
      res.status(400).json({ error: '상담 메시지를 입력해 주세요.' });
      return;
    }
    if (message.length > 4000) {
      res.status(400).json({ error: '메시지는 4,000자 이내로 입력해 주세요.' });
      return;
    }

    try {
      const replyText = await generateCounselorReply(userName, history, message);
      res.json({ replyText });
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : '챗봇 응답 처리 중 오류가 발생했습니다.';
      res.status(502).json({ error: errMsg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
