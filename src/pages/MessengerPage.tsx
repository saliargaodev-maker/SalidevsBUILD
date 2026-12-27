import { useEffect, useRef, useState, FormEvent } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  addDoc,
} from 'firebase/firestore';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Facebook,
  MessageCircle,
  RefreshCw,
  Send,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { auth, db, isAdminEmail } from '../lib/firebase';
import { OperationType } from '../lib/firestoreErrors';
import { usePageMeta } from '../lib/format';
import {
  AssessmentPriority,
  ChatMessage,
  Conversation,
  ConversationStatus,
} from '../types/domain';

interface AiAssessmentResult {
  assistantReply: string;
  category: string;
  priority: AssessmentPriority;
  sentiment: string;
  summary: string;
  suggestedAdminReply: string;
}

const PRIORITY_STYLES: Record<AssessmentPriority, string> = {
  High: 'bg-red-50 text-red-800 border-red-200',
  Normal: 'bg-[#EBF4F8] text-[#0E5A7A] border-[#B8D8E6]',
  Low: 'bg-[#F5F2EC] text-[#55616D] border-[#DDD5C7]',
};

function getFirestoreErrorCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    return String((err as { code?: unknown }).code || '');
  }
  return '';
}

function logFirestoreContext(error: unknown, operationType: OperationType, path: string): void {
  const errInfo = {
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
}

export function MessengerPage() {
  usePageMeta(
    'Messenger',
    'Chat directly with Sali Argao Boardriding and Adventures Inc. (SABAI) with instant AI assessment and official admin replies.'
  );

  const { user, profile, authReady, isAdmin, settings, signInGoogle, signingIn, showToast } =
    useApp();

  // Admin inbox state
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);

  // Active thread state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [assessing, setAssessing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const scrollEndRef = useRef<HTMLDivElement>(null);

  const currentUid = user?.emailVerified ? user.uid : null;
  const authMatchesUser = Boolean(currentUid && auth.currentUser?.uid === currentUid);
  const targetConversationId = isAdmin ? selectedConvId : authMatchesUser ? currentUid : null;

  // Reset thread state whenever the signed-in account changes
  useEffect(() => {
    setConversations([]);
    setSelectedConvId(null);
    setActiveConv(null);
    setMessages([]);
    setChatError(null);
    setAiError(null);
  }, [currentUid, isAdmin]);

  // Admin: listen to all conversations
  useEffect(() => {
    if (
      !authReady ||
      !isAdmin ||
      !currentUid ||
      auth.currentUser?.uid !== currentUid ||
      !auth.currentUser?.emailVerified ||
      !isAdminEmail(auth.currentUser?.email)
    ) {
      setConversations([]);
      return;
    }
    const expectedUid = currentUid;
    const q = query(
      collection(db, 'conversations'),
      orderBy('updatedAt', 'desc'),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (auth.currentUser?.uid !== expectedUid) return;
        setChatError(null);
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Conversation, 'id'>),
        }));
        setConversations(rows);
        setSelectedConvId((prev) => {
          if (prev && rows.some((r) => r.id === prev)) return prev;
          return rows[0]?.id || null;
        });
      },
      (err) => {
        const code = getFirestoreErrorCode(err);
        if (
          code === 'permission-denied' &&
          (!auth.currentUser ||
            auth.currentUser.uid !== expectedUid ||
            !isAdminEmail(auth.currentUser.email))
        ) {
          return;
        }
        logFirestoreContext(err, OperationType.LIST, 'conversations');
        setChatError('Unable to load customer conversations right now. Please refresh or retry.');
      }
    );
    return unsub;
  }, [authReady, isAdmin, currentUid, retryKey]);

  // Listen to active conversation metadata
  useEffect(() => {
    if (
      !authReady ||
      !currentUid ||
      !targetConversationId ||
      auth.currentUser?.uid !== currentUid
    ) {
      setActiveConv(null);
      return;
    }
    const expectedUid = currentUid;
    const convId = targetConversationId;
    const ref = doc(db, 'conversations', convId);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (auth.currentUser?.uid !== expectedUid) return;
        setChatError(null);
        if (snap.exists()) {
          setActiveConv({
            id: snap.id,
            ...(snap.data() as Omit<Conversation, 'id'>),
          });
        } else {
          setActiveConv(null);
        }
      },
      (err) => {
        const code = getFirestoreErrorCode(err);
        if (
          code === 'permission-denied' &&
          (!auth.currentUser ||
            !auth.currentUser.emailVerified ||
            auth.currentUser.uid !== expectedUid)
        ) {
          return;
        }
        logFirestoreContext(err, OperationType.GET, `conversations/${convId}`);
        setChatError(
          'Unable to access this conversation right now. If you switched accounts in another tab, please refresh the page.'
        );
      }
    );
    return unsub;
  }, [authReady, currentUid, targetConversationId, retryKey]);

  // Listen to messages in active conversation
  useEffect(() => {
    if (
      !authReady ||
      !currentUid ||
      !targetConversationId ||
      auth.currentUser?.uid !== currentUid
    ) {
      setMessages([]);
      return;
    }
    const expectedUid = currentUid;
    const convId = targetConversationId;
    const q = query(
      collection(db, 'conversations', convId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (auth.currentUser?.uid !== expectedUid) return;
        setChatError(null);
        setMessages(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ChatMessage, 'id'>),
          }))
        );
      },
      (err) => {
        const code = getFirestoreErrorCode(err);
        if (
          code === 'permission-denied' &&
          (!auth.currentUser ||
            !auth.currentUser.emailVerified ||
            auth.currentUser.uid !== expectedUid)
        ) {
          return;
        }
        logFirestoreContext(err, OperationType.LIST, `conversations/${convId}/messages`);
        setChatError(
          'Unable to load messages right now. If you switched accounts in another tab, please refresh the page.'
        );
      }
    );
    return unsub;
  }, [authReady, currentUid, targetConversationId, retryKey]);

  // Auto-scroll chat to latest message
  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, assessing]);

  async function handleCustomerSend(e: FormEvent) {
    e.preventDefault();
    const activeUser = auth.currentUser;
    if (!user || !activeUser || !user.emailVerified || !activeUser.emailVerified || isAdmin) {
      return;
    }
    if (activeUser.uid !== user.uid || isAdminEmail(activeUser.email)) {
      setChatError('Your signed-in account changed. Please refresh the page before sending.');
      return;
    }
    const text = draft.trim();
    if (!text) return;

    const expectedUid = activeUser.uid;
    const displayName =
      (profile?.uid === expectedUid ? profile.displayName : '') ||
      activeUser.displayName ||
      'Customer';
    const safeDisplayName = displayName.trim().slice(0, 120) || 'Customer';
    const email = (activeUser.email || '').trim().slice(0, 160);
    if (email.length < 3) {
      setChatError('A verified email address is required to send messages.');
      return;
    }

    setSending(true);
    setAiError(null);
    setChatError(null);
    const convRef = doc(db, 'conversations', expectedUid);
    const msgsCol = collection(db, 'conversations', expectedUid, 'messages');

    try {
      const existingSnap = await getDoc(convRef);
      if (auth.currentUser?.uid !== expectedUid) {
        showToast('Your Google account changed. Message was cancelled.');
        return;
      }

      if (existingSnap.exists()) {
        await updateDoc(convRef, {
          customerName: safeDisplayName,
          customerEmail: email,
          lastMessage: text.slice(0, 1000),
          lastSenderRole: 'customer',
          status: 'Open',
          unreadByAdmin: true,
          unreadByCustomer: false,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(convRef, {
          userId: expectedUid,
          customerName: safeDisplayName,
          customerEmail: email,
          lastMessage: text.slice(0, 1000),
          lastSenderRole: 'customer',
          status: 'Open',
          unreadByAdmin: true,
          unreadByCustomer: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      if (auth.currentUser?.uid !== expectedUid) {
        showToast('Your Google account changed. Please refresh the page.');
        return;
      }

      await addDoc(msgsCol, {
        conversationId: expectedUid,
        senderId: expectedUid,
        senderName: safeDisplayName,
        senderRole: 'customer',
        text: text.slice(0, 2000),
        createdAt: serverTimestamp(),
      });

      setDraft('');
      setSending(false);

      // Run real server-side Gemini AI assessment
      setAssessing(true);
      const historyPayload = messages.slice(-8).map((m) => ({
        senderRole: m.senderRole,
        senderName: m.senderName,
        text: m.text,
      }));

      const resp = await fetch('/api/chat/assess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          customerName: safeDisplayName,
          history: historyPayload,
        }),
      });

      const payload = (await resp.json()) as Partial<AiAssessmentResult> & { error?: string };
      if (!resp.ok || !payload.assistantReply) {
        setAiError(payload.error || 'AI assessment could not respond right now.');
        return;
      }

      if (auth.currentUser?.uid !== expectedUid) {
        return;
      }

      const aiReply = payload.assistantReply.slice(0, 2000);
      await addDoc(msgsCol, {
        conversationId: expectedUid,
        senderId: expectedUid,
        senderName: 'SABAI AI Assistant',
        senderRole: 'ai',
        text: aiReply,
        createdAt: serverTimestamp(),
      });

      if (auth.currentUser?.uid !== expectedUid) {
        return;
      }

      await updateDoc(convRef, {
        lastMessage: aiReply.slice(0, 1000),
        lastSenderRole: 'ai',
        status: 'Open',
        unreadByAdmin: true,
        unreadByCustomer: false,
        aiCategory: (payload.category || 'General').slice(0, 60),
        aiPriority:
          payload.priority === 'High' || payload.priority === 'Low'
            ? payload.priority
            : 'Normal',
        aiSentiment: (payload.sentiment || 'Neutral').slice(0, 40),
        aiSummary: (payload.summary || '').slice(0, 400),
        aiSuggestedReply: (payload.suggestedAdminReply || '').slice(0, 800),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      if (auth.currentUser?.uid !== expectedUid) {
        showToast('Your Google account changed in another tab. Please refresh the page.');
        setChatError('Your Google account changed in another tab. Please refresh to continue.');
        return;
      }
      logFirestoreContext(error, OperationType.WRITE, `conversations/${expectedUid}`);
      setChatError('Could not send message right now. Please try again.');
      showToast('Could not send message. Please try again.');
    } finally {
      setSending(false);
      setAssessing(false);
    }
  }

  async function handleAdminReply(e: FormEvent) {
    e.preventDefault();
    const activeUser = auth.currentUser;
    if (
      !user ||
      !activeUser ||
      !isAdmin ||
      !selectedConvId ||
      activeUser.uid !== user.uid ||
      !activeUser.emailVerified ||
      !isAdminEmail(activeUser.email)
    ) {
      setChatError('Admin session changed. Please refresh the page before replying.');
      return;
    }
    const text = draft.trim();
    if (!text) return;

    const expectedAdminUid = activeUser.uid;
    const convId = selectedConvId;
    setSending(true);
    setChatError(null);
    try {
      const convRef = doc(db, 'conversations', convId);
      const msgsCol = collection(db, 'conversations', convId, 'messages');
      const adminName = (activeUser.displayName || 'SABAI Admin').trim().slice(0, 120) || 'SABAI Admin';

      await addDoc(msgsCol, {
        conversationId: convId,
        senderId: expectedAdminUid,
        senderName: adminName,
        senderRole: 'admin',
        text: text.slice(0, 2000),
        createdAt: serverTimestamp(),
      });

      if (auth.currentUser?.uid !== expectedAdminUid) return;

      await updateDoc(convRef, {
        lastMessage: text.slice(0, 1000),
        lastSenderRole: 'admin',
        status: 'Replied',
        unreadByAdmin: false,
        unreadByCustomer: true,
        updatedAt: serverTimestamp(),
      });

      setDraft('');
      showToast('Official admin reply sent.');
    } catch (error) {
      if (auth.currentUser?.uid !== expectedAdminUid) {
        setChatError('Your Google account changed in another tab. Please refresh to continue.');
        return;
      }
      logFirestoreContext(error, OperationType.WRITE, `conversations/${convId}`);
      setChatError('Could not send official admin reply. Please try again.');
      showToast('Could not send reply. Please try again.');
    } finally {
      setSending(false);
    }
  }

  async function updateConvStatus(convId: string, status: ConversationStatus) {
    if (!isAdmin || !auth.currentUser?.emailVerified || !isAdminEmail(auth.currentUser.email)) {
      return;
    }
    try {
      await updateDoc(doc(db, 'conversations', convId), {
        status,
        unreadByAdmin: false,
        updatedAt: serverTimestamp(),
      });
      showToast(`Conversation marked ${status}.`);
    } catch (error) {
      logFirestoreContext(error, OperationType.UPDATE, `conversations/${convId}`);
      setChatError('Could not update conversation status.');
      showToast('Could not update status. Please try again.');
    }
  }

  async function removeConversation(convId: string) {
    if (!isAdmin || !auth.currentUser?.emailVerified || !isAdminEmail(auth.currentUser.email)) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'conversations', convId));
      if (selectedConvId === convId) setSelectedConvId(null);
      showToast('Conversation removed.');
    } catch (error) {
      logFirestoreContext(error, OperationType.DELETE, `conversations/${convId}`);
      setChatError('Could not delete conversation.');
      showToast('Could not delete conversation.');
    }
  }

  async function markReadByAdmin(conv: Conversation) {
    setSelectedConvId(conv.id);
    if (conv.unreadByAdmin && auth.currentUser?.emailVerified && isAdminEmail(auth.currentUser.email)) {
      try {
        await updateDoc(doc(db, 'conversations', conv.id), {
          unreadByAdmin: false,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking
      }
    }
  }

  return (
    <div className="pt-16 min-h-screen bg-[#F5F2EC]">
      <section className="bg-[#0A0D10] text-white py-12">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#8ECAE0] mb-2">
              {isAdmin ? 'Admin Support Inbox' : 'Direct Support Chat'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
              SABAI Messenger
            </h1>
            <p className="mt-2 text-sm text-[#CBD2D9] max-w-2xl">
              {isAdmin
                ? 'Review AI assessments and send official admin replies. Only authorized SABAI admins can reply as admin.'
                : 'Send a message anytime. An AI assistant immediately assesses your inquiry and prepares helpful guidance while you wait for an official SABAI admin reply.'}
            </p>
          </div>
          <a
            href={settings.messengerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-white/25 hover:border-white text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <Facebook className="w-4 h-4" aria-hidden="true" />
            <span>Facebook Messenger</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </section>

      <section className="py-10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-5">
          {chatError && (
            <div className="bg-red-50 border border-red-200 text-red-900 px-4 py-3 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{chatError}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setChatError(null);
                  setRetryKey((k) => k + 1);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-red-300 hover:border-red-500 text-xs font-semibold text-red-900 shrink-0 self-start sm:self-auto"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          )}
          {!authReady ? (
            <div className="bg-white border border-[#DDD5C7] p-12 text-center text-sm text-[#55616D]">
              Loading Messenger...
            </div>
          ) : !user ? (
            <div className="max-w-xl mx-auto bg-white border border-[#DDD5C7] p-10 text-center">
              <MessageCircle className="w-10 h-10 text-[#0E5A7A] mx-auto mb-4" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold text-[#0A0D10]">
                Sign In to Start Chatting
              </h2>
              <p className="text-sm text-[#55616D] mt-2 mb-6 leading-relaxed">
                Sign in with Google to open your private SABAI Messenger thread. Our AI assistant
                assesses your message instantly, and only verified SABAI admins can send official
                replies.
              </p>
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signInGoogle()}
                className="w-full sm:w-auto px-8 py-3 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {signingIn ? 'Signing in...' : 'Sign in with Google'}
              </button>
            </div>
          ) : isAdmin ? (
            /* ADMIN MESSENGER INBOX */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-4 bg-white border border-[#DDD5C7] flex flex-col max-h-[680px]">
                <div className="px-5 py-4 border-b border-[#E9E3D7] flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#0A0D10]">
                    Conversations ({conversations.length})
                  </h2>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0E5A7A]">
                    <Shield className="w-3.5 h-3.5" aria-hidden="true" /> Admin
                  </span>
                </div>
                <div className="flex-1 overflow-y-auto divide-y divide-[#F0EBE1]">
                  {conversations.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[#55616D]">
                      No customer chats yet.
                    </div>
                  ) : (
                    conversations.map((conv) => {
                      const active = conv.id === selectedConvId;
                      return (
                        <button
                          key={conv.id}
                          type="button"
                          onClick={() => void markReadByAdmin(conv)}
                          className={`w-full text-left px-5 py-4 transition-colors ${
                            active ? 'bg-[#EBF4F8]' : 'hover:bg-[#F5F2EC]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-bold text-[#0A0D10] truncate flex items-center gap-2">
                              {conv.unreadByAdmin && (
                                <span
                                  aria-label="Unread"
                                  className="w-2 h-2 rounded-full bg-[#0E5A7A] shrink-0"
                                />
                              )}
                              <span className="truncate">{conv.customerName}</span>
                            </p>
                            {conv.aiPriority && (
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 border shrink-0 ${
                                  PRIORITY_STYLES[conv.aiPriority] || PRIORITY_STYLES.Normal
                                }`}
                              >
                                {conv.aiPriority}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#55616D] truncate mt-0.5">
                            {conv.customerEmail}
                          </p>
                          <p className="text-xs text-[#39424B] line-clamp-2 mt-1.5">
                            {conv.lastMessage}
                          </p>
                          <div className="mt-2 flex items-center justify-between text-[11px] text-[#7A848E]">
                            <span>{conv.aiCategory || 'General'}</span>
                            <span>{conv.status}</span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="lg:col-span-8 bg-white border border-[#DDD5C7] flex flex-col min-h-[600px] max-h-[680px]">
                {!activeConv ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-[#55616D]">
                    <MessageCircle className="w-9 h-9 text-[#0E5A7A] mb-3" aria-hidden="true" />
                    <p className="text-sm">Select a customer conversation to view AI assessment and reply.</p>
                  </div>
                ) : (
                  <>
                    <div className="px-6 py-4 border-b border-[#E9E3D7] flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-lg font-bold text-[#0A0D10]">
                          {activeConv.customerName}
                        </h2>
                        <p className="text-xs text-[#55616D]">
                          {activeConv.customerEmail} · Status: {activeConv.status}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {activeConv.status !== 'Resolved' && (
                          <button
                            type="button"
                            onClick={() => void updateConvStatus(activeConv.id, 'Resolved')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#DDD5C7] hover:border-[#0A0D10] text-xs font-semibold text-[#14191F]"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                            <span>Mark Resolved</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void removeConversation(activeConv.id)}
                          aria-label="Delete conversation"
                          className="p-2 text-[#7A848E] hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* AI Triage Assessment Banner */}
                    {activeConv.aiSummary && (
                      <div className="px-6 py-3.5 bg-[#F0F7FA] border-b border-[#B8D8E6] text-xs space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0E5A7A]">
                            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                            AI Assessment
                          </span>
                          {activeConv.aiCategory && (
                            <span className="px-2 py-0.5 bg-white border border-[#B8D8E6] text-[#14191F]">
                              {activeConv.aiCategory}
                            </span>
                          )}
                          {activeConv.aiPriority && (
                            <span
                              className={`px-2 py-0.5 border font-semibold ${
                                PRIORITY_STYLES[activeConv.aiPriority] || PRIORITY_STYLES.Normal
                              }`}
                            >
                              Priority: {activeConv.aiPriority}
                            </span>
                          )}
                          {activeConv.aiSentiment && (
                            <span className="px-2 py-0.5 bg-white border border-[#DDD5C7] text-[#39424B]">
                              Tone: {activeConv.aiSentiment}
                            </span>
                          )}
                        </div>
                        <p className="text-[#14191F] leading-relaxed">{activeConv.aiSummary}</p>
                        {activeConv.aiSuggestedReply && (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                            <p className="text-[#55616D] italic line-clamp-2">
                              Draft: “{activeConv.aiSuggestedReply}”
                            </p>
                            <button
                              type="button"
                              onClick={() => setDraft(activeConv.aiSuggestedReply || '')}
                              className="px-3 py-1 bg-[#0E5A7A] hover:bg-[#09435C] text-white font-semibold shrink-0"
                            >
                              Use Draft
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Message Thread */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#FAF9F6]">
                      {messages.map((m) => (
                        <MessageBubble key={m.id} message={m} viewerIsAdmin />
                      ))}
                      <div ref={scrollEndRef} />
                    </div>

                    {/* Admin Reply Composer */}
                    <form
                      onSubmit={handleAdminReply}
                      className="p-4 border-t border-[#E9E3D7] bg-white flex gap-3"
                    >
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder={`Reply as SABAI Admin to ${activeConv.customerName}...`}
                        className="flex-1 px-4 py-2.5 border border-[#DDD5C7] text-sm focus:outline-none focus:border-[#0E5A7A]"
                        maxLength={2000}
                      />
                      <button
                        type="submit"
                        disabled={sending || !draft.trim()}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0E5A7A] hover:bg-[#09435C] text-white text-sm font-semibold disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" aria-hidden="true" />
                        <span>Reply</span>
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
          ) : (
            /* CUSTOMER MESSENGER VIEW */
            <div className="max-w-3xl mx-auto bg-white border border-[#DDD5C7] flex flex-col min-h-[560px] max-h-[680px]">
              <div className="px-6 py-4 border-b border-[#E9E3D7] flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0A0D10]">
                    Your Chat with SABAI
                  </h2>
                  <p className="text-xs text-[#55616D]">
                    Only verified SABAI admins can send official admin replies.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0E5A7A]">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>AI Assisted</span>
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#FAF9F6]">
                {messages.length === 0 ? (
                  <div className="py-12 text-center">
                    <MessageCircle
                      className="w-9 h-9 text-[#0E5A7A] mx-auto mb-3"
                      aria-hidden="true"
                    />
                    <p className="text-sm font-semibold text-[#0A0D10]">Start a conversation</p>
                    <p className="text-xs text-[#55616D] mt-1 max-w-sm mx-auto">
                      Ask about SABAI sports, Lawis Point basecamp, safety requirements, or anything
                      else. Our AI assistant will assess your message immediately for our admins.
                    </p>
                  </div>
                ) : (
                  messages.map((m) => (
                    <MessageBubble key={m.id} message={m} viewerIsAdmin={false} />
                  ))
                )}
                {assessing && (
                  <div className="flex justify-start">
                    <div className="px-4 py-2.5 bg-[#F0F7FA] border border-[#B8D8E6] text-xs text-[#0E5A7A] inline-flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 animate-pulse" aria-hidden="true" />
                      <span>AI assistant is assessing your message...</span>
                    </div>
                  </div>
                )}
                {aiError && (
                  <div className="p-3 bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    {aiError}
                  </div>
                )}
                <div ref={scrollEndRef} />
              </div>

              <form
                onSubmit={handleCustomerSend}
                className="p-4 border-t border-[#E9E3D7] bg-white flex gap-3"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type your message to SABAI..."
                  className="flex-1 px-4 py-2.5 border border-[#DDD5C7] text-sm focus:outline-none focus:border-[#0E5A7A]"
                  maxLength={1800}
                />
                <button
                  type="submit"
                  disabled={sending || assessing || !draft.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-sm font-semibold disabled:opacity-50"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{sending ? 'Sending...' : 'Send'}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function MessageBubble({
  message,
  viewerIsAdmin,
}: {
  message: ChatMessage;
  viewerIsAdmin: boolean;
}) {
  const isMine = viewerIsAdmin
    ? message.senderRole === 'admin'
    : message.senderRole === 'customer';

  if (message.senderRole === 'ai') {
    return (
      <div className="flex justify-start">
        <div className="max-w-[82%] bg-[#F0F7FA] border border-[#B8D8E6] px-4 py-3 text-sm text-[#14191F]">
          <p className="text-[11px] font-semibold text-[#0E5A7A] inline-flex items-center gap-1 mb-1">
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            <span>AI Assessment Assistant</span>
          </p>
          <p className="leading-relaxed whitespace-pre-wrap">{message.text}</p>
        </div>
      </div>
    );
  }

  if (message.senderRole === 'admin') {
    return (
      <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
        <div className="max-w-[82%] bg-[#0E5A7A] text-white px-4 py-3 text-sm">
          <p className="text-[11px] font-semibold text-[#C9E7F2] inline-flex items-center gap-1 mb-1">
            <Shield className="w-3 h-3" aria-hidden="true" />
            <span>SABAI Admin · {message.senderName}</span>
          </p>
          <p className="leading-relaxed whitespace-pre-wrap">{message.text}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[82%] px-4 py-3 text-sm ${
          isMine
            ? 'bg-[#0A0D10] text-white'
            : 'bg-white border border-[#DDD5C7] text-[#14191F]'
        }`}
      >
        <p className={`text-[11px] font-semibold mb-1 ${isMine ? 'text-white/70' : 'text-[#55616D]'}`}>
          {isMine ? 'You' : message.senderName}
        </p>
        <p className="leading-relaxed whitespace-pre-wrap">{message.text}</p>
      </div>
    </div>
  );
}
