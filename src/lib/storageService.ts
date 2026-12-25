import { isSupabaseConfigured, supabase } from './supabase';
import { extractPdfMetadataAndThumbnail } from './pdfUtils';
import { createSamplePdfBlob } from './samplePdf';
import type {
  AdminUser,
  CustomFormula,
  DocumentUploadInput,
  ErrorReport,
  LibraryCategory,
  MathDocument,
  ReportStatus,
  UserProfile,
  UserRole,
  WebsiteIssueReport,
} from '../types';

const DEMO_DOCS_KEY = 'math_library_demo_docs_v1';
const DEMO_REPORTS_KEY = 'math_library_demo_reports_v1';
const DEMO_AUTH_KEY = 'math_library_demo_admin_v1';
const DEMO_CATEGORIES_KEY = 'math_library_demo_categories_v1';
const DEMO_FORMULAS_KEY = 'math_library_demo_custom_formulas_v1';
const DEMO_WEBSITE_ISSUES_KEY = 'math_library_demo_website_issues_v1';
const DEMO_IDB_NAME = 'math_library_demo_blobs_v1';
const DEMO_IDB_STORE = 'blobs';

// ---------------- IndexedDB helper for Demo Mode Blobs ----------------
function openDemoIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DEMO_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(DEMO_IDB_STORE)) {
        req.result.createObjectStore(DEMO_IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveDemoBlob(key: string, blob: Blob): Promise<void> {
  const db = await openDemoIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DEMO_IDB_STORE, 'readwrite');
    tx.objectStore(DEMO_IDB_STORE).put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getDemoBlob(key: string): Promise<Blob | null> {
  const db = await openDemoIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DEMO_IDB_STORE, 'readonly');
    const req = tx.objectStore(DEMO_IDB_STORE).get(key);
    req.onsuccess = () => resolve((req.result as Blob) || null);
    req.onerror = () => reject(req.error);
  });
}

