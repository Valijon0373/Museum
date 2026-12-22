import { FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bot, CheckCircle2, Phone, Send } from 'lucide-react';
import { toast } from 'sonner';
import { adminService, SiteSettingsMap } from '@/services/adminService';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { SectionHeading } from '@/components/common/States';

function normalizeTelegramUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  if (trimmed.startsWith('t.me/')) return `https://${trimmed}`;
  const handle = trimmed.replace(/^@/, '');
  return handle ? `https://t.me/${handle}` : null;
}

export function ContactSection({ contact }: { contact?: SiteSettingsMap['contact'] }) {
  const { t } = useTranslation('common');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const phoneValue = contact?.phone?.trim() || '';
  const telegramAdminRaw = contact?.social_telegram?.trim() || '';
  const telegramBotRaw = contact?.telegram_bot?.trim() || '';

  const telegramAdminUrl = normalizeTelegramUrl(telegramAdminRaw);
  const telegramBotUrl = normalizeTelegramUrl(telegramBotRaw);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (message.trim().length < 5) {
      setErrorMsg(t('contactSection.messageMinError'));
      return;
    }

    setSubmitting(true);
    try {
      await adminService.submitContactInquiry({
        fullName: fullName.trim() || undefined,
        phone: phone.trim() || undefined,
        message: message.trim(),
      });
      setSubmitted(true);
      setFullName('');
      setPhone('');
      setMessage('');
      toast.success(t('contactSection.successTitle'));
    } catch {
      const errText = t('contactSection.sendError');
      setErrorMsg(errText);
      toast.error(errText);
    } finally {
      setSubmitting(false);
    }
  };

  const contactItems = [
    {
      key: 'phone',
      label: t('contactSection.phoneLabel'),
      value: phoneValue,
      href: phoneValue ? `tel:${phoneValue.replace(/\s+/g, '')}` : null,
      external: false,
      icon: Phone,
      iconClass: 'bg-emeraldHeritage-50 text-emeraldHeritage-700 border-emeraldHeritage-100',
    },
    {
      key: 'telegram-admin',
      label: t('contactSection.telegramAdminLabel'),
      value: telegramAdminRaw,
      href: telegramAdminUrl,
      external: true,
      icon: Send,
      iconClass: 'bg-emeraldHeritage-50 text-emeraldHeritage-700 border-emeraldHeritage-100',
    },
    {
      key: 'telegram-bot',
      label: t('contactSection.telegramBotLabel'),
      value: telegramBotRaw,
      href: telegramBotUrl,
      external: true,
      icon: Bot,
      iconClass: 'bg-goldAccent-50 text-goldAccent-700 border-goldAccent-200/80',
    },
  ];

  return (
    <section
      id="aloqa"
      className="scroll-mt-24 border-t border-sand-300/80 bg-sand-100/60 py-16 sm:py-20"
    >
      <div className="container">
        <SectionHeading
          eyebrow={t('contactSection.eyebrow')}
          title={t('contactSection.title')}
          subtitle={t('contactSection.subtitle')}
        />

        <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Left: 3 stacked contact cards */}
          <div className="space-y-4 lg:col-span-5">
            {contactItems.map((item) => {
              const Icon = item.icon;
              const content = (
                <div className="flex items-center gap-4 rounded-2xl border border-sand-300 bg-white p-5 shadow-card transition-colors hover:border-goldAccent-400/80">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${item.iconClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-ink-subtle">{item.label}</p>
                    <p
                      className={`mt-0.5 truncate text-base font-bold ${
                        item.value ? 'text-emeraldHeritage-900' : 'font-normal text-ink-muted'
                      }`}
                    >
                      {item.value || t('states.notConfigured')}
                    </p>
                  </div>
                </div>
              );

              if (item.href) {
                return (
                  <a
                    key={item.key}
                    href={item.href}
                    target={item.external ? '_blank' : undefined}
                    rel={item.external ? 'noreferrer' : undefined}
                    className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-goldAccent-400 rounded-2xl"
                  >
                    {content}
                  </a>
                );
              }

              return <div key={item.key}>{content}</div>;
            })}
          </div>

          {/* Right: Inquiry form card */}
          <div className="rounded-2xl border border-sand-300 bg-white p-6 shadow-card sm:p-8 lg:col-span-7">
            <h3 className="font-serif text-2xl font-bold text-emeraldHeritage-800 sm:text-3xl">
              {t('contactSection.formTitle')}
            </h3>

            {submitted && (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-emeraldHeritage-200 bg-emeraldHeritage-50 p-4 text-emeraldHeritage-800">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emeraldHeritage-700" />
                <div>
                  <p className="text-sm font-semibold">{t('contactSection.successTitle')}</p>
                  <p className="mt-0.5 text-xs text-emeraldHeritage-700">
                    {t('contactSection.successDesc')}
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-fullname"
                    className="mb-1.5 block text-sm font-medium text-ink"
                  >
                    {t('contactSection.fullNameLabel')}
                  </label>
                  <Input
                    id="contact-fullname"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t('contactSection.fullNamePlaceholder')}
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-phone"
                    className="mb-1.5 block text-sm font-medium text-ink"
                  >
                    {t('contactSection.phoneInputLabel')}
                  </label>
                  <Input
                    id="contact-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t('contactSection.phonePlaceholder')}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  {t('contactSection.messageLabel')}
                </label>
                <Textarea
                  id="contact-message"
                  required
                  minLength={5}
                  rows={5}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder={t('contactSection.messagePlaceholder')}
                />
                {errorMsg && <p className="mt-1.5 text-xs text-red-600">{errorMsg}</p>}
              </div>

              <Button type="submit" size="lg" disabled={submitting} className="min-w-[200px]">
                {submitting ? t('contactSection.submitting') : t('contactSection.submitButton')}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
