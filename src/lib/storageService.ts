import { isSupabaseConfigured, supabase } from './supabase';
import { extractPdfMetadataAndThumbnail } from './pdfUtils';
import { createSamplePdfBlob } from './samplePdf';
import type {
  AdminUser,
  DocumentUploadInput,
  ErrorReport,
  MathDocument,
  ReportStatus,
} from '../types';

const DEMO_DOCS_KEY = 'math_library_demo_docs_v1';
const DEMO_REPORTS_KEY = 'math_library_demo_reports_v1';
const DEMO_AUTH_KEY = 'math_library_demo_admin_v1';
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

export async function getAdminSession(): Promise<AdminUser | null> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    return { id: user.id, email: user.email || '' };
  }

  const raw = localStorage.getItem(DEMO_AUTH_KEY);
  return raw ? (JSON.parse(raw) as AdminUser) : null;
}

export async function signInAdminWithPassword(
  email: string,
  password: string
): Promise<AdminUser> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return { id: data.user.id, email: data.user.email || email };
  }

  // Demo mode accepts any non-empty email/password
  const user: AdminUser = { id: 'demo-admin-1', email: email || 'teacher@mathlibrary.demo' };
  localStorage.setItem(DEMO_AUTH_KEY, JSON.stringify(user));
  return user;
}

export async function signInAdminWithGoogle(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}${window.location.pathname}#/admin`,
      },
    });
    if (error) throw error;
    return;
  }

  const user: AdminUser = { id: 'demo-admin-1', email: 'teacher@mathlibrary.demo' };
  localStorage.setItem(DEMO_AUTH_KEY, JSON.stringify(user));
}

export async function signOutAdmin(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
    return;
  }
  localStorage.removeItem(DEMO_AUTH_KEY);
}