async function deleteDemoBlob(key: string): Promise<void> {
  const db = await openDemoIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DEMO_IDB_STORE, 'readwrite');
    tx.objectStore(DEMO_IDB_STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ---------------- Demo Seed Data ----------------
const blobUrlCache = new Map<string, string>();

async function ensureDemoSeeded(): Promise<void> {
  if (localStorage.getItem(DEMO_DOCS_KEY)) return;

  const now = new Date().toISOString();
  const seeds: Array<{
    doc: Omit<MathDocument, 'pdf_url' | 'thumbnail_url' | 'file_size' | 'page_count'>;
    pdfArgs: [string, string, string[], string[]];
  }> = [
    {
      doc: {
        id: 'demo-doc-1',
        title: 'ใบงานที่ 1: สมการเชิงเส้นตัวแปรเดียว',
        description: 'ปูพื้นฐานการแก้สมการเชิงเส้น พร้อมตัวอย่างวิธีทำทีละขั้นตอนและโจทย์ฝึกหัด 10 ข้อ',
        grade: 'ม.1',
        topic: 'สมการเชิงเส้น',
        material_type: 'ใบงาน',
        tags: ['สมการ', 'พื้นฐาน', 'เทอม 2'],
        pdf_path: 'demo/demo-doc-1.pdf',
        thumbnail_path: null,
        view_count: 142,
        download_count: 68,
        is_published: true,
        created_at: now,
        updated_at: now,
      },
      pdfArgs: [
        'Linear Equations (Grade 7 / M.1)',
        'Worksheet 1: Solving ax + b = c',
        ['ax + b = 0  =>  x = -b / a', 'a(x + b) = c  =>  ax + ab = c', 'Check solution by substituting x back'],
        ['Solve: 3x + 5 = 20', 'Solve: 2(x - 4) = 10', 'Solve: 5x - 3 = 2x + 9'],
      ],
    },
    {
      doc: {
        id: 'demo-doc-2',
        title: 'สรุปเนื้อหา: ทฤษฎีบทพีทาโกรัสและพื้นที่เรขาคณิต',
        description: 'สรุปสูตรสำคัญเรื่องสามเหลี่ยมมุมฉาก อัตราส่วนสามเหลี่ยมคล้าย และพื้นที่รูปเรขาคณิต',
        grade: 'ม.2',
        topic: 'ทฤษฎีบทพีทาโกรัส',
        material_type: 'สรุปเนื้อหา',
        tags: ['เรขาคณิต', 'พีทาโกรัส', 'สูตรลัด'],
        pdf_path: 'demo/demo-doc-2.pdf',
        thumbnail_path: null,
        view_count: 215,
        download_count: 112,
        is_published: true,
        created_at: new Date(Date.now() - 86400000).toISOString(),
        updated_at: new Date(Date.now() - 86400000).toISOString(),
      },
      pdfArgs: [
        'Pythagorean Theorem (M.2)',
        'Summary Sheet: Right Triangles & Geometry',
        ['c^2 = a^2 + b^2', 'Common triples: (3,4,5), (5,12,13), (8,15,17)', 'Area of triangle = 1/2 * base * height'],
        ['Find c when a = 6, b = 8', 'Find b when a = 5, c = 13', 'Check if 7, 24, 25 forms a right triangle'],
      ],
    },
    {
      doc: {
        id: 'demo-doc-3',
        title: 'แบบฝึกหัด: ฟังก์ชันตรีโกณมิติและการประยุกต์',
        description: 'โจทย์ฝึกทักษะเรื่องเอกลักษณ์ตรีโกณมิติ มุมก้ม-มุมเงย และกฎของไซน์-โคไซน์',
        grade: 'ม.5',
        topic: 'ฟังก์ชันตรีโกณมิติ',
        material_type: 'แบบฝึกหัด',
        tags: ['ตรีโกณมิติ', 'sin cos tan', 'เตรียมสอบ'],
        pdf_path: 'demo/demo-doc-3.pdf',
        thumbnail_path: null,
        view_count: 98,
        download_count: 45,
        is_published: true,
        created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
        updated_at: new Date(Date.now() - 2 * 86400000).toISOString(),
      },
      pdfArgs: [
        'Trigonometric Functions (M.5)',
        'Practice Set: Identities & Sine/Cosine Laws',
        ['sin^2(x) + cos^2(x) = 1', 'sin(A + B) = sinA cosB + cosA sinB', 'a / sinA = b / sinB = c / sinC'],
        ['Simplify (1 - cos^2 x) / sin x', 'Find sin(75 deg) using sin(45 + 30)', 'Solve sin(x) = 1/2 for 0 <= x <= 2pi'],
      ],
    },
    {
      doc: {
        id: 'demo-doc-4',
        title: 'เฉลยละเอียด: แคลคูลัสเบื้องต้น (ลิมิตและอนุพันธ์)',
        description: 'เฉลยแบบฝึกหัดท้ายบทพร้อมแนวคิดและข้อควรระวังในการหาอนุพันธ์ของฟังก์ชันพหุนาม',
        grade: 'ม.6',
        topic: 'แคลคูลัสเบื้องต้น',
        material_type: 'เฉลย',
        tags: ['แคลคูลัส', 'อนุพันธ์', 'A-Level'],
        pdf_path: 'demo/demo-doc-4.pdf',
        thumbnail_path: null,
        view_count: 310,
        download_count: 194,
        is_published: true,
        created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
        updated_at: new Date(Date.now() - 3 * 86400000).toISOString(),
      },
      pdfArgs: [
        'Introductory Calculus Solutions (M.6)',
        'Detailed Solutions: Limits & Derivatives',
        ['d/dx (x^n) = n * x^(n-1)', 'Product rule: (fg)\' = f\'g + fg\'', 'Chain rule: d/dx f(g(x)) = f\'(g(x)) * g\'(x)'],
        ['Find d/dx (3x^4 - 2x^2 + 7)', 'Find slope of y = x^2 at x = 3', 'Evaluate lim(x->2) (x^2 - 4)/(x - 2)'],
      ],
    },
  ];

  const docs: MathDocument[] = [];
  for (const item of seeds) {
    const pdfBlob = createSamplePdfBlob(...item.pdfArgs);
    await saveDemoBlob(item.doc.pdf_path, pdfBlob);

    let thumbPath: string | null = null;
    let pageCount = 2;
    try {
      const meta = await extractPdfMetadataAndThumbnail(pdfBlob);
      pageCount = meta.pageCount;
      if (meta.thumbnailBlob) {
        thumbPath = `demo/${item.doc.id}.webp`;
        await saveDemoBlob(thumbPath, meta.thumbnailBlob);
      }
    } catch {
      // Ignore if canvas/worker unavailable
    }

    docs.push({
      ...item.doc,
      pdf_url: '',
      thumbnail_url: null,
      thumbnail_path: thumbPath,
      file_size: pdfBlob.size,
      page_count: pageCount,
    });
  }

  localStorage.setItem(DEMO_DOCS_KEY, JSON.stringify(docs));

  const sampleReports: ErrorReport[] = [
    {
      id: 'demo-report-1',
      document_id: 'demo-doc-1',
      document_title: 'ใบงานที่ 1: สมการเชิงเส้นตัวแปรเดียว',
      page_number: 2,
      description: 'ข้อที่ 2 โจทย์พิมพ์เครื่องหมาย + เป็น - หรือเปล่าครับ ลองตรวจคำตอบแล้วไม่ตรง',
      reporter_name: 'น้องต้นกล้า ม.1/2',
      status: 'pending',
      admin_note: '',
      created_at: new Date(Date.now() - 3600000).toISOString(),
      resolved_at: null,
    },
  ];
  localStorage.setItem(DEMO_REPORTS_KEY, JSON.stringify(sampleReports));
}

async function resolveDemoDocumentUrls(doc: MathDocument): Promise<MathDocument> {
  let pdfUrl = blobUrlCache.get(doc.pdf_path) || '';
  if (!pdfUrl) {
    const blob = await getDemoBlob(doc.pdf_path);
    if (blob) {
      pdfUrl = URL.createObjectURL(blob);
      blobUrlCache.set(doc.pdf_path, pdfUrl);
    }
  }

  let thumbUrl: string | null = null;
  if (doc.thumbnail_path) {
    thumbUrl = blobUrlCache.get(doc.thumbnail_path) || null;
    if (!thumbUrl) {
      const tBlob = await getDemoBlob(doc.thumbnail_path);
      if (tBlob) {
        thumbUrl = URL.createObjectURL(tBlob);
        blobUrlCache.set(doc.thumbnail_path, thumbUrl);
      }
    }
  }

  return {
    ...doc,
    pdf_url: pdfUrl,
    thumbnail_url: thumbUrl,
  };
}

// ---------------- Public API ----------------

async function ensureDemoCategories(): Promise<LibraryCategory[]> {
  const existing = localStorage.getItem(DEMO_CATEGORIES_KEY);
  if (existing) return JSON.parse(existing) as LibraryCategory[];

  const now = new Date().toISOString();
  const categories: LibraryCategory[] = [
    ...['ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6'].map((name, index) => ({
      id: `demo-grade-${index + 1}`,
      kind: 'grade' as const,
      name,
      sort_order: index,
      is_active: true,
      created_at: now,
      updated_at: now,
    })),
    ...['ใบงาน', 'สรุปเนื้อหา', 'แบบฝึกหัด', 'เฉลย'].map((name, index) => ({
      id: `demo-material-${index + 1}`,
      kind: 'material_type' as const,
      name,
      sort_order: index,
      is_active: true,
      created_at: now,
      updated_at: now,
    })),
  ];
  localStorage.setItem(DEMO_CATEGORIES_KEY, JSON.stringify(categories));
  return categories;
}

export async function getLibraryCategories(kind?: 'grade' | 'material_type'): Promise<LibraryCategory[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('library_categories')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });
    if (kind) query = query.eq('kind', kind);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as LibraryCategory[];
  }

  const categories = await ensureDemoCategories();
  return categories
    .filter((category) => !kind || category.kind === kind)
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, 'th'));
}

