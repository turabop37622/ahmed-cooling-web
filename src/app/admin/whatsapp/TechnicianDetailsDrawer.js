'use client';

// "Send technician details": the admin picks a technician (or types a name and number) and the customer gets one
// WhatsApp message with the technician's name and number, and that the technician will contact them soon.
// The server builds and sends the message (routes/adminWhatsapp.js, POST /conversations/:phone/technician-details);
// the preview here mirrors utils/technicianDetailsMessage.js.

import { useEffect, useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import { adminApi } from '../adminApi';
import { useAdminLang } from '../AdminI18n';
import { Drawer, useAdminToast } from '../components';

const toAscii = (s) => String(s || '').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

// 0553762426 / +966553762426 -> "+966 55 376 2426"; anything else as typed
const displayPhone = (phone) => {
  const digits = toAscii(phone).replace(/\D/g, '');
  const m = /^(?:00966|966|0)?(5\d{8})$/.exec(digits);
  if (!m) return toAscii(phone).trim();
  const d = m[1];
  return `+966 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}`;
};

const previewText = ({ customerName, technicianName, technicianPhone, arabic }) => {
  const name = String(customerName || '').trim();
  const tech = String(technicianName || '').trim() || '…';
  const phone = displayPhone(technicianPhone) || '…';
  return arabic
    ? `مرحباً${name ? ` ${name}` : ''} 👋\n\nبيانات الفني المسؤول عن طلبك:\n👤 الاسم: ${tech}\n📞 الجوال: ⁦${phone}⁩\n\nسيتواصل معك الفني قريباً.\nشكراً لاختيارك ورشة أحمد للتبريد 🙏`
    : `Hello${name ? ` ${name}` : ''} 👋\n\nYour technician details:\n👤 Name: ${tech}\n📞 Phone: ${phone}\n\nOur technician will contact you soon.\nThank you for choosing Ahmed Cooling Workshop 🙏`;
};

const inputCls = 'w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600';
const labelCls = 'block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5';

export default function TechnicianDetailsDrawer({ open, onClose, phone, customerName, customerArabic, windowOpen, onSent }) {
  const { L } = useAdminLang();
  const toast = useAdminToast();
  const [technicians, setTechnicians] = useState([]);
  const [techId, setTechId] = useState('');
  const [name, setName] = useState('');
  const [techPhone, setTechPhone] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTechId(''); setName(''); setTechPhone('');
    adminApi.getTechnicians()
      .then((res) => setTechnicians((res?.technicians || []).filter((t) => t.phone)))
      .catch(() => setTechnicians([]));
  }, [open]);

  const pick = (id) => {
    setTechId(id);
    const t = technicians.find((x) => String(x._id) === id);
    if (t) { setName(t.name || ''); setTechPhone(t.phone || ''); }
  };

  const preview = useMemo(
    () => previewText({ customerName, technicianName: name, technicianPhone: techPhone, arabic: customerArabic }),
    [customerName, name, techPhone, customerArabic]
  );
  const ready = name.trim() && toAscii(techPhone).replace(/\D/g, '').length >= 7;

  const send = async () => {
    if (!ready || sending) return;
    setSending(true);
    try {
      await adminApi.sendWhatsAppTechnicianDetails(phone, { technicianName: name.trim(), technicianPhone: techPhone.trim() });
      toast?.success(L('Technician details sent', 'تم إرسال بيانات الفني'));
      onSent?.();
      onClose();
    } catch (err) {
      toast?.error(err?.message || L('Could not send the technician details', 'تعذّر إرسال بيانات الفني'));
    } finally {
      setSending(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      canClose={!sending}
      title={L('Send technician details', 'إرسال بيانات الفني')}
      subtitle={<span dir="ltr">{phone}</span>}
      footer={(
        <button
          type="button"
          onClick={send}
          disabled={!ready || sending}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          {sending ? L('Sending…', 'جارٍ الإرسال…') : L('Send to customer', 'إرسال للعميل')}
        </button>
      )}
    >
      <div className="space-y-4">
        {technicians.length > 0 && (
          <div>
            <label htmlFor="td-tech" className={labelCls}>{L('Technician', 'الفني')}</label>
            <select id="td-tech" value={techId} onChange={(e) => pick(e.target.value)} className={inputCls}>
              <option value="">{L('Choose a technician, or type below', 'اختر فنياً أو اكتب البيانات بالأسفل')}</option>
              {technicians.map((t) => (
                <option key={t._id} value={String(t._id)}>{t.name} · {displayPhone(t.phone)}</option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="td-name" className={labelCls}>{L('Technician name', 'اسم الفني')}</label>
          <input id="td-name" value={name} onChange={(e) => { setName(e.target.value); setTechId(''); }} maxLength={80} className={inputCls} placeholder={L('e.g. Nishad', 'مثال: نشاد')} />
        </div>
        <div>
          <label htmlFor="td-phone" className={labelCls}>{L('Technician phone', 'جوال الفني')}</label>
          <input id="td-phone" value={techPhone} onChange={(e) => { setTechPhone(e.target.value); setTechId(''); }} maxLength={30} inputMode="tel" dir="ltr" className={`${inputCls} rtl:text-right`} placeholder="05X XXX XXXX" />
        </div>

        <div>
          <p className={labelCls}>{L('The customer will receive', 'سيصل للعميل')}</p>
          <div className="whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900 px-4 py-3 text-sm text-slate-800 dark:text-slate-100" dir="auto">
            {preview}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {customerArabic
              ? L('In Arabic, because this customer writes in Arabic.', 'بالعربية لأن هذا العميل يكتب بالعربية.')
              : L('In English. Customers who write in Arabic get it in Arabic.', 'بالإنجليزية. العملاء الذين يكتبون بالعربية يستلمونها بالعربية.')}
          </p>
        </div>

        {!windowOpen && (
          <p className="rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 px-3 py-2 text-xs">
            {L(
              'This customer has not written in the last 24 hours. WhatsApp then only delivers an approved template, so it is sent as the "technician assigned" template if one is set up; otherwise you will see an error and should call the customer.',
              'لم يراسلنا هذا العميل خلال آخر 24 ساعة، وواتساب لا يوصل حينها إلا قالباً معتمداً. سيُرسل كقالب "تعيين الفني" إن كان مُعداً، وإلا سيظهر خطأ وعليك الاتصال بالعميل.'
            )}
          </p>
        )}
      </div>
    </Drawer>
  );
}
