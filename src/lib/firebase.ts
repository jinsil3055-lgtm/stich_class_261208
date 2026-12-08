import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  GoogleAuthProvider,
  reauthenticateWithPopup,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateEmail,
  updatePassword,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { AuthProviderType, ChatMessage, UserProfile } from '../types';

export const USER_NAME_MAX_LENGTH = 40;
export const USER_EMAIL_MAX_LENGTH = 120;
export const CHAT_MESSAGE_MAX_LENGTH = 4000;
export const CHAT_TIMESTAMP_MAX_LENGTH = 30;
export const ALLOWED_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function translateFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return '이미 등록된 이메일 주소입니다. 로그인을 진행해 주세요.';
    case 'auth/invalid-email':
      return '올바른 이메일 주소를 입력해 주세요.';
    case 'auth/weak-password':
      return '비밀번호는 영문과 숫자를 조합해 8자 이상 입력해 주세요.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return '이메일 주소 또는 비밀번호가 올바르지 않습니다.';
    case 'auth/too-many-requests':
      return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    case 'auth/popup-closed-by-user':
      return 'Google 로그인 창이 닫혔습니다. 다시 시도해 주세요.';
    case 'auth/cancelled-popup-request':
      return '이전 Google 로그인 요청이 취소되었습니다. 다시 시도해 주세요.';
    case 'auth/popup-blocked':
      return '브라우저에서 팝업이 차단되었습니다. 팝업 허용 후 다시 시도해 주세요.';
    case 'auth/operation-not-allowed':
      return 'Firebase Console(Authentication > Sign-in method)에서 이메일/비밀번호 로그인을 활성화해 주세요.';
    case 'auth/requires-recent-login':
      return '보안을 위해 다시 로그인한 후 변경 또는 탈퇴를 진행해 주세요.';
    case 'auth/unauthorized-domain':
      return '현재 도메인이 Firebase Authentication 승인된 도메인에 등록되어 있지 않습니다.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return '인증 처리 중 오류가 발생했습니다.';
  }
}

function formatKoreanTime(date = new Date()): string {
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const period = hours < 12 ? '오전' : '오후';
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  return `${period} ${displayHour}:${minutes}`;
}

function resolveProvider(firebaseUser: FirebaseUser): AuthProviderType {
  const hasGoogle = firebaseUser.providerData.some((p) => p.providerId === 'google.com');
  return hasGoogle ? 'google.com' : 'password';
}

function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

function toUserProfile(
  uid: string,
  data: Record<string, unknown>,
  firebaseUser: FirebaseUser
): UserProfile {
  const createdTs = data.createdAt as Timestamp | undefined;
  return {
    id: uid,
    name: typeof data.name === 'string' ? data.name : firebaseUser.displayName || '학습자',
    email: typeof data.email === 'string' ? data.email : firebaseUser.email || '',
    statusLabel: typeof data.statusLabel === 'string' ? data.statusLabel : '정상 이용 중',
    provider: data.provider === 'google.com' ? 'google.com' : resolveProvider(firebaseUser),
    emailVerified: firebaseUser.emailVerified,
    createdAt: createdTs?.toDate ? createdTs.toDate().toISOString() : new Date().toISOString(),
  };
}

let pendingSignUpName: string | null = null;
const inFlightProfileLoads = new Map<string, Promise<UserProfile>>();

