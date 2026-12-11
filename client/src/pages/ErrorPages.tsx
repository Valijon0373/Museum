import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldAlert, FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  const { t } = useTranslation('common');
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <FileQuestion className="mb-4 h-14 w-14 text-goldAccent-600" />
      <h1 className="font-serif text-4xl font-bold text-emeraldHeritage-800">
        {t('errors.notFoundTitle')}
      </h1>
      <p className="mt-2 max-w-md text-sm text-ink-muted">{t('errors.notFoundDesc')}</p>
      <Button className="mt-6" asChild>
        <Link to="/uz">{t('actions.goHome')}</Link>
      </Button>
    </div>
  );
}

export function ForbiddenPage() {
  const { t } = useTranslation('common');
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <ShieldAlert className="mb-4 h-14 w-14 text-red-700" />
      <h1 className="font-serif text-4xl font-bold text-emeraldHeritage-800">
        {t('errors.forbiddenTitle')}
      </h1>
      <p className="mt-2 max-w-md text-sm text-ink-muted">{t('errors.forbiddenDesc')}</p>
      <Button className="mt-6" asChild>
        <Link to="/uz">{t('actions.goHome')}</Link>
      </Button>
    </div>
  );
}
