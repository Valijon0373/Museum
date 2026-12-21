import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-50 bg-emeraldHeritage-900/40 backdrop-blur-[3px] transition-opacity',
      className
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        'fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl border border-sand-200 bg-white shadow-2xl focus:outline-none',
        className
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Close
        aria-label="Yopish"
        className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-sand-100 text-ink-muted transition hover:bg-sand-200 hover:text-emeraldHeritage-800 focus:outline-none focus:ring-2 focus:ring-goldAccent-500"
      >
        <X className="h-4 w-4" />
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPortal>
));
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('border-b border-sand-200/80 bg-white px-6 py-5 pr-16', className)}
    {...props}
  />
);
DialogHeader.displayName = 'DialogHeader';

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn('text-xl font-bold tracking-tight text-emeraldHeritage-900', className)}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('mt-0.5 text-xs text-ink-muted', className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export function AdminModal({
  open,
  onOpenChange,
  title,
  description,
  showRequiredHint = true,
  icon,
  children,
  footer,
  onSave,
  saveLabel = 'Saqlash',
  cancelLabel = 'Bekor qilish',
  isSaving = false,
  saveDisabled = false,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  showRequiredHint?: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onSave?: () => void;
  saveLabel?: string;
  cancelLabel?: string;
  isSaving?: boolean;
  saveDisabled?: boolean;
  className?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={className}>
        <DialogHeader>
          <div className="flex items-center gap-3.5">
            {icon && (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emeraldHeritage-200/80 bg-emeraldHeritage-50 text-emeraldHeritage-700 shadow-sm">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <DialogTitle>{title}</DialogTitle>
              {description ? (
                <DialogDescription>{description}</DialogDescription>
              ) : showRequiredHint ? (
                <DialogDescription>
                  Barcha kerakli maydonlarni to‘ldiring (
                  <span className="font-semibold text-red-600">*</span> majburiy maydonlar)
                </DialogDescription>
              ) : (
                <DialogDescription className="sr-only">{title}</DialogDescription>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {(footer || onSave) && (
          <div className="flex items-center justify-end gap-3 border-t border-sand-200/80 bg-white px-6 py-4">
            {footer ?? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  className="rounded-xl px-5 font-medium text-ink-muted hover:bg-sand-100 hover:text-ink"
                  onClick={() => onOpenChange(false)}
                >
                  {cancelLabel}
                </Button>
                <Button
                  type="button"
                  disabled={isSaving || saveDisabled}
                  onClick={onSave}
                  className="rounded-xl bg-emeraldHeritage-700 px-6 py-2.5 font-semibold text-white shadow-sm hover:bg-emeraldHeritage-800"
                >
                  <Check className="h-4 w-4" />
                  {isSaving ? 'Saqlanmoqda...' : saveLabel}
                </Button>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export {
  Dialog,
  DialogTrigger,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
};