export async function ensureUserProfile(
  firebaseUser: FirebaseUser,
  overrideName?: string
): Promise<UserProfile> {
  const existingInFlight = inFlightProfileLoads.get(firebaseUser.uid);
  if (existingInFlight) {
    return existingInFlight;
  }

  const task = (async (): Promise<UserProfile> => {
    const userPath = `users/${firebaseUser.uid}`;
    const userRef = doc(db, 'users', firebaseUser.uid);

    let snap;
    try {
      snap = await getDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }

    if (snap.exists()) {
      return toUserProfile(firebaseUser.uid, snap.data(), firebaseUser);
    }

    const resolvedName = overrideName || pendingSignUpName || firebaseUser.displayName;
    const safeName = clampString(
      resolvedName || firebaseUser.email?.split('@')[0] || '학습자',
      USER_NAME_MAX_LENGTH
    );
    const safeEmail = clampString(firebaseUser.email || 'user@study.kr', USER_EMAIL_MAX_LENGTH);
    const provider = resolveProvider(firebaseUser);

    const profilePayload = {
      uid: firebaseUser.uid,
      name: safeName,
      email: safeEmail,
      statusLabel: '정상 이용 중',
      provider,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(userRef, profilePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }

    // Seed initial welcome message after parent user document exists (Master Gate requirement)
    await seedWelcomeMessage(firebaseUser.uid, safeName);

    return {
      id: firebaseUser.uid,
      name: safeName,
      email: safeEmail,
      statusLabel: '정상 이용 중',
      provider,
      emailVerified: firebaseUser.emailVerified,
      createdAt: new Date().toISOString(),
    };
  })();

  inFlightProfileLoads.set(firebaseUser.uid, task);
  try {
    return await task;
  } finally {
    inFlightProfileLoads.delete(firebaseUser.uid);
  }
}

export async function seedWelcomeMessage(uid: string, userName: string): Promise<ChatMessage> {
  const msgId = `welcome-${Date.now()}`;
  const msgPath = `users/${uid}/messages/${msgId}`;
  const timestamp = formatKoreanTime();
  const text = clampString(
    `안녕하세요, ${userName}님. 길잡이 학습상담 챗봇입니다. 현재 고민 중인 학습 주제나 질문하고 싶은 내용을 입력해 주세요.`,
    CHAT_MESSAGE_MAX_LENGTH
  );

  try {
    await setDoc(doc(db, 'users', uid, 'messages', msgId), {
      uid,
      role: 'assistant',
      text,
      timestamp: clampString(timestamp, CHAT_TIMESTAMP_MAX_LENGTH),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, msgPath);
  }

  return {
    id: msgId,
    role: 'assistant',
    text,
    timestamp,
  };
}

export async function signUpWithEmailPassword(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<UserProfile> {
  const safeName = clampString(payload.name, USER_NAME_MAX_LENGTH);
  const safeEmail = clampString(payload.email.toLowerCase(), USER_EMAIL_MAX_LENGTH);
  pendingSignUpName = safeName;
  try {
    const credential = await createUserWithEmailAndPassword(auth, safeEmail, payload.password);
    await updateProfile(credential.user, { displayName: safeName });
    return await ensureUserProfile(credential.user, safeName);
  } finally {
    pendingSignUpName = null;
  }
}

export async function loginWithEmailPassword(payload: {
  email: string;
  password: string;
}): Promise<UserProfile> {
  const safeEmail = clampString(payload.email.toLowerCase(), USER_EMAIL_MAX_LENGTH);
  const credential = await signInWithEmailAndPassword(auth, safeEmail, payload.password);
  return ensureUserProfile(credential.user);
}

export async function signInWithGoogleAccount(): Promise<UserProfile> {
  const credential = await signInWithPopup(auth, googleProvider);
  return ensureUserProfile(credential.user);
}

export async function logoutFirebaseUser(): Promise<void> {
  await signOut(auth);
}

export async function updateFirebaseProfile(payload: {
  name: string;
  email: string;
  newPassword?: string;
}): Promise<UserProfile> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('로그인이 필요합니다.');
  }

  const safeName = clampString(payload.name, USER_NAME_MAX_LENGTH);
  const safeEmail = clampString(payload.email.toLowerCase(), USER_EMAIL_MAX_LENGTH);

  if (!safeName) {
    throw new Error('이름을 입력해 주세요.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(safeEmail)) {
    throw new Error('올바른 이메일 주소를 입력해 주세요.');
  }

  if (safeName !== currentUser.displayName) {
    await updateProfile(currentUser, { displayName: safeName });
  }

  if (safeEmail !== (currentUser.email || '').toLowerCase()) {
    await updateEmail(currentUser, safeEmail);
  }

  if (payload.newPassword) {
    await updatePassword(currentUser, payload.newPassword);
  }

  const userPath = `users/${currentUser.uid}`;
  try {
    await updateDoc(doc(db, 'users', currentUser.uid), {
      name: safeName,
      email: safeEmail,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }

  return ensureUserProfile(currentUser, safeName);
}

export async function deleteFirebaseUserAccount(): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('로그인이 필요합니다.');
  }

  const uid = currentUser.uid;
  const messagesColPath = `users/${uid}/messages`;
  try {
    const q = query(collection(db, 'users', uid, 'messages'), limit(200));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const batch = writeBatch(db);
      snapshot.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, messagesColPath);
  }

  const userPath = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }

  try {
    await deleteUser(currentUser);
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'auth/requires-recent-login' && resolveProvider(currentUser) === 'google.com') {
      await reauthenticateWithPopup(currentUser, googleProvider);
      await deleteUser(currentUser);
      return;
    }
    throw error;
  }
}

export async function loadUserChatMessages(uid: string, userName: string): Promise<ChatMessage[]> {
  const colPath = `users/${uid}/messages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(100)
    );
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      const welcome = await seedWelcomeMessage(uid, userName);
      return [welcome];
    }
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        role: data.role === 'user' ? 'user' : 'assistant',
        text: typeof data.text === 'string' ? data.text : '',
        timestamp: typeof data.timestamp === 'string' ? data.timestamp : '',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function resetUserChatMessages(uid: string, userName: string): Promise<ChatMessage[]> {
  const colPath = `users/${uid}/messages`;
  try {
    const q = query(collection(db, 'users', uid, 'messages'), limit(200));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const batch = writeBatch(db);
      snapshot.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, colPath);
  }
  const welcome = await seedWelcomeMessage(uid, userName);
  return [welcome];
}

export async function appendUserChatTurn(
  uid: string,
  userText: string,
  assistantText: string
): Promise<{ userMessage: ChatMessage; botMessage: ChatMessage }> {
  const now = Date.now();
  const timestamp = clampString(formatKoreanTime(), CHAT_TIMESTAMP_MAX_LENGTH);
  const userMsgId = `u-${now}-${Math.random().toString(36).slice(2, 8)}`;
  const botMsgId = `a-${now + 1}-${Math.random().toString(36).slice(2, 8)}`;

  const safeUserText = clampString(userText, CHAT_MESSAGE_MAX_LENGTH);
  const safeBotText = clampString(assistantText, CHAT_MESSAGE_MAX_LENGTH);

  try {
    await setDoc(doc(db, 'users', uid, 'messages', userMsgId), {
      uid,
      role: 'user',
      text: safeUserText,
      timestamp,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/messages/${userMsgId}`);
  }

  try {
    await setDoc(doc(db, 'users', uid, 'messages', botMsgId), {
      uid,
      role: 'assistant',
      text: safeBotText,
      timestamp,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/messages/${botMsgId}`);
  }

  return {
    userMessage: { id: userMsgId, role: 'user', text: safeUserText, timestamp },
    botMessage: { id: botMsgId, role: 'assistant', text: safeBotText, timestamp },
  };
}