export async function saveLibraryCategory(input: {
  id?: string;
  kind: 'grade' | 'material_type';
  name: string;
  sort_order: number;
  is_active: boolean;
}): Promise<LibraryCategory> {
  if (isSupabaseConfigured && supabase) {
    const payload = {
      kind: input.kind,
      name: input.name,
      sort_order: input.sort_order,
      is_active: input.is_active,
    };
    const query = input.id
      ? supabase.from('library_categories').update(payload).eq('id', input.id)
      : supabase.from('library_categories').insert(payload);
    const { data, error } = await query.select().single();
    if (error) throw error;
    return data as LibraryCategory;
  }

  const categories = await ensureDemoCategories();
  const now = new Date().toISOString();
  if (input.id) {
    const index = categories.findIndex((category) => category.id === input.id);
    if (index === -1) throw new Error('ไม่พบหมวดหมู่');
    categories[index] = { ...categories[index], ...input, updated_at: now };
  } else {
    categories.push({
      id: `demo-category-${Date.now()}`,
      kind: input.kind,
      name: input.name,
      sort_order: input.sort_order,
      is_active: input.is_active,
      created_at: now,
      updated_at: now,
    });
  }
  localStorage.setItem(DEMO_CATEGORIES_KEY, JSON.stringify(categories));
  return categories.find((category) => category.id === input.id)
    || categories[categories.length - 1];
}

export async function deleteLibraryCategory(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('library_categories').delete().eq('id', id);
    if (error) throw error;
    return;
  }

  const categories = await ensureDemoCategories();
  localStorage.setItem(
    DEMO_CATEGORIES_KEY,
    JSON.stringify(categories.filter((category) => category.id !== id))
  );
}

export async function getDocuments(includeUnpublished = false): Promise<MathDocument[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('documents')
      .select('*')
      .order('created_at', { ascending: false });

    if (!includeUnpublished) {
      query = query.eq('is_published', true);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as MathDocument[];
  }

  await ensureDemoSeeded();
  const raw = localStorage.getItem(DEMO_DOCS_KEY);
  const docs: MathDocument[] = raw ? JSON.parse(raw) : [];
  const filtered = includeUnpublished ? docs : docs.filter((d) => d.is_published);
  return Promise.all(filtered.map(resolveDemoDocumentUrls));
}

export async function getDocumentById(id: string): Promise<MathDocument | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data as MathDocument | null;
  }

  await ensureDemoSeeded();
  const raw = localStorage.getItem(DEMO_DOCS_KEY);
  const docs: MathDocument[] = raw ? JSON.parse(raw) : [];
  const found = docs.find((d) => d.id === id);
  return found ? resolveDemoDocumentUrls(found) : null;
}

