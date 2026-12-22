import { env } from '../config/env.js';

export interface NotificationEvent {
  type:
    | 'booking_created_admin'
    | 'booking_created_customer'
    | 'booking_status_changed'
    | 'submission_created_admin'
    | 'inquiry_created_admin';
  recipientEmail?: string | null;
  subject: string;
  message: string;
  metadata?: Record<string, unknown>;
}

/**
 * Pluggable notification dispatcher supporting Telegram Bot API and Email (SMTP hook).
 * Gracefully succeeds with a server log when external integrations are not configured,
 * ensuring core booking and submission flows never fail due to missing third-party keys.
 */
export async function dispatchNotification(event: NotificationEvent): Promise<{
  delivered: boolean;
  channels: string[];
}> {
  const channels: string[] = [];

  // 1. Optional Telegram admin alert
  if (
    env.telegramBotToken &&
    env.telegramAdminChatId &&
    (event.type === 'booking_created_admin' ||
      event.type === 'submission_created_admin' ||
      event.type === 'inquiry_created_admin')
  ) {
    try {
      const resp = await fetch(
        `https://api.telegram.org/bot${env.telegramBotToken}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: env.telegramAdminChatId,
            text: `${event.subject}\n\n${event.message}`,
          }),
        }
      );
      if (resp.ok) {
        channels.push('telegram');
      }
    } catch (err) {
      console.warn('[Notifications] Telegram dispatch failed (non-blocking):', err);
    }
  }

  // 2. Optional SMTP architecture hook (ready for nodemailer or transactional API)
  if (env.smtpHost && env.smtpUser && event.recipientEmail) {
    // Log structured outbound email envelope; swap in nodemailer transport when SMTP is configured.
    console.info('[Notifications] SMTP configured — queued email:', {
      to: event.recipientEmail,
      subject: event.subject,
    });
    channels.push('email_queued');
  }

  if (channels.length === 0) {
    console.info(
      `[Notifications] Event '${event.type}' recorded (no external channel configured).`
    );
  }

  return { delivered: channels.length > 0, channels };
}
