'use client';

// Job requests that came in on WhatsApp (backend: routes/adminJobLeads.js, bot: utils/whatsappJobs.js).
// The person sent their Iqama photo: check it, then "Ask for details" (the bot asks name, work, city, experience on
// WhatsApp) or "Not suitable". When the details arrive they show here too.
import { useCallback, useEffect, useState } from 'react';
import { Briefcase, Check, X, Loader2, RefreshCw, MessageCircle } from 'lucide-react';
import { adminApi } from '../adminApi';
import { useAdminLang } from '../AdminI18n';
import { useAdminToast, ConfirmDialog } from '../components';

const card = 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm';
const btn = 'inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 min-h-10 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-60';
const btnGhost = `${btn} border border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800`;

const STATUS = {
  awaiting_iqama: ['Waiting for Iqama photo', 'بانتظار صورة الإقامة', 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'],
  iqama_review: ['Check the Iqama', 'راجع الإقامة', 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300'],
  awaiting_details: ['Sending details…', 'يرسل التفاصيل…', 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300'],
  details_received: ['Details received', 'وصلت التفاصيل', 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'],
  rejected: ['Not suitable', 'غير مناسب', 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300'],
  cancelled: ['Cancelled by them', 'ألغاه المتقدم', 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'],
};
const FILTERS = [
  { key: '', en: 'Needs you', ar: 'تحتاج إجراء' },
  { key: 'awaiting_details', en: 'Sending details', ar: 'يرسل التفاصيل' },
  { key: 'awaiting_iqama', en: 'No Iqama yet', ar: 'بدون إقامة بعد' },
  { key: 'rejected', en: 'Not suitable', ar: 'غير مناسب' },
];
const SKILL = { ac: ['AC', 'مكيفات'], refrigerator: ['Fridge', 'ثلاجات'], 'washing-machine': ['Washing machine', 'غسالات'], stove: ['Stove / oven', 'أفران'], general: ['Electrical / general', 'كهرباء وعام'] };
const CITY = { jeddah: ['Jeddah', 'جدة'], makkah: ['Makkah', 'مكة'] };

export default function JobLeads() {
  const { L, fmtDateTime } = useAdminLang();
  const toast = useAdminToast();
  const [filter, setFilter] = useState('');
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState('');
  const [rejecting, setRejecting] = useState(null);

  const load = useCallback(async () => {
    try { setData(await adminApi.getJobLeads(filter ? { status: filter } : {})); } catch (err) { toast.error(err.message); setData({ leads: [], toReview: 0 }); }
  }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setData(null); load(); }, [load]);

  const askDetails = async (lead) => {
    setBusy(lead._id);
    try {
      await adminApi.askJobLeadDetails(lead._id);
      toast.success(L('Sent on WhatsApp: the bot is asking for their details', 'أُرسلت على واتساب: البوت يطلب تفاصيله الآن'));
      load();
    } catch (err) { toast.error(err.message); } finally { setBusy(''); }
  };

  const names = (list, map) => (list || []).map((k) => L(...(map[k] || [k, k]))).join(', ');

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Briefcase className="h-5 w-5 text-blue-600" aria-hidden="true" />
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{L('WhatsApp job requests', 'طلبات العمل عبر واتساب')}</h2>
        {data && data.toReview > 0 ? <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-white">{data.toReview}</span> : null}
      </div>
      <div role="tablist" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button key={f.key || 'needs'} role="tab" aria-selected={filter === f.key} type="button" onClick={() => setFilter(f.key)}
            className={`${btn} ${filter === f.key ? 'bg-blue-600 text-white' : 'border border-slate-300 text-slate-700 dark:border-slate-600 dark:text-slate-200'}`}>{L(f.en, f.ar)}</button>
        ))}
        <button type="button" className={btnGhost} onClick={() => { setData(null); load(); }}><RefreshCw className="h-4 w-4" aria-hidden="true" />{L('Refresh', 'تحديث')}</button>
      </div>

      {!data ? <p className="p-6 text-sm text-slate-500"><Loader2 className="inline h-4 w-4 animate-spin" aria-hidden="true" /></p> : data.leads.length === 0 ? (
        <div className={`${card} p-8 text-center text-sm text-slate-500`}>{L('No job requests here.', 'لا توجد طلبات عمل هنا.')}</div>
      ) : (
        <div className="grid gap-3">
          {data.leads.map((lead) => {
            const st = STATUS[lead.status] || [lead.status, lead.status, ''];
            const digits = String(lead.phone).replace(/\D/g, '');
            return (
              <div key={lead._id} className={`${card} space-y-3 p-4`}>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-900 dark:text-white" dir="auto">{lead.fullName || lead.whatsappName || L('(no name yet)', '(بدون اسم بعد)')}</p>
                  <span className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${st[2]}`}>{L(st[0], st[1])}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400" dir="ltr">{lead.phone}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">· {fmtDateTime(lead.updatedAt)}</span>
                  <a className={`${btnGhost} ms-auto`} href={`https://wa.me/${digits}`} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" aria-hidden="true" />WhatsApp</a>
                </div>

                {lead.iqamaUrl ? (
                  <a href={lead.iqamaUrl} target="_blank" rel="noreferrer" className="block">
                    <p className="mb-1 text-xs text-slate-500 dark:text-slate-400">{L('Iqama (tap to open full size)', 'الإقامة (اضغط للتكبير)')}</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={lead.iqamaUrl} alt={L('Iqama photo', 'صورة الإقامة')} className="max-h-56 rounded-xl bg-slate-50 object-contain dark:bg-slate-800" />
                  </a>
                ) : null}

                {lead.status === 'details_received' ? (
                  <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div><p className="text-xs text-slate-500">{L('Work', 'العمل')}</p><p className="font-medium text-slate-900 dark:text-white">{names(lead.skills, SKILL)}</p></div>
                    <div><p className="text-xs text-slate-500">{L('City', 'المدينة')}</p><p className="font-medium text-slate-900 dark:text-white">{names(lead.cities, CITY)}</p></div>
                    <div><p className="text-xs text-slate-500">{L('Experience', 'الخبرة')}</p><p className="font-medium text-slate-900 dark:text-white">{L(`${lead.experienceYears} years`, `${lead.experienceYears} سنوات`)}</p></div>
                    <div><p className="text-xs text-slate-500">{L('Next step', 'الخطوة التالية')}</p><p className="font-medium text-slate-900 dark:text-white">{L('Call them; they can apply in the app ("I am a technician")', 'اتصل به؛ ويمكنه التقديم من التطبيق («أنا فني»)')}</p></div>
                  </div>
                ) : null}
                {lead.status === 'rejected' && lead.rejectionReason ? <p className="text-sm text-slate-600 dark:text-slate-300">{L('Reason', 'السبب')}: {lead.rejectionReason}</p> : null}

                {lead.status === 'iqama_review' ? (
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={busy === lead._id} className={`${btn} flex-1 bg-emerald-600 text-white hover:bg-emerald-700`} onClick={() => askDetails(lead)}>
                      {busy === lead._id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}
                      {L('Iqama OK: ask for details', 'الإقامة سليمة: اطلب التفاصيل')}
                    </button>
                    <button type="button" className={`${btn} flex-1 border border-red-300 text-red-700 hover:bg-red-50 dark:border-red-500/40 dark:text-red-300`} onClick={() => setRejecting(lead)}>
                      <X className="h-4 w-4" aria-hidden="true" />{L('Not suitable', 'غير مناسب')}
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={!!rejecting}
        title={L('Close this job request?', 'إغلاق طلب العمل؟')}
        message={L('They get a polite WhatsApp message that we cannot continue.', 'سيصله على واتساب اعتذار لطيف بأننا لا نستطيع المتابعة.')}
        confirmLabel={L('Not suitable', 'غير مناسب')}
        tone="danger"
        requireReason
        reasonOptional
        reasonLabel={L('Reason to tell them (optional)', 'السبب الذي نخبره به (اختياري)')}
        onConfirm={async (reason) => {
          try {
            const r = await adminApi.rejectJobLead(rejecting._id, reason || '');
            toast.success(r && r.messaged === false
              ? L('Closed. WhatsApp could not deliver the message (24 h window closed).', 'تم الإغلاق. تعذر إرسال الرسالة على واتساب (انتهت نافذة 24 ساعة).')
              : L('Closed and told on WhatsApp', 'تم الإغلاق وإبلاغه على واتساب'));
            load();
          } catch (err) {
            toast.error(err.message);
            return false;
          }
          return undefined;
        }}
        onClose={() => setRejecting(null)}
      />
    </section>
  );
}