export async function uploadDocument(input: DocumentUploadInput): Promise<MathDocument> {
  let pageCount = 0;
  let thumbnailBlob: Blob | null = null;
  try {
    const meta = await extractPdfMetadataAndThumbnail(input.pdfFile);
    pageCount = meta.pageCount;
    thumbnailBlob = meta.thumbnailBlob;
  } catch (err) {
    console.warn('PDF metadata extraction failed, continuing upload:', err);
  }
  const thumbToSave: Blob | null = input.customThumbnailFile || thumbnailBlob;

  if (isSupabaseConfigured && supabase) {
    const id = crypto.randomUUID();
    const safeName =
      input.pdfFile.name
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_+\.pdf$/i, 'document.pdf') || 'document.pdf';
    const pdfPath = `${id}/${Date.now()}_${safeName}`;

    const { error: pdfUploadErr } = await supabase.storage
      .from('math-pdfs')
      .upload(pdfPath, input.pdfFile, { contentType: 'application/pdf', upsert: false });
    if (pdfUploadErr) throw pdfUploadErr;

    const { data: pdfPublic } = supabase.storage.from('math-pdfs').getPublicUrl(pdfPath);

    let thumbUrl: string | null = null;
    let thumbPath: string | null = null;

    if (thumbToSave) {
      const ext = input.customThumbnailFile
        ? input.customThumbnailFile.name.split('.').pop() || 'png'
        : 'webp';
      thumbPath = `${id}/thumb_${Date.now()}.${ext}`;
      const { error: thumbErr } = await supabase.storage
        .from('math-thumbnails')
        .upload(thumbPath, thumbToSave, {
          contentType: input.customThumbnailFile?.type || 'image/webp',
          upsert: false,
        });
      if (!thumbErr) {
        const { data: thumbPublic } = supabase.storage.from('math-thumbnails').getPublicUrl(thumbPath);
        thumbUrl = thumbPublic.publicUrl;
      }
    }

    const { data, error } = await supabase
      .from('documents')
      .insert({
        id,
        title: input.title,
        description: input.description,
        grade: input.grade,
        topic: input.topic,
        material_type: input.material_type,
        tags: input.tags,
        pdf_url: pdfPublic.publicUrl,
        pdf_path: pdfPath,
        thumbnail_url: thumbUrl,
        thumbnail_path: thumbPath,
        file_size: input.pdfFile.size,
        page_count: pageCount,
        is_published: input.is_published ?? true,
      })
      .select()
      .single();

    if (error) throw error;
    return data as MathDocument;
  }

  // Demo Mode
  await ensureDemoSeeded();
  const id = `doc-${Date.now()}`;
  const pdfPath = `demo/${id}.pdf`;
  await saveDemoBlob(pdfPath, input.pdfFile);

  let thumbPath: string | null = null;
  if (thumbToSave) {
    thumbPath = `demo/${id}-thumb.webp`;
    await saveDemoBlob(thumbPath, thumbToSave);
  }

  const now = new Date().toISOString();
  const newDoc: MathDocument = {
    id,
    title: input.title,
    description: input.description,
    grade: input.grade,
    topic: input.topic,
    material_type: input.material_type,
    tags: input.tags,
    pdf_url: '',
    pdf_path: pdfPath,
    thumbnail_url: null,
    thumbnail_path: thumbPath,
    file_size: input.pdfFile.size,
    page_count: pageCount,
    view_count: 0,
    download_count: 0,
    is_published: input.is_published ?? true,
    created_at: now,
    updated_at: now,
  };

  const raw = localStorage.getItem(DEMO_DOCS_KEY);
  const docs: MathDocument[] = raw ? JSON.parse(raw) : [];
  docs.unshift(newDoc);
  localStorage.setItem(DEMO_DOCS_KEY, JSON.stringify(docs));

  return resolveDemoDocumentUrls(newDoc);
}

