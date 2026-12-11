import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root .env first, then server/.env as override if present
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:4000',
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@localhost:5432/lazgi_avesto_museum',
  pgSsl: process.env.PG_SSL === 'true',
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET || 'dev_only_access_secret_replace_in_production_32ch',
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET || 'dev_only_refresh_secret_replace_in_production_32ch',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  fileSigningSecret:
    process.env.FILE_SIGNING_SECRET || 'dev_only_file_signing_secret_replace_in_prod_32ch',
  uploadDir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || './uploads'),
  maxImageSizeMb: Number(process.env.MAX_IMAGE_SIZE_MB || 10),
  maxPdfSizeMb: Number(process.env.MAX_PDF_SIZE_MB || 25),
  maxSubmissionSizeMb: Number(process.env.MAX_SUBMISSION_SIZE_MB || 20),
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: process.env.SMTP_FROM || '',
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || '',
  telegramAdminChatId: process.env.TELEGRAM_ADMIN_CHAT_ID || '',
} as const;
