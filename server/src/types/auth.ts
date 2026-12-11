export type UserRole =
  | 'super_admin'
  | 'museum_admin'
  | 'journal_editor'
  | 'tourism_manager'
  | 'content_editor';

export const ALL_ROLES: UserRole[] = [
  'super_admin',
  'museum_admin',
  'journal_editor',
  'tourism_manager',
  'content_editor',
];

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  roles: UserRole[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
