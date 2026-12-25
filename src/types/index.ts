export const GRADE_LEVELS = ['ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6'] as const;
export type GradeLevel = (typeof GRADE_LEVELS)[number];

export const MATERIAL_TYPES = ['ใบงาน', 'สรุปเนื้อหา', 'แบบฝึกหัด', 'เฉลย'] as const;
export type MaterialType = (typeof MATERIAL_TYPES)[number];

export interface MathDocument {
  id: string;
  title: string;
  description: string;
  grade: string;
  topic: string;
  material_type: string;
  tags: string[];
  pdf_url: string;
  pdf_path: string;
  thumbnail_url: string | null;
  thumbnail_path: string | null;
  file_size: number;
  page_count: number;
  view_count: number;
  download_count: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export type CategoryKind = 'grade' | 'material_type';

export interface LibraryCategory {
  id: string;
  kind: CategoryKind;
  name: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type ReportStatus = 'pending' | 'resolved';

export interface ErrorReport {
  id: string;
  document_id: string;
  document_title?: string;
  page_number: number | null;
  description: string;
  reporter_name: string;
  status: ReportStatus;
  admin_note: string;
  created_at: string;
  resolved_at: string | null;
}

export interface CustomFormula {
  id: string;
  category: string;
  label: string;
  latex: string;
  created_by: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface WebsiteIssueReport {
  id: string;
  user_id: string;
  reporter_email: string;
  reporter_name: string;
  title: string;
  description: string;
  page_url: string;
  status: ReportStatus;
  admin_note: string;
  created_at: string;
  resolved_at: string | null;
}

export type UserRole = 'user' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  role: UserRole;
}

export type AdminUser = UserProfile;

export interface DocumentUploadInput {
  title: string;
  description: string;
  grade: string;
  topic: string;
  material_type: string;
  tags: string[];
  pdfFile: File;
  customThumbnailFile?: File | null;
  is_published?: boolean;
}
