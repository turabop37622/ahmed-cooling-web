'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { adminApi } from '../adminApi';
import { useAdminLang } from '../AdminI18n';
import { useAdminToast } from '../components';
import TechnicianDetailsDrawer from './TechnicianDetailsDrawer';
import { MessageCircle, Send, RefreshCw, Bot, UserCheck, Clock, ArrowLeft, ChevronDown, User as UserIcon, ClipboardList } from 'lucide-react';

const POLL_MS = 10000;
const card = 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm';

const TABS = [
  { value: '', en: 'All', ar: 'الكل' },
  { value: 'needs_human', en: 'Needs you', ar: 'تحتاج ردك' },
  { value: 'human', en: 'You are replying', ar: 'أنت ترد' },
  { value: 'bot', en: 'Bot handling', ar: 'يرد البوت' },
];

const STATUS_BADGE = {
  bot: { en: 'Bot', ar: 'البوت', cls: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300', icon: Bot },
  needs_human: { en: 'Needs you', ar: 'تحتاج ردك', cls: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300', icon: Clock },
  human: { en: 'You', ar: 'أنت', cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300', icon: UserCheck },
};

function StatusBadge({ status, L }) {
  const info = STATUS_BADGE[status] || STATUS_BADGE.bot;
  const Icon = info.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold ${info.cls}`}>
      <Icon className="w-3 h-3" aria-hidden="true" />
      {L(info.en, info.ar)}
    </span>
  );
}

function timeAgo(date, L) {
  if (!date) return '';
  const diffMs = Date.now() - new Date(date).getTime();
  const m = Math.floor(diffMs / 60000);
  if (m < 1) return L('just now', 'الآن');
  if (m < 60) return L(`${m}m ago`, `قبل ${m} د`);
  const h = Math.floor(m / 60);
  if (h < 24) return L(`${h}h ago`, `قبل ${h} س`);
  const d = Math.floor(h / 24);
  return L(`${d}d ago`, `قبل ${d} يوم`);
}

function ConversationRow({ conv, active, onClick, L }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-start px-4 py-3 border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${active ? 'bg-blue-50 dark:bg-blue-500/10' : ''}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate" dir="ltr">
          {conv.customerName || conv.phone}
        </p>
        <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">{timeAgo(conv.lastMessageAt, L)}</span>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5" dir="auto">{conv.lastMessagePreview || '—'}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        <StatusBadge status={conv.status} L={L} />
        {conv.botOff && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
            <Bot className="w-3 h-3" aria-hidden="true" />{L('Bot off', 'البوت متوقف')}
          </span>
        )}
      </div>
    </button>
  );
}

const BOOKING_STATUS_CLS = {
  pending: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  confirmed: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300',
  assigned: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300',
  on_the_way: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300',
  in_progress: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300',
  completed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  cancelled: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300',
};

function CustomerPanel({ customer, loading, open, onToggle, L }) {
  const bookings = customer?.bookings || [];
  return (
    <div className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-2 px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
      >
        <span className="flex items-center gap-1.5">
          <UserIcon className="w-3.5 h-3.5" aria-hidden="true" />
          {L('Customer details', 'بيانات العميل')}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="px-4 pb-3 space-y-3">
          {loading ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">{L('Loading…', 'جارٍ التحميل…')}</p>
          ) : (
            <>
              <div className="text-xs text-slate-700 dark:text-slate-300">
                {customer?.user ? (
                  <div className="space-y-0.5">
                    <p className="font-semibold text-slate-900 dark:text-white">{customer.user.fullName}</p>
                    {customer.user.email && <p dir="ltr">{customer.user.email}</p>}
                    <p className="text-slate-500 dark:text-slate-400">
                      {L('App account since', 'حساب التطبيق منذ')} {new Date(customer.user.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ) : (
                  <p className="text-slate-500 dark:text-slate-400">{L('No app account for this number yet.', 'لا يوجد حساب تطبيق لهذا الرقم بعد.')}</p>
                )}
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                  <ClipboardList className="w-3 h-3" aria-hidden="true" />
                  {L('Recent bookings', 'الحجوزات الأخيرة')}
                </p>
                {bookings.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">{L('No bookings yet.', 'لا توجد حجوزات بعد.')}</p>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {bookings.map((b) => (
                      <div key={b._id} className="flex items-center justify-between gap-2 text-xs bg-white dark:bg-slate-900 rounded-lg px-2.5 py-1.5 border border-slate-100 dark:border-slate-800">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 dark:text-slate-100 truncate">
                            {b.service?.name || b.serviceDetails?.name || L('Service', 'خدمة')} · {b.orderNumber}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400 truncate">{b.date} {b.time}</p>
                        </div>
                        <span className={`shrink-0 px-2 py-0.5 rounded-md font-semibold ${BOOKING_STATUS_CLS[b.status] || 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>
                          {b.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function MessageBubble({ msg, L }) {
  const mine = msg.direction === 'out';
  const byAdmin = msg.sentBy === 'admin';
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm whitespace-pre-wrap break-words ${
        mine
          ? byAdmin
            ? 'bg-emerald-600 text-white rounded-br-sm'
            : 'bg-blue-600 text-white rounded-br-sm'
          : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm'
      }`} dir="auto">
        {msg.messageType === 'template' && (
          <p className="text-[11px] opacity-75 mb-0.5">{L('Automated template message', 'رسالة قالب تلقائية')}</p>
        )}
        <p>{msg.body}</p>
        {/* Arabic customer message: its Roman Urdu translation (made on the server) */}
        {!mine && msg.translationUr ? (
          <p className="mt-1.5 border-t border-slate-300/70 pt-1.5 text-[13px] text-slate-700 dark:border-slate-600 dark:text-slate-300" dir="ltr">
            <span className="me-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{L('Roman Urdu', 'أردو')}</span>
            {msg.translationUr}
          </p>
        ) : null}
        {/* Admin reply sent in Arabic: what the admin actually typed */}
        {mine && msg.originalText ? (
          <p className="mt-1.5 border-t border-white/30 pt-1.5 text-[12px] text-white/85" dir="auto">
            <span className="me-1 text-[10px] font-semibold uppercase tracking-wide text-white/70">{L('You wrote', 'كتبت')}</span>
            {msg.originalText}
          </p>
        ) : null}
        <p className={`text-[10px] mt-1 ${mine ? 'text-white/70' : 'text-slate-500 dark:text-slate-400'}`} dir="ltr">
          {new Date(msg.createdAt).toLocaleString()}
        </p>
        {mine && <DeliveryLine msg={msg} L={L} />}
      </div>
    </div>
  );
}

// What Meta reported for a message we sent. Older messages (before this was recorded) have no status and show nothing.
function DeliveryLine({ msg, L }) {
  const d = msg.delivery;
  if (!d) return null;
  if (d === 'failed') {
    const e = msg.deliveryError || {};
    return (
      <p className="mt-1.5 rounded-lg bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700" dir="auto">
        ✕ {L('Not delivered', 'لم تصل')}{e.code ? ` (${e.code})` : ''}: {e.message || L('Meta gave no reason', 'لم يذكر Meta السبب')}
      </p>
    );
  }
  const label = {
    accepted: L('Sent to Meta, no delivery report yet', 'أُرسلت إلى Meta، بانتظار تقرير التسليم'),
    sent: L('✓ Sent', '✓ أُرسلت'),
    delivered: L('✓✓ Delivered to the phone', '✓✓ وصلت إلى الجوال'),
    read: L('✓✓ Read', '✓✓ قُرئت'),
  }[d];
  return <p className={`text-[11px] mt-0.5 font-semibold ${d === 'read' ? 'text-cyan-200' : 'text-white/80'}`}>{label}</p>;
}

export default function AdminWhatsAppPage() {
  const { L, isAr } = useAdminLang();
  const toast = useAdminToast();

  const [tab, setTab] = useState('');
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedPhone, setSelectedPhone] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  // Meta allows free text only within 24h of the customer's last message; the server tells us whether that is still true.
  const [windowOpen, setWindowOpen] = useState(true);
  const [health, setHealth] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [customerLoading, setCustomerLoading] = useState(false);
  // Customer details start folded on a phone, where the chat needs the room
  const [customerPanelOpen, setCustomerPanelOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 640);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [techOpen, setTechOpen] = useState(false);
  const threadEndRef = useRef(null);
  const seqRef = useRef(0);

  const fetchConversations = useCallback(async (status) => {
    const seq = ++seqRef.current;
    try {
      const res = await adminApi.getWhatsAppConversations(status ? { status } : {});
      if (seq !== seqRef.current) return;
      setConversations(Array.isArray(res?.conversations) ? res.conversations : []);
      setLoadError('');
    } catch (err) {
      if (seq !== seqRef.current) return;
      setLoadError(err?.message || 'Could not load conversations');
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchConversations(tab);
    const id = setInterval(() => fetchConversations(tab), POLL_MS);
    return () => clearInterval(id);
  }, [tab, fetchConversations]);

  // Is Meta still letting the bot send/receive? (checked server-side every 10 minutes)
  useEffect(() => {
    let cancelled = false;
    const load = () => adminApi.getWhatsAppHealth()
      .then((res) => { if (!cancelled) setHealth(res?.health || null); })
      .catch(() => {});
    load();
    const id = setInterval(load, 60000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  const fetchMessages = useCallback(async (phone, { silent } = {}) => {
    if (!silent) setMessagesLoading(true);
    try {
      const res = await adminApi.getWhatsAppMessages(phone);
      setMessages(Array.isArray(res?.messages) ? res.messages : []);
      setWindowOpen(res?.windowOpen !== false);
    } catch (err) {
      if (!silent) toast?.error(err?.message || 'Could not load messages');
    } finally {
      if (!silent) setMessagesLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (!selectedPhone) return undefined;
    fetchMessages(selectedPhone);
    const id = setInterval(() => fetchMessages(selectedPhone, { silent: true }), POLL_MS);
    return () => clearInterval(id);
  }, [selectedPhone, fetchMessages]);

  useEffect(() => {
    if (!selectedPhone) { setCustomer(null); return undefined; }
    let cancelled = false;
    setCustomerLoading(true);
    adminApi.getWhatsAppCustomer(selectedPhone)
      .then((res) => { if (!cancelled) setCustomer(res); })
      .catch(() => { if (!cancelled) setCustomer(null); })
      .finally(() => { if (!cancelled) setCustomerLoading(false); });
    return () => { cancelled = true; };
  }, [selectedPhone]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  const selectedConv = conversations.find((c) => c.phone === selectedPhone);

  // The customer writes in Arabic (their last message has Arabic letters): the reply is translated into Arabic
  const customerArabic = useMemo(() => {
    const lastIn = [...messages].reverse().find((m) => m.direction === 'in' && m.messageType !== 'button' && !/^\[/.test(m.body || ''));
    return !!(lastIn && /[\u0600-\u06FF]/.test(lastIn.body || ''));
  }, [messages]);

  const handleSend = async () => {
    const text = reply.trim();
    if (!text || !selectedPhone || sending) return;
    setSending(true);
    try {
      try {
        await adminApi.sendWhatsAppReply(selectedPhone, text);
      } catch (err) {
        // Translation is down: ask before sending the Roman Urdu / English text as it is
        if (!(err?.status === 502 || /translat/i.test(err?.message || ''))) throw err;
        if (!window.confirm(L('The Arabic translation is not available right now. Send your message as typed?', 'الترجمة غير متاحة الآن. هل تريد إرسال رسالتك كما كتبتها؟'))) return;
        await adminApi.sendWhatsAppReply(selectedPhone, text, { translate: false });
      }
      setReply('');
      await fetchMessages(selectedPhone, { silent: true });
      await fetchConversations(tab);
    } catch (err) {
      if (err?.windowOpen === false || /24-hour reply window/i.test(err?.message || '')) setWindowOpen(false);
      toast?.error(err?.message || L('Failed to send message', 'فشل إرسال الرسالة'));
    } finally {
      setSending(false);
    }
  };

  // Switches the bot on or off for this chat (off: the bot answers nothing here until it is switched on again)
  const setBot = async (enabled) => {
    if (!selectedPhone || releasing) return;
    setReleasing(true);
    try {
      await adminApi.setWhatsAppBot(selectedPhone, enabled);
      await fetchConversations(tab);
      toast?.success(enabled
        ? L('Bot switched on for this chat', 'تم تشغيل البوت في هذه المحادثة')
        : L('Bot switched off for this chat. Reply yourself.', 'تم إيقاف البوت في هذه المحادثة. رد بنفسك.'));
    } catch (err) {
      toast?.error(err?.message || L('Failed', 'فشلت العملية'));
    } finally {
      setReleasing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* On a phone an open chat gets the whole screen: the title and notices stay on the conversation list */}
      <div className={`space-y-4 ${selectedPhone ? 'hidden sm:block' : ''}`}>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-blue-600" aria-hidden="true" />
          {L('WhatsApp Inbox', 'صندوق واتساب')}
        </h1>
        <button
          type="button"
          onClick={() => { fetchConversations(tab); if (selectedPhone) fetchMessages(selectedPhone); }}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          {L('Refresh', 'تحديث')}
        </button>
      </div>

      {(() => {
        // Meta refused the last template message (booking confirmation, technician offer...) and none has worked since
        const t = health?.templates;
        // Refused by Meta right away, unless a later one worked; otherwise a message Meta accepted but could not deliver
        // in the last 24 hours (reported afterwards through the webhook)
        const refused = t?.lastError && !(t.lastOk && new Date(t.lastOk.at) > new Date(t.lastError.at)) ? t.lastError : null;
        const undelivered = t?.lastUndelivered && Date.now() - new Date(t.lastUndelivered.at).getTime() < 24 * 3600 * 1000 ? t.lastUndelivered : null;
        const err = refused || undelivered;
        if (!err) return null;
        const hint = {
          131042: L('Add a payment method to the WhatsApp account in Meta Business Settings (WhatsApp accounts > Payment settings).', 'أضف وسيلة دفع لحساب واتساب في إعدادات ميتا للأعمال.'),
          132001: L('The template name or language does not match an approved template.', 'اسم القالب أو لغته لا يطابق قالباً معتمداً.'),
          132000: L('The template expects a different number of values.', 'القالب يتوقع عدداً مختلفاً من القيم.'),
          132012: L('A template value is in the wrong format.', 'إحدى قيم القالب بتنسيق غير صحيح.'),
          131026: L('That phone number is not on WhatsApp.', 'هذا الرقم غير مسجل في واتساب.'),
          131049: L('Meta held the message back to protect the customer experience; try again later.', 'أوقفت ميتا الرسالة مؤقتاً؛ حاول لاحقاً.'),
          131056: L('Too many messages to the same number in a short time.', 'رسائل كثيرة لنفس الرقم في وقت قصير.'),
          133010: L('The phone number is not registered on the WhatsApp Cloud API.', 'رقم الهاتف غير مسجل في واتساب Cloud API.'),
        }[err.code];
        return (
          <div role="alert" className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
            <p className="font-semibold">
              {L('WhatsApp did not deliver the last automatic message to a customer.', 'لم يُرسل واتساب آخر رسالة تلقائية إلى العميل.')}
            </p>
            <p className="mt-0.5 text-xs opacity-90" dir="ltr">
              {err.template || (err.to ? `+${err.to}` : '')} · {err.code ? `#${err.code} ` : ''}{err.message} · {new Date(err.at).toLocaleString()}
            </p>
            {hint ? <p className="mt-1 text-xs opacity-90">{hint}</p> : null}
            {(() => {
              // Meta's own fix-it link inside its error text (only ever a business.facebook.com page)
              const link = String(err.message || '').match(/https:\/\/business\.facebook\.com\/[^\s]+/);
              const href = link ? link[0].replace(/[.,)]+$/, '') : null;
              return href ? (
                <a href={href} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700">
                  {L('Open the Meta page to fix this', 'افتح صفحة ميتا لإصلاح ذلك')}
                </a>
              ) : null;
            })()}
          </div>
        );
      })()}

      {health && health.signatureCheck === false && (
        <div role="alert" className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
          <p className="font-semibold">
            {L('Security: incoming WhatsApp messages are not being verified.', 'الأمان: لا يتم التحقق من رسائل واتساب الواردة.')}
          </p>
          <p className="mt-1 text-xs opacity-90">
            {L(
              'Add WHATSAPP_APP_SECRET on Render (Meta app > App settings > Basic > App secret). Until then anyone who finds the webhook address could send fake customer messages.',
              'أضف WHATSAPP_APP_SECRET في Render (تطبيق ميتا > الإعدادات > أساسي > App secret). حتى ذلك الحين يمكن لأي شخص يعرف عنوان الويب هوك إرسال رسائل عملاء مزيفة.'
            )}
          </p>
        </div>
      )}

      {health?.ok === false && (
        <div role="alert" className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-4 py-3 text-sm text-rose-800 dark:text-rose-200">
          <p className="font-semibold">
            {L('WhatsApp is disconnected — the bot cannot receive or send messages right now.', 'واتساب غير متصل — لا يستطيع البوت استقبال أو إرسال الرسائل حالياً.')}
          </p>
          <p className="mt-0.5 text-xs opacity-90" dir="ltr">
            {L('Meta says:', 'ميتا تقول:')} {health.message || 'API access blocked'}
          </p>
          <p className="mt-1 text-xs opacity-90">
            {L(
              'Approve any "was this you?" login notice on the Facebook account that owns the app and finish any security check. This banner clears itself within 10 minutes of access coming back.',
              'وافق على أي إشعار «هل هذا أنت؟» في حساب فيسبوك المالك للتطبيق وأكمل أي فحص أمني. يختفي هذا التنبيه تلقائياً خلال 10 دقائق من عودة الاتصال.'
            )}
          </p>
        </div>
      )}

      </div>

      <div className={`${card} overflow-hidden`}>
        <div className={`flex min-h-[420px] ${selectedPhone ? 'h-[calc(100dvh-6rem)] sm:h-[70vh]' : 'h-[70vh]'}`}>
          {/* Conversation list */}
          <div className={`w-full sm:w-80 shrink-0 border-e border-slate-200 dark:border-slate-800 flex flex-col ${selectedPhone ? 'hidden sm:flex' : 'flex'}`}>
            <div className="flex flex-wrap gap-1 p-2 border-b border-slate-100 dark:border-slate-800">
              {TABS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setTab(t.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                    tab === t.value
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {L(t.en, t.ar)}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <p className="p-4 text-sm text-slate-500 dark:text-slate-400">{L('Loading…', 'جارٍ التحميل…')}</p>
              ) : loadError ? (
                <p className="p-4 text-sm text-rose-600 dark:text-rose-400">{loadError}</p>
              ) : conversations.length === 0 ? (
                <p className="p-4 text-sm text-slate-500 dark:text-slate-400">{L('No conversations yet.', 'لا توجد محادثات بعد.')}</p>
              ) : (
                conversations.map((conv) => (
                  <ConversationRow
                    key={conv.phone}
                    conv={conv}
                    active={conv.phone === selectedPhone}
                    onClick={() => setSelectedPhone(conv.phone)}
                    L={L}
                  />
                ))
              )}
            </div>
          </div>

          {/* Thread */}
          <div className={`flex-1 flex flex-col min-w-0 ${selectedPhone ? 'flex' : 'hidden sm:flex'}`}>
            {!selectedPhone ? (
              <div className="flex-1 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400 p-6 text-center">
                {L('Select a conversation to view messages.', 'اختر محادثة لعرض الرسائل.')}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => setSelectedPhone(null)}
                      className="sm:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                      aria-label={L('Back', 'رجوع')}
                    >
                      <ArrowLeft className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </button>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {selectedConv?.customerName || selectedPhone}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate" dir="ltr">{selectedPhone}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setTechOpen(true)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700"
                      aria-label={L('Send technician details', 'إرسال بيانات الفني')}
                      title={L('Send technician details', 'إرسال بيانات الفني')}
                    >
                      <UserCheck className="w-4 h-4" aria-hidden="true" />
                      <span>{L('Technician', 'الفني')}</span>
                    </button>
                    {selectedConv && (() => {
                      // ON: the bot answers this chat. OFF: switched off by an admin, or paused because someone is replying.
                      const botOn = !selectedConv.botOff && selectedConv.status === 'bot';
                      return (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={botOn}
                          onClick={() => setBot(!botOn)}
                          disabled={releasing}
                          title={botOn
                            ? L('The bot answers this chat. Tap to switch it off and reply yourself.', 'البوت يرد في هذه المحادثة. اضغط لإيقافه والرد بنفسك.')
                            : L('The bot is off in this chat. Tap to switch it on.', 'البوت متوقف في هذه المحادثة. اضغط لتشغيله.')}
                          className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold disabled:opacity-50 ${botOn
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200'}`}
                        >
                          <Bot className="w-4 h-4" aria-hidden="true" />
                          {botOn ? L('Bot ON', 'البوت يعمل') : L('Bot OFF', 'البوت متوقف')}
                        </button>
                      );
                    })()}
                  </div>
                </div>

                <TechnicianDetailsDrawer
                  open={techOpen}
                  onClose={() => setTechOpen(false)}
                  phone={selectedPhone}
                  customerName={customer?.user?.fullName || selectedConv?.customerName || ''}
                  customerArabic={customerArabic}
                  windowOpen={windowOpen}
                  onSent={() => { fetchMessages(selectedPhone, { silent: true }); fetchConversations(tab); }}
                />

                <CustomerPanel
                  customer={customer}
                  loading={customerLoading}
                  open={customerPanelOpen}
                  onToggle={() => setCustomerPanelOpen((v) => !v)}
                  L={L}
                />

                <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-50/50 dark:bg-slate-950/30">
                  {messagesLoading ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">{L('Loading…', 'جارٍ التحميل…')}</p>
                  ) : messages.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">{L('No messages yet.', 'لا توجد رسائل بعد.')}</p>
                  ) : (
                    messages.map((msg) => <MessageBubble key={msg._id} msg={msg} L={L} />)
                  )}
                  <div ref={threadEndRef} />
                </div>

                {!windowOpen && (
                  <p className="mx-3 mb-0 mt-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 px-3 py-2 text-xs">
                    {L(
                      'The 24-hour reply window has closed — this customer has not written in the last 24 hours, so WhatsApp blocks free-form replies. Wait for them to message again, or call them.',
                      'انتهت مهلة الرد (24 ساعة) — لم يراسلنا هذا العميل خلال آخر 24 ساعة، لذا يمنع واتساب الردود الحرة. انتظر رسالته التالية أو اتصل به.'
                    )}
                  </p>
                )}
                {customerArabic && windowOpen ? (
                  <p className="mx-3 mb-0 mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
                    {L('This customer writes in Arabic: type in Roman Urdu or English, your reply is sent to them in Arabic.', 'هذا العميل يكتب بالعربية: اكتب بالأردو أو الإنجليزية وسيُرسل ردك إليه بالعربية.')}
                  </p>
                ) : null}
                <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-end gap-2">
                  <textarea
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                    rows={1}
                    disabled={!windowOpen}
                    placeholder={L('Type a reply…', 'اكتب رداً…')}
                    dir="auto"
                    className="flex-1 resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 max-h-32"
                  />
                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={!reply.trim() || sending || !windowOpen}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white disabled:opacity-50 hover:bg-blue-700"
                    aria-label={L('Send', 'إرسال')}
                  >
                    <Send className={`w-4 h-4 ${isAr ? '-scale-x-100' : ''}`} aria-hidden="true" />
                  </button>
                </div>
                <p className="px-3 pb-3 text-[11px] text-slate-500 dark:text-slate-400">
                  {L(
                    'Replies only deliver within 24h of the customer\'s last message — Meta blocks free-form messages outside that window.',
                    'الردود تُرسل فقط خلال 24 ساعة من آخر رسالة من العميل — ميتا تمنع الرسائل الحرة خارج هذه المدة.'
                  )}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
