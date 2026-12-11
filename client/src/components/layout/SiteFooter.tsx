import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Landmark, Mail, MapPin, Phone, Clock } from 'lucide-react';
import { adminService } from '@/services/adminService';
import { getLocalizedField, SUPPORTED_LANGS, SupportedLang } from '@/lib/utils';

export function SiteFooter() {
  const { t } = useTranslation('common');
  const { lang } = useParams<{ lang: string }>();
  const currentLang = (SUPPORTED_LANGS.includes(lang as SupportedLang) ? lang : 'uz') as SupportedLang;
  const p = (path: string) => `/${currentLang}${path}`;

  const { data } = useQuery({
    queryKey: ['public-settings'],
    queryFn: adminService.getPublicSettings,
  });

  const contact = data?.settings?.contact;
  const address = getLocalizedField(contact as Record<string, unknown>, 'address', currentLang);
  const hours = getLocalizedField(contact as Record<string, unknown>, 'working_hours', currentLang);

  return (
    <footer className="mt-20 border-t-2 border-goldAccent-500/40 bg-emeraldHeritage-900 text-sand-100">
      <div className="container py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-goldAccent-400/50 bg-emeraldHeritage-800 text-goldAccent-400">
                <Landmark className="h-5 w-5" />
              </div>
              <span className="font-serif text-xl font-bold tracking-wider text-sand-50">
                LAZGI &amp; AVESTO
              </span>
            </div>
            <p className="text-sm leading-relaxed text-sand-200/80">{t('footer.aboutText')}</p>
          </div>

          {/* Museum links */}
          <div>
            <h3 className="mb-4 font-serif text-lg font-semibold text-goldAccent-300">
              {t('nav.museum')}
            </h3>
            <ul className="space-y-2.5 text-sm text-sand-200/85">
              <li><Link to={p('/museum')} className="hover:text-goldAccent-300">{t('nav.museum')}</Link></li>
              <li><Link to={p('/museum/lazgi')} className="hover:text-goldAccent-300">{t('nav.lazgi')}</Link></li>
              <li><Link to={p('/museum/avesto')} className="hover:text-goldAccent-300">{t('nav.avesto')}</Link></li>
              <li><Link to={p('/museum/artifacts')} className="hover:text-goldAccent-300">{t('nav.artifacts')}</Link></li>
              <li><Link to={p('/museum/exhibitions')} className="hover:text-goldAccent-300">{t('nav.exhibitions')}</Link></li>
              <li><Link to={p('/museum/gallery')} className="hover:text-goldAccent-300">{t('nav.gallery')}</Link></li>
              <li><Link to={p('/museum/virtual-tour')} className="hover:text-goldAccent-300">{t('nav.virtualTour')}</Link></li>
            </ul>
          </div>

          {/* Journal & Tourism links */}
          <div>
            <h3 className="mb-4 font-serif text-lg font-semibold text-goldAccent-300">
              {t('footer.modules')}
            </h3>
            <ul className="space-y-2.5 text-sm text-sand-200/85">
              <li><Link to={p('/journal')} className="hover:text-goldAccent-300">{t('nav.journal')}</Link></li>
              <li><Link to={p('/journal/issues')} className="hover:text-goldAccent-300">Sonlar arxivi / Issues</Link></li>
              <li><Link to={p('/journal/articles')} className="hover:text-goldAccent-300">Maqolalar / Articles</Link></li>
              <li><Link to={p('/journal/submit')} className="hover:text-goldAccent-300">Maqola yuborish / Submit</Link></li>
              <li><Link to={p('/tourism/packages')} className="hover:text-goldAccent-300">{t('nav.tourism')}</Link></li>
              <li><Link to={p('/tourism/booking')} className="hover:text-goldAccent-300">{t('nav.booking')}</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-4 font-serif text-lg font-semibold text-goldAccent-300">
              {t('footer.contact')}
            </h3>
            <ul className="space-y-3 text-sm text-sand-200/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-goldAccent-400" />
                <span>{address || t('states.notConfigured')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-goldAccent-400" />
                <span>{hours || t('states.notConfigured')}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-goldAccent-400" />
                <span>{contact?.phone || t('states.notConfigured')}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-goldAccent-400" />
                <span>{contact?.email || t('states.notConfigured')}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-emeraldHeritage-700/80 pt-6 text-xs text-sand-300/75 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {t('brand')}. {t('footer.rights')}
          </p>
          <Link to="/admin/login" className="hover:text-goldAccent-300">
            {t('nav.adminPanel')}
          </Link>
        </div>
      </div>
    </footer>
  );
}