export async function replaceDocumentPdf(
  docId: string,
  newPdfFile: File,
  customThumbnailFile?: File | null
): Promise<MathDocument> {
  const existing = await getDocumentById(docId);
  if (!existing) throw new Error('ไม่พบเอกสารที่ต้องการอัปเดต');

  const { pageCount, thumbnailBlob } = await extractPdfMetadataAndThumbnail(newPdfFile);
  const thumbToSave: Blob | null = customThumbnailFile || thumbnailBlob;

  if (isSupabaseConfigured && supabase) {
    const newPdfPath = `${docId}/${Date.now()}_${newPdfFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const { error: uploadErr } = await supabase.storage
      .from('math-pdfs')
      .upload(newPdfPath, newPdfFile, { contentType: 'application/pdf', upsert: false });
    if (uploadErr) throw uploadErr;

    if (existing.pdf_path) {
      await supabase.storage.from('math-pdfs').remove([existing.pdf_path]);
    }

    const { data: pdfPublic } = supabase.storage.from('math-pdfs').getPublicUrl(newPdfPath);

    let thumbUrl = existing.thumbnail_url;
    let thumbPath = existing.thumbnail_path;

    if (thumbToSave) {
      const ext = customThumbnailFile
        ? customThumbnailFile.name.split('.').pop() || 'png'
        : 'webp';
      const newThumbPath = `${docId}/thumb_${Date.now()}.${ext}`;
      const { error: thumbErr } = await supabase.storage
        .from('math-thumbnails')
        .upload(newThumbPath, thumbToSave, {
          contentType: customThumbnailFile?.type || 'image/webp',
          upsert: false,
        });
      if (!thumbErr) {
        if (existing.thumbnail_path) {
          await supabase.storage.from('math-thumbnails').remove([existing.thumbnail_path]);
        }
        const { data: thumbPublic } = supabase.storage.from('math-thumbnails').getPublicUrl(newThumbPath);
        thumbUrl = thumbPublic.publicUrl;
        thumbPath = newThumbPath;
      }
    }

    const { data, error } = await supabase
      .from('documents')
      .update({
        pdf_url: pdfPublic.publicUrl,
        pdf_path: newPdfPath,
        thumbnail_url: thumbUrl,
        thumbnail_path: thumbPath,
        file_size: newPdfFile.size,
        page_count: pageCount,
      })
      .eq('id', docId)
      .select()
      .single();

    if (error) throw error;
    return data as MathDocument;
  }

  // Demo Mode
  const newPdfPath = `demo/${docId}-${Date.now()}.pdf`;
  await saveDemoBlob(newPdfPath, newPdfFile);
  if (existing.pdf_path) {
    blobUrlCache.delete(existing.pdf_path);
    await deleteDemoBlob(existing.pdf_path).catch(() => {});
  }

  let thumbPath = existing.thumbnail_path;
  if (thumbToSave) {
    const newThumbPath = `demo/${docId}-thumb-${Date.now()}.webp`;
    await saveDemoBlob(newThumbPath, thumbToSave);
    if (existing.thumbnail_path) {
      blobUrlCache.delete(existing.thumbnail_path);
      await deleteDemoBlob(existing.thumbnail_path).catch(() => {});
    }
    thumbPath = newThumbPath;
  }

  const raw = localStorage.getItem(DEMO_DOCS_KEY);
  const docs: MathDocument[] = raw ? JSON.parse(raw) : [];
  const idx = docs.findIndex((d) => d.id === docId);
  if (idx === -1) throw new Error('Document not found');

  docs[idx] = {
    ...docs[idx],
    pdf_path: newPdfPath,
    thumbnail_path: thumbPath,
    file_size: newPdfFile.size,
    page_count: pageCount,
    updated_at: new Date().toISOString(),
  };
  localStorage.setItem(DEMO_DOCS_KEY, JSON.stringify(docs));

  return resolveDemoDocumentUrls(docs[idx]);
}

export async function updateDocumentMetadata(
  docId: string,
  updates: Partial<Pick<MathDocument, 'title' | 'description' | 'grade' | 'topic' | 'material_type' | 'tags' | 'is_published'>>
): Promise<MathDocument> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('documents')
      .update(updates)
      .eq('id', docId)
      .select()
      .single();
    if (error) throw error;
    return data as MathDocument;
  }

  const raw = localStorage.getItem(DEMO_DOCS_KEY);
  const docs: MathDocument[] = raw ? JSON.parse(raw) : [];
  const idx = docs.findIndex((d) => d.id === docId);
  if (idx === -1) throw new Error('Document not found');
  docs[idx] = { ...docs[idx], ...updates, updated_at: new Date().toISOString() };
  localStorage.setItem(DEMO_DOCS_KEY, JSON.stringify(docs));
  return resolveDemoDocumentUrls(docs[idx]);
}

export async function deleteDocument(doc: MathDocument): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    if (doc.pdf_path) {
      await supabase.storage.from('math-pdfs').remove([doc.pdf_path]);
    }
    if (doc.thumbnail_path) {
      await supabase.storage.from('math-thumbnails').remove([doc.thumbnail_path]);
    }
    const { error } = await supabase.from('documents').delete().eq('id', doc.id);
    if (error) throw error;
    return;
  }

  if (doc.pdf_path) {
    blobUrlCache.delete(doc.pdf_path);
    await deleteDemoBlob(doc.pdf_path).catch(() => {});
  }
  if (doc.thumbnail_path) {
    blobUrlCache.delete(doc.thumbnail_path);
    await deleteDemoBlob(doc.thumbnail_path).catch(() => {});
  }

  const raw = localStorage.getItem(DEMO_DOCS_KEY);
  const docs: MathDocument[] = raw ? JSON.parse(raw) : [];
  localStorage.setItem(DEMO_DOCS_KEY, JSON.stringify(docs.filter((d) => d.id !== doc.id)));

  const rRaw = localStorage.getItem(DEMO_REPORTS_KEY);
  const reports: ErrorReport[] = rRaw ? JSON.parse(rRaw) : [];
  localStorage.setItem(
    DEMO_REPORTS_KEY,
    JSON.stringify(reports.filter((r) => r.document_id !== doc.id))
  );
}

export async function incrementViewCount(docId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.rpc('increment_document_view', { doc_id: docId });
    return;
  }

  const raw = localStorage.getItem(DEMO_DOCS_KEY);
  const docs: MathDocument[] = raw ? JSON.parse(raw) : [];
  const idx = docs.findIndex((d) => d.id === docId);
  if (idx !== -1) {
    docs[idx].view_count += 1;
    localStorage.setItem(DEMO_DOCS_KEY, JSON.stringify(docs));
  }
}

export async function incrementDownloadCount(docId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.rpc('increment_document_download', { doc_id: docId });
    return;
  }

  const raw = localStorage.getItem(DEMO_DOCS_KEY);
  const docs: MathDocument[] = raw ? JSON.parse(raw) : [];
  const idx = docs.findIndex((d) => d.id === docId);
  if (idx !== -1) {
    docs[idx].download_count += 1;
    localStorage.setItem(DEMO_DOCS_KEY, JSON.stringify(docs));
  }
}

// ---------------- Custom Formulas ----------------

export async function getCustomFormulas(includeUnpublished = false): Promise<CustomFormula[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('math_formulas')
      .select('*')
      .order('category', { ascending: true })
      .order('created_at', { ascending: false });
    if (!includeUnpublished) query = query.eq('is_published', true);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as CustomFormula[];
  }

  const raw = localStorage.getItem(DEMO_FORMULAS_KEY);
  const formulas: CustomFormula[] = raw ? JSON.parse(raw) : [];
  return formulas
    .filter((formula) => includeUnpublished || formula.is_published)
    .sort((a, b) => a.category.localeCompare(b.category, 'th'));
}

export async function saveCustomFormula(input: {
  id?: string;
  category: string;
  label: string;
  latex: string;
  created_by: string;
  is_published: boolean;
}): Promise<CustomFormula> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured && supabase) {
    const payload = {
      category: input.category,
      label: input.label,
      latex: input.latex,
      is_published: input.is_published,
    };
    const query = input.id
      ? supabase.from('math_formulas').update(payload).eq('id', input.id)
      : supabase.from('math_formulas').insert({ ...payload, created_by: input.created_by });
    const { data, error } = await query.select().single();
    if (error) throw error;
    return data as CustomFormula;
  }

  const raw = localStorage.getItem(DEMO_FORMULAS_KEY);
  const formulas: CustomFormula[] = raw ? JSON.parse(raw) : [];
  if (input.id) {
    const index = formulas.findIndex((formula) => formula.id === input.id);
    if (index === -1) throw new Error('ไม่พบสูตรที่ต้องการแก้ไข');
    formulas[index] = {
      ...formulas[index],
      category: input.category,
      label: input.label,
      latex: input.latex,
      is_published: input.is_published,
      updated_at: now,
    };
    localStorage.setItem(DEMO_FORMULAS_KEY, JSON.stringify(formulas));
    return formulas[index];
  }

  const formula: CustomFormula = {
    id: `demo-formula-${Date.now()}`,
    category: input.category,
    label: input.label,
    latex: input.latex,
    created_by: input.created_by,
    is_published: input.is_published,
    created_at: now,
    updated_at: now,
  };
  formulas.unshift(formula);
  localStorage.setItem(DEMO_FORMULAS_KEY, JSON.stringify(formulas));
  return formula;
}

export async function deleteCustomFormula(formulaId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('math_formulas').delete().eq('id', formulaId);
    if (error) throw error;
    return;
  }

  const raw = localStorage.getItem(DEMO_FORMULAS_KEY);
  const formulas: CustomFormula[] = raw ? JSON.parse(raw) : [];
  if (!formulas.some((formula) => formula.id === formulaId)) {
    throw new Error('ไม่พบสูตรที่ต้องการลบ');
  }
  localStorage.setItem(
    DEMO_FORMULAS_KEY,
    JSON.stringify(formulas.filter((formula) => formula.id !== formulaId))
  );
}

// ---------------- Website Issue Reports ----------------

export async function submitWebsiteIssueReport(input: {
  user_id: string;
  reporter_email: string;
  reporter_name: string;
  title: string;
  description: string;
  page_url: string;
}): Promise<void> {
  const report = {
    user_id: input.user_id,
    reporter_email: input.reporter_email,
    reporter_name: input.reporter_name,
    title: input.title,
    description: input.description,
    page_url: input.page_url,
  };

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('website_issue_reports').insert(report);
    if (error) throw error;
    return;
  }

  const raw = localStorage.getItem(DEMO_WEBSITE_ISSUES_KEY);
  const reports: WebsiteIssueReport[] = raw ? JSON.parse(raw) : [];
  reports.unshift({
    id: `demo-website-issue-${Date.now()}`,
    ...report,
    status: 'pending',
    admin_note: '',
    created_at: new Date().toISOString(),
    resolved_at: null,
  });
  localStorage.setItem(DEMO_WEBSITE_ISSUES_KEY, JSON.stringify(reports));
}

export async function getWebsiteIssueReports(): Promise<WebsiteIssueReport[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('website_issue_reports')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []) as WebsiteIssueReport[];
  }

  const raw = localStorage.getItem(DEMO_WEBSITE_ISSUES_KEY);
  const reports: WebsiteIssueReport[] = raw ? JSON.parse(raw) : [];
  return reports.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function updateWebsiteIssueReportStatus(
  reportId: string,
  status: ReportStatus
): Promise<void> {
  const resolvedAt = status === 'resolved' ? new Date().toISOString() : null;
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('website_issue_reports')
      .update({ status, resolved_at: resolvedAt })
      .eq('id', reportId);
    if (error) throw error;
    return;
  }

  const raw = localStorage.getItem(DEMO_WEBSITE_ISSUES_KEY);
  const reports: WebsiteIssueReport[] = raw ? JSON.parse(raw) : [];
  const index = reports.findIndex((report) => report.id === reportId);
  if (index === -1) throw new Error('ไม่พบรายงานปัญหาเว็บไซต์');
  reports[index] = { ...reports[index], status, resolved_at: resolvedAt };
  localStorage.setItem(DEMO_WEBSITE_ISSUES_KEY, JSON.stringify(reports));
}

export async function deleteWebsiteIssueReport(reportId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('website_issue_reports')
      .delete()
      .eq('id', reportId);
    if (error) throw error;
    return;
  }

  const raw = localStorage.getItem(DEMO_WEBSITE_ISSUES_KEY);
  const reports: WebsiteIssueReport[] = raw ? JSON.parse(raw) : [];
  if (!reports.some((report) => report.id === reportId)) {
    throw new Error('ไม่พบรายงานปัญหาเว็บไซต์');
  }
  localStorage.setItem(
    DEMO_WEBSITE_ISSUES_KEY,
    JSON.stringify(reports.filter((report) => report.id !== reportId))
  );
}

// ---------------- Error Reports ----------------

export async function submitErrorReport(input: {
  document_id: string;
  document_title?: string;
  page_number: number | null;
  description: string;
  reporter_name: string;
}): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('error_reports').insert({
      document_id: input.document_id,
      page_number: input.page_number,
      description: input.description,
      reporter_name: input.reporter_name,
    });
    if (error) throw error;
    return;
  }

  await ensureDemoSeeded();
  const raw = localStorage.getItem(DEMO_REPORTS_KEY);
  const reports: ErrorReport[] = raw ? JSON.parse(raw) : [];
  const newReport: ErrorReport = {
    id: `rep-${Date.now()}`,
    document_id: input.document_id,
    document_title: input.document_title,
    page_number: input.page_number,
    description: input.description,
    reporter_name: input.reporter_name,
    status: 'pending',
    admin_note: '',
    created_at: new Date().toISOString(),
    resolved_at: null,
  };
  reports.unshift(newReport);
  localStorage.setItem(DEMO_REPORTS_KEY, JSON.stringify(reports));
}

export async function getErrorReports(): Promise<ErrorReport[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('error_reports')
      .select('*, documents(title)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map((row: Record<string, unknown>) => ({
      ...(row as unknown as ErrorReport),
      document_title:
        (row.documents as { title?: string } | null)?.title || 'เอกสารที่ถูกลบแล้ว',
    }));
  }

  await ensureDemoSeeded();
  const raw = localStorage.getItem(DEMO_REPORTS_KEY);
  const reports: ErrorReport[] = raw ? JSON.parse(raw) : [];
  const docsRaw = localStorage.getItem(DEMO_DOCS_KEY);
  const docs: MathDocument[] = docsRaw ? JSON.parse(docsRaw) : [];

  return reports.map((r) => ({
    ...r,
    document_title:
      docs.find((d) => d.id === r.document_id)?.title || r.document_title || 'เอกสารไม่ทราบชื่อ',
  }));
}

export async function updateErrorReportStatus(
  reportId: string,
  status: ReportStatus,
  adminNote = ''
): Promise<void> {
  const resolvedAt = status === 'resolved' ? new Date().toISOString() : null;

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('error_reports')
      .update({ status, admin_note: adminNote, resolved_at: resolvedAt })
      .eq('id', reportId);
    if (error) throw error;
    return;
  }

  const raw = localStorage.getItem(DEMO_REPORTS_KEY);
  const reports: ErrorReport[] = raw ? JSON.parse(raw) : [];
  const idx = reports.findIndex((r) => r.id === reportId);
  if (idx !== -1) {
    reports[idx] = { ...reports[idx], status, admin_note: adminNote, resolved_at: resolvedAt };
    localStorage.setItem(DEMO_REPORTS_KEY, JSON.stringify(reports));
  }
}

export async function deleteErrorReport(reportId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('error_reports').delete().eq('id', reportId);
    if (error) throw error;
    return;
  }

  const raw = localStorage.getItem(DEMO_REPORTS_KEY);
  const reports: ErrorReport[] = raw ? JSON.parse(raw) : [];
  localStorage.setItem(
    DEMO_REPORTS_KEY,
    JSON.stringify(reports.filter((r) => r.id !== reportId))
  );
}

// ---------------- Auth ----------------

const AUTH_RETURN_KEY = 'math_library_auth_return';

function buildFallbackProfile(user: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}): UserProfile {
  const email = user.email || '';
  const meta = user.user_metadata || {};
  const metaName =
    (typeof meta.full_name === 'string' && meta.full_name) ||
    (typeof meta.name === 'string' && meta.name) ||
    '';
  const metaAvatar =
    (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
    (typeof meta.picture === 'string' && meta.picture) ||
    null;

  return {
    id: user.id,
    email,
    display_name: metaName || (email ? email.split('@')[0] : 'ผู้ใช้'),
    avatar_url: metaAvatar,
    role: 'user',
  };
}

export function saveAuthReturnPath(path?: string): void {
  try {
    const target = path || window.location.hash || '#/';
    if (target.startsWith('#access_token') || target.startsWith('#error')) return;
    sessionStorage.setItem(AUTH_RETURN_KEY, target);
  } catch {
    // Ignore storage errors
  }
}

export function consumeAuthReturnPath(): string | null {
  try {
    const saved = sessionStorage.getItem(AUTH_RETURN_KEY);
    sessionStorage.removeItem(AUTH_RETURN_KEY);
    return saved;
  } catch {
    return null;
  }
}

export async function fetchUserProfile(authUser: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}): Promise<UserProfile> {
  const fallback = buildFallbackProfile(authUser);

  if (!isSupabaseConfigured || !supabase) {
    return fallback;
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, display_name, avatar_url, role')
    .eq('id', authUser.id)
    .maybeSingle();

  if (data && !error) {
    return {
      id: data.id,
      email: data.email || fallback.email,
      display_name: data.display_name || fallback.display_name,
      avatar_url: data.avatar_url ?? fallback.avatar_url,
      role: data.role === 'admin' ? 'admin' : 'user',
    };
  }

  // Try creating missing profile row (if trigger wasn't installed when user signed up)
  if (!data) {
    await supabase.from('profiles').insert({
      id: fallback.id,
      email: fallback.email,
      display_name: fallback.display_name,
      avatar_url: fallback.avatar_url,
      role: 'user',
    });
  }

  return fallback;
}

export async function getUserSession(): Promise<UserProfile | null> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    return fetchUserProfile(user);
  }

  const raw = localStorage.getItem(DEMO_AUTH_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      id: parsed.id || 'demo-user-1',
      email: parsed.email || 'student@mathlibrary.demo',
      display_name:
        parsed.display_name || (parsed.role === 'admin' ? 'ครูผู้สอน (Demo)' : 'นักเรียน (Demo)'),
      avatar_url: parsed.avatar_url ?? null,
      role: parsed.role === 'admin' ? 'admin' : 'user',
    };
  } catch {
    return null;
  }
}

export const getAdminSession = async (): Promise<AdminUser | null> => {
  const profile = await getUserSession();
  return profile?.role === 'admin' ? profile : null;
};

export async function signInWithPassword(
  email: string,
  password: string,
  demoRole: UserRole = 'user'
): Promise<UserProfile> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return fetchUserProfile(data.user);
  }

  const resolvedEmail =
    email.trim() ||
    (demoRole === 'admin' ? 'teacher@mathlibrary.demo' : 'student@mathlibrary.demo');
  const profile: UserProfile = {
    id: demoRole === 'admin' ? 'demo-admin-1' : 'demo-user-1',
    email: resolvedEmail,
    display_name:
      demoRole === 'admin'
        ? resolvedEmail.split('@')[0] || 'ครูผู้สอน (Demo)'
        : resolvedEmail.split('@')[0] || 'นักเรียน (Demo)',
    avatar_url: null,
    role: demoRole,
  };
  localStorage.setItem(DEMO_AUTH_KEY, JSON.stringify(profile));
  return profile;
}

export async function signUpWithPassword(
  email: string,
  password: string,
  displayName: string
): Promise<{ user: UserProfile | null; needsEmailConfirmation: boolean }> {
  if (isSupabaseConfigured && supabase) {
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectTo,
        data: {
          full_name: displayName.trim() || email.split('@')[0],
        },
      },
    });
    if (error) throw error;
    if (data.session && data.user) {
      const profile = await fetchUserProfile(data.user);
      return { user: profile, needsEmailConfirmation: false };
    }
    return { user: null, needsEmailConfirmation: true };
  }

  const profile: UserProfile = {
    id: 'demo-user-1',
    email: email.trim() || 'student@mathlibrary.demo',
    display_name: displayName.trim() || email.split('@')[0] || 'นักเรียน (Demo)',
    avatar_url: null,
    role: 'user',
  };
  localStorage.setItem(DEMO_AUTH_KEY, JSON.stringify(profile));
  return { user: profile, needsEmailConfirmation: false };
}

export async function signInWithGoogle(
  returnPath?: string,
  demoRole: UserRole = 'user'
): Promise<UserProfile | null> {
  if (isSupabaseConfigured && supabase) {
    saveAuthReturnPath(returnPath);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}${window.location.pathname}`,
      },
    });
    if (error) throw error;
    return null;
  }

  const profile: UserProfile = {
    id: demoRole === 'admin' ? 'demo-admin-1' : 'demo-user-1',
    email: demoRole === 'admin' ? 'teacher@mathlibrary.demo' : 'student@mathlibrary.demo',
    display_name: demoRole === 'admin' ? 'ครูผู้สอน (Demo Google)' : 'นักเรียน (Demo Google)',
    avatar_url: null,
    role: demoRole,
  };
  localStorage.setItem(DEMO_AUTH_KEY, JSON.stringify(profile));
  return profile;
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    saveAuthReturnPath('#/');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}${window.location.pathname}`,
    });
    if (error) throw error;
    return;
  }
  // Demo mode: pretend email was sent
}

export async function updateUserPassword(newPassword: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
    return;
  }
  // Demo mode: no-op
}

export async function updateUserDisplayName(
  userId: string,
  displayName: string
): Promise<UserProfile | null> {
  const cleanName = displayName.trim();
  if (!cleanName) {
    throw new Error('กรุณาระบุชื่อที่ต้องการแสดง');
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .update({ display_name: cleanName })
      .eq('id', userId)
      .select('id, email, display_name, avatar_url, role')
      .single();
    if (error) throw error;
    return {
      id: data.id,
      email: data.email,
      display_name: data.display_name,
      avatar_url: data.avatar_url ?? null,
      role: data.role === 'admin' ? 'admin' : 'user',
    };
  }

  const current = await getUserSession();
  if (!current) return null;
  const updated: UserProfile = { ...current, display_name: cleanName };
  localStorage.setItem(DEMO_AUTH_KEY, JSON.stringify(updated));
  return updated;
}

export async function signOutUser(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
    return;
  }
  localStorage.removeItem(DEMO_AUTH_KEY);
}

export const signInAdminWithPassword = (email: string, password: string) =>
  signInWithPassword(email, password, 'admin');
export const signInAdminWithGoogle = (returnPath?: string) =>
  signInWithGoogle(returnPath ?? '#/admin', 'admin');
export const signOutAdmin = signOutUser;
