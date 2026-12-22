import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Eye, EyeOff, Landmark, Lock } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

const loginSchema = z.object({
  login: z.string().trim().min(2, 'Loginni kiriting'),
  password: z.string().min(6, 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak'),
});

type LoginForm = z.infer<typeof loginSchema>;

export function AdminLoginPage() {
  const { i18n } = useTranslation('admin');
  const t = i18n.getFixedT('uz', 'admin');
  const { login, isAuthenticated } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/admin/dashboard';

  useEffect(() => {
    if (isAuthenticated) navigate(redirectTo, { replace: true });
  }, [isAuthenticated, navigate, redirectTo]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    try {
      await login(values.login, values.password);
      toast.success('Tizimga muvaffaqiyatli kirdingiz');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Kirishda xatolik yuz berdi');
    }
  };

  return (
    <div className="heritage-pattern flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md border-goldAccent-400/40 bg-sand-50 p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-emeraldHeritage-800 text-goldAccent-400">
            <Landmark className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-emeraldHeritage-800">
            {t('loginTitle')}
          </h1>
          <p className="mt-1 text-xs text-ink-muted">{t('loginSubtitle')}</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label className="mb-1 block text-sm font-medium">Login</label>
            <Input
              type="text"
              autoComplete="username"
              placeholder="admin"
              {...register('login')}
            />
            {errors.login && <p className="mt-1 text-xs text-red-700">{errors.login.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">{t('password')}</label>
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="pr-10"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-subtle transition-colors hover:text-emeraldHeritage-800 focus:outline-none"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-red-700">{errors.password.message}</p>
            )}
          </div>
          <Button type="submit" variant="gold" size="lg" className="w-full" disabled={isSubmitting}>
            <Lock className="h-4 w-4" />
            {isSubmitting ? '...' : t('signIn')}
          </Button>
        </form>

        <div className="mt-6 text-center text-xs text-ink-subtle">
          <Link to="/uz" className="hover:text-emeraldHeritage-700 hover:underline">
            ← Asosiy saytga qaytish
          </Link>
        </div>
      </Card>
    </div>
  );
}
