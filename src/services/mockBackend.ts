import { installWebIconFonts } from './iconFonts';
import type {
  AdminUser,
  Child,
  Diagnosis,
  EducationAdminContentResponse,
  EducationPublicContentResponse,
  EvaluationResult,
  Gender,
  MLModel,
  MLModelTest,
  RiskLevel,
  UserRole,
} from '@/types';

installWebIconFonts();

const STORAGE_KEY = 'nutricrece_mock_db_v1';

interface StoredUser extends AdminUser {
  password?: string;
}

interface MockDatabase {
  users: StoredUser[];
  children: Child[];
  evaluations: EvaluationResult[];
  education: EducationAdminContentResponse;
  mlModels: MLModel[];
  mlTests: Record<string, MLModelTest[]>;
}

const nowIso = () => new Date().toISOString();

function createInitialDb(): MockDatabase {
  const now = nowIso();
  const threeDaysAgo = new Date(Date.now() - 3 * 86400000).toISOString();
  const tenDaysAgo = new Date(Date.now() - 10 * 86400000).toISOString();
  const twentyDaysAgo = new Date(Date.now() - 20 * 86400000).toISOString();
  const thirtyFiveDaysAgo = new Date(Date.now() - 35 * 86400000).toISOString();

  const users: StoredUser[] = [
    {
      id: 'usr-admin-001',
      email: 'admin@gmail.com',
      password: 'admin',
      role: 'admin',
      first_name: 'Admin',
      last_name: 'NutriCrece',
      is_active: true,
      consent_given: true,
      consent_date: thirtyFiveDaysAgo,
      last_login: now,
      created_at: thirtyFiveDaysAgo,
      updated_at: now,
      deleted_at: null,
    },
    {
      id: 'usr-parent-001',
      email: 'familia@nutricrece.pe',
      password: 'password',
      role: 'parent',
      first_name: 'María',
      last_name: 'Quispe',
      is_active: true,
      consent_given: true,
      consent_date: twentyDaysAgo,
      last_login: now,
      created_at: twentyDaysAgo,
      updated_at: now,
      deleted_at: null,
    },
    {
      id: 'usr-nutritionist-001',
      email: 'nutricion@nutricrece.pe',
      password: 'password',
      role: 'nutritionist',
      first_name: 'Carlos',
      last_name: 'Mendoza',
      is_active: true,
      consent_given: true,
      consent_date: twentyDaysAgo,
      last_login: tenDaysAgo,
      created_at: twentyDaysAgo,
      updated_at: tenDaysAgo,
      deleted_at: null,
    },
  ];

  const children: Child[] = [
    {
      id: 'chd-001',
      parent_id: 'usr-parent-001',
      name: 'Sofía Quispe',
      birth_date: '2021-05-14',
      gender: 'female',
      is_active: true,
      consent_given: true,
      consent_date: twentyDaysAgo,
      created_at: twentyDaysAgo,
      updated_at: now,
    },
    {
      id: 'chd-002',
      parent_id: 'usr-parent-001',
      name: 'Mateo Quispe',
      birth_date: '2019-11-08',
      gender: 'male',
      is_active: true,
      consent_given: true,
      consent_date: twentyDaysAgo,
      created_at: twentyDaysAgo,
      updated_at: now,
    },
  ];

  const evaluations: EvaluationResult[] = [
    {
      id: 'evl-001',
      child_id: 'chd-001',
      user_id: 'usr-parent-001',
      image_path: '/uploads/evaluations/sofia_eval_1.jpg',
      diagnosis: 'negative',
      probability: 18.4,
      risk_level: 'very_low',
      is_simulation: false,
      notes: 'Coloración conjuntival saludable. Continuar con dieta rica en hierro.',
      evaluated_at: threeDaysAgo,
      created_at: threeDaysAgo,
      updated_at: threeDaysAgo,
    },
    {
      id: 'evl-002',
      child_id: 'chd-001',
      user_id: 'usr-parent-001',
      image_path: '/uploads/evaluations/sofia_eval_0.jpg',
      diagnosis: 'negative',
      probability: 26.8,
      risk_level: 'low',
      is_simulation: false,
      notes: 'Seguimiento mensual favorable.',
      evaluated_at: twentyDaysAgo,
      created_at: twentyDaysAgo,
      updated_at: twentyDaysAgo,
    },
    {
      id: 'evl-003',
      child_id: 'chd-002',
      user_id: 'usr-parent-001',
      image_path: '/uploads/evaluations/mateo_eval_1.jpg',
      diagnosis: 'positive',
      probability: 54.2,
      risk_level: 'medium',
      is_simulation: false,
      notes: 'Se sugiere reforzar consumo de sangrecita, lentejas y cítricos.',
      evaluated_at: tenDaysAgo,
      created_at: tenDaysAgo,
      updated_at: tenDaysAgo,
    },
    {
      id: 'evl-004',
      child_id: 'chd-002',
      user_id: 'usr-parent-001',
      image_path: '/uploads/evaluations/mateo_eval_0.jpg',
      diagnosis: 'positive',
      probability: 64.5,
      risk_level: 'medium',
      is_simulation: false,
      notes: 'Primera evaluación preventiva.',
      evaluated_at: thirtyFiveDaysAgo,
      created_at: thirtyFiveDaysAgo,
      updated_at: thirtyFiveDaysAgo,
    },
  ];

  const education: EducationAdminContentResponse = {
    id: 'edu-001',
    title: 'Acerca del Método Preventivo NutriCrece',
    intro_text:
      'NutriCrece utiliza un enfoque preventivo no invasivo basado en visión computacional para apoyar la detección temprana de riesgo de anemia infantil a través del análisis de la conjuntiva palpebral.',
    what_is_study:
      'Es una evaluación preventiva rápida y sin dolor que analiza una fotografía de la conjuntiva inferior del ojo del niño para estimar la coloración microvascular asociada a los niveles de hemoglobina.',
    how_analysis_works:
      'El sistema procesa la imagen capturada aplicando normalización de iluminación, segmentación de la región conjuntival y un modelo de inteligencia artificial entrenado para estimar la probabilidad de riesgo de anemia.',
    advantages_text:
      'Totalmente indoloro (sin pinchazos), resultados en segundos desde casa o posta de salud, seguimiento histórico continuo y orientación nutricional temprana para las familias.',
    limitations_text:
      'Este estudio es una herramienta de tamizaje preventivo y educativo. No reemplaza un examen clínico ni el análisis de sangre de laboratorio validado por un profesional de la salud.',
    is_active: true,
    videos_enabled: true,
    faq_enabled: true,
    glossary_enabled: true,
    sources_enabled: true,
    version: 2,
    published_at: now,
    updated_at: now,
    videos: [
      {
        id: 'vid-001',
        title: '¿Cómo tomar correctamente la foto del ojo?',
        description: 'Guía paso a paso con buena iluminación natural para obtener una captura nítida de la conjuntiva.',
        external_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        sort_order: 1,
        is_active: true,
        created_at: twentyDaysAgo,
        updated_at: now,
      },
      {
        id: 'vid-002',
        title: 'Alimentos ricos en hierro para prevenir la anemia infantil',
        description: 'Recomendaciones prácticas de nutrición pediátrica con insumos locales y combinaciones con vitamina C.',
        external_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        sort_order: 2,
        is_active: true,
        created_at: twentyDaysAgo,
        updated_at: now,
      },
    ],
    faqs: [
      {
        id: 'faq-001',
        question: '¿El estudio reemplaza un análisis de sangre?',
        answer:
          'No. NutriCrece ofrece una estimación preventiva no invasiva para alertar tempranamente a los padres, pero el diagnóstico definitivo siempre requiere una prueba de hemoglobina en laboratorio.',
        sort_order: 1,
        is_active: true,
        created_at: twentyDaysAgo,
        updated_at: now,
      },
      {
        id: 'faq-002',
        question: '¿Con qué frecuencia puedo evaluar a mi hijo/a?',
        answer:
          'Al ser un método fotográfico totalmente no invasivo y sin dolor, puedes realizar un seguimiento preventivo cada 2 a 4 semanas.',
        sort_order: 2,
        is_active: true,
        created_at: twentyDaysAgo,
        updated_at: now,
      },
      {
        id: 'faq-003',
        question: '¿Qué iluminación es recomendable al capturar la imagen?',
        answer:
          'Usa luz natural indirecta o iluminación blanca uniforme. Evita el uso de flash directo o sombras fuertes sobre el rostro.',
        sort_order: 3,
        is_active: true,
        created_at: twentyDaysAgo,
        updated_at: now,
      },
    ],
    glossary_terms: [
      {
        id: 'gls-001',
        term: 'Hemoglobina',
        definition:
          'Proteína rica en hierro presente en los glóbulos rojos encargada de transportar oxígeno a los tejidos del cuerpo.',
        sort_order: 1,
        is_active: true,
        created_at: twentyDaysAgo,
        updated_at: now,
      },
      {
        id: 'gls-002',
        term: 'Conjuntiva palpebral',
        definition:
          'Membrana mucosa transparente y vascularizada que recubre la parte interna del párpado inferior, cuya palidez puede asociarse a anemia.',
        sort_order: 2,
        is_active: true,
        created_at: twentyDaysAgo,
        updated_at: now,
      },
      {
        id: 'gls-003',
        term: 'Hierro hemínico',
        definition:
          'Tipo de hierro de origen animal (sangrecita, bazo, hígado, carnes rojas) que el organismo absorbe con mayor facilidad.',
        sort_order: 3,
        is_active: true,
        created_at: twentyDaysAgo,
        updated_at: now,
      },
    ],
    sources: [
      {
        id: 'src-001',
        title: 'Organización Mundial de la Salud (OMS) — Directrices sobre la anemia',
        citation: 'WHO Guideline on haemoglobin cutoffs to define anaemia in individuals and populations (2024).',
        external_url: 'https://www.who.int/es/news-room/fact-sheets/detail/anaemia',
        sort_order: 1,
        is_active: true,
        created_at: twentyDaysAgo,
        updated_at: now,
      },
      {
        id: 'src-002',
        title: 'Ministerio de Salud (MINSA) — Norma Técnica de Manejo Preventivo de Anemia en Niños',
        citation: 'NTS N° 134-MINSA/2017/DGIESP: Manejo terapéutico y preventivo de la anemia en niños y adolescentes.',
        external_url: 'https://www.gob.pe/minsa',
        sort_order: 2,
        is_active: true,
        created_at: twentyDaysAgo,
        updated_at: now,
      },
    ],
  };

  const mlModels: MLModel[] = [
    {
      id: 'mdl-001',
      name: 'ConjunctivaNet Pediatric',
      description: 'Modelo convolucional optimizado para estimación de riesgo de anemia mediante fotografía de conjuntiva palpebral.',
      version: '2.1.0',
      model_type: 'classification',
      model_format: 'onnx',
      file_path: '/models/conjunctivanet_v2_1.onnx',
      file_size: 14680064,
      file_hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      input_shape: { width: 224, height: 224, channels: 3 },
      labels: ['negative', 'positive'],
      preprocessing: {
        normalize: true,
        mean: [0.485, 0.456, 0.406],
        std: [0.229, 0.224, 0.225],
        resize_mode: 'bilinear',
      },
      is_active: true,
      offline_enabled: true,
      accuracy: 0.942,
      precision_score: 0.928,
      recall: 0.951,
      f1_score: 0.939,
      training_date: twentyDaysAgo,
      test_results: {
        samples_tested: 240,
        correct: 226,
        accuracy: 0.942,
      },
      last_tested_at: threeDaysAgo,
      created_by: 'usr-admin-001',
      created_at: twentyDaysAgo,
      updated_at: threeDaysAgo,
    },
  ];

  return {
    users,
    children,
    evaluations,
    education,
    mlModels,
    mlTests: {
      'mdl-001': [
        {
          id: 'tst-001',
          model_id: 'mdl-001',
          test_image_path: '/uploads/tests/sample_conjunctiva_1.jpg',
          expected_label: 'negative',
          predicted_label: 'negative',
          confidence: 0.94,
          all_predictions: [
            { label: 'negative', confidence: 0.94 },
            { label: 'positive', confidence: 0.06 },
          ],
          inference_time_ms: 38.4,
          tested_by: 'usr-admin-001',
          created_at: threeDaysAgo,
        },
      ],
    },
  };
}

let memoryDb: MockDatabase | null = null;

function loadDb(): MockDatabase {
  if (memoryDb) return memoryDb;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        memoryDb = JSON.parse(raw) as MockDatabase;
        return memoryDb;
      }
    } catch {
      // Fallback to initial db
    }
  }
  memoryDb = createInitialDb();
  saveDb(memoryDb);
  return memoryDb;
}

function saveDb(db: MockDatabase): void {
  memoryDb = db;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors
    }
  }
}

function jsonResponse(body: unknown, status = 200): Response {
  if (status === 204) {
    return new Response(null, { status: 204 });
  }
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function extractUserFromAuthHeader(headers?: HeadersInit): StoredUser {
  const db = loadDb();
  let authHeader = '';
  if (headers instanceof Headers) {
    authHeader = headers.get('Authorization') || headers.get('authorization') || '';
  } else if (Array.isArray(headers)) {
    const found = headers.find(([k]) => k.toLowerCase() === 'authorization');
    if (found) authHeader = found[1];
  } else if (headers && typeof headers === 'object') {
    authHeader =
      (headers as Record<string, string>)['Authorization'] ||
      (headers as Record<string, string>)['authorization'] ||
      '';
  }

  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (token.startsWith('mock-token-')) {
    const userId = token.replace('mock-token-', '');
    const found = db.users.find((u) => u.id === userId && !u.deleted_at);
    if (found) return found;
  }

  return db.users[0];
}

async function parseJsonBody(init?: RequestInit): Promise<Record<string, any>> {
  if (!init?.body) return {};
  if (typeof init.body === 'string') {
    try {
      return JSON.parse(init.body);
    } catch {
      return {};
    }
  }
  return {};
}

interface MockImportRow {
  rowNumber: number;
  id?: string;
  name: string;
  birth_date: string;
  gender: Gender;
}

interface MockImportError {
  row: number;
  message: string;
}

function normalizeImportHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[ \-/()]/g, '_')
    .replace(/__+/g, '_')
    .replace(/^_|_$/g, '');
}

function splitCsvLine(line: string): string[] {
  const values: string[] = [];
  let current = '';
  let insideQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (insideQuotes && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === ',' && !insideQuotes) {
      values.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  values.push(current);
  return values.map((value) => value.trim());
}

function parseMockBirthDate(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const localMatch = trimmed.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);

  let year = 0;
  let month = 0;
  let day = 0;
  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (localMatch) {
    day = Number(localMatch[1]);
    month = Number(localMatch[2]);
    year = Number(localMatch[3]);
  } else {
    return null;
  }

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year
    || parsed.getUTCMonth() !== month - 1
    || parsed.getUTCDate() !== day
  ) {
    return null;
  }

  const today = new Date();
  let age = today.getUTCFullYear() - year;
  const monthDelta = today.getUTCMonth() + 1 - month;
  if (monthDelta < 0 || (monthDelta === 0 && today.getUTCDate() < day)) age -= 1;
  if (age < 2 || age > 18) return null;

  return `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
}

function parseMockGender(value: string): Gender | null {
  const normalized = value.trim().toLowerCase();
  if (['male', 'm', 'masculino', 'niño', 'nino'].includes(normalized)) return 'male';
  if (['female', 'f', 'femenino', 'niña', 'nina'].includes(normalized)) return 'female';
  if (['other', 'otro', 'otra'].includes(normalized)) return 'other';
  return null;
}

function parseMockChildrenCsv(text: string): {
  rows: MockImportRow[];
  errors: MockImportError[];
  fileError?: string;
} {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((line) => line.trim());
  if (lines.length === 0) {
    return { rows: [], errors: [], fileError: 'El archivo está vacío.' };
  }

  const headers = splitCsvLine(lines[0]).map(normalizeImportHeader);
  const aliases: Record<string, string[]> = {
    id: ['id', 'child_id', 'codigo', 'codigo_nino'],
    name: ['nombre', 'name', 'nombre_completo', 'full_name'],
    birth_date: ['fecha_nacimiento', 'fecha_de_nacimiento', 'birth_date', 'birthdate'],
    gender: ['genero', 'gender', 'sexo', 'sex'],
  };
  const positions: Record<string, number> = {};
  for (const [field, names] of Object.entries(aliases)) {
    positions[field] = headers.findIndex((header) => names.includes(header));
  }

  if (positions.name < 0 || positions.birth_date < 0 || positions.gender < 0) {
    return {
      rows: [],
      errors: [],
      fileError: 'El archivo debe incluir las columnas nombre, fecha_nacimiento y genero.',
    };
  }

  const rows: MockImportRow[] = [];
  const errors: MockImportError[] = [];
  lines.slice(1).forEach((line, index) => {
    const rowNumber = index + 2;
    const values = splitCsvLine(line);
    const rawId = positions.id >= 0 ? values[positions.id] : '';
    const rawName = values[positions.name] || '';
    const rawBirthDate = values[positions.birth_date] || '';
    const rawGender = values[positions.gender] || '';
    const birthDate = parseMockBirthDate(rawBirthDate);
    const gender = parseMockGender(rawGender);

    if (!rawName.trim()) {
      errors.push({ row: rowNumber, message: 'nombre es obligatorio' });
      return;
    }
    if (!birthDate) {
      errors.push({ row: rowNumber, message: 'fecha_nacimiento inválida o fuera del rango 2-18 años' });
      return;
    }
    if (!gender) {
      errors.push({ row: rowNumber, message: 'genero inválido' });
      return;
    }

    rows.push({
      rowNumber,
      id: rawId?.trim() || undefined,
      name: rawName.trim(),
      birth_date: birthDate,
      gender,
    });
  });

  return { rows, errors };
}

function toPublicEducation(adminEdu: EducationAdminContentResponse): EducationPublicContentResponse {
  return {
    title: adminEdu.title,
    intro_text: adminEdu.intro_text,
    method_sections: [
      { key: 'what_is_study', title: '¿Qué es este estudio?', content: adminEdu.what_is_study },
      { key: 'how_analysis_works', title: '¿Cómo funciona el análisis?', content: adminEdu.how_analysis_works },
      { key: 'advantages', title: 'Ventajas del método', content: adminEdu.advantages_text },
      { key: 'limitations', title: 'Alcance y limitaciones', content: adminEdu.limitations_text },
    ],
    videos_enabled: adminEdu.videos_enabled,
    faq_enabled: adminEdu.faq_enabled,
    glossary_enabled: adminEdu.glossary_enabled,
    sources_enabled: adminEdu.sources_enabled,
    videos: adminEdu.videos.filter((v) => v.is_active),
    faqs: adminEdu.faqs.filter((f) => f.is_active),
    glossary_terms: adminEdu.glossary_terms.filter((g) => g.is_active),
    sources: adminEdu.sources.filter((s) => s.is_active),
    version: adminEdu.version,
    updated_at: adminEdu.updated_at,
  };
}

export async function handleMockApiRequest(urlStr: string, init?: RequestInit): Promise<Response> {
  const db = loadDb();
  const method = (init?.method || 'GET').toUpperCase();
  const parsedUrl = new URL(urlStr, 'http://localhost:8000');
  const path = parsedUrl.pathname.replace(/\/+$/, '') || '/';
  const searchParams = parsedUrl.searchParams;

  // Small realistic latency
  await new Promise((r) => setTimeout(r, 80));

  if (path === '/health' || path === '') {
    return jsonResponse({ status: 'healthy' });
  }

  // ============================================
  // AUTH
  // ============================================
  if (path === '/api/v1/auth/login' && method === 'POST') {
    const body = await parseJsonBody(init);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return jsonResponse({ detail: 'Email and password required' }, 422);
    }

    let user = db.users.find((u) => u.email.toLowerCase() === email && !u.deleted_at);

    if (!user) {
      // Auto-provision user on login in demo environment so any valid credentials work smoothly
      const namePart = email.split('@')[0] || 'Usuario';
      const capitalized = namePart.charAt(0).toUpperCase() + namePart.slice(1);
      const role: UserRole = email.includes('admin') ? 'admin' : 'parent';
      const now = nowIso();
      user = {
        id: `usr-${Date.now()}`,
        email,
        password,
        role,
        first_name: capitalized,
        last_name: 'NutriCrece',
        is_active: true,
        consent_given: true,
        consent_date: now,
        last_login: now,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      };
      db.users.push(user);
    } else {
      user.last_login = nowIso();
      user.updated_at = nowIso();
    }

    saveDb(db);

    return jsonResponse({
      access_token: `mock-token-${user.id}`,
      refresh_token: `mock-refresh-${user.id}`,
      token_type: 'bearer',
    });
  }

  if (path === '/api/v1/auth/register' && method === 'POST') {
    const body = await parseJsonBody(init);
    const email = String(body.email || '').trim().toLowerCase();
    const existing = db.users.find((u) => u.email.toLowerCase() === email && !u.deleted_at);
    if (existing) {
      return jsonResponse({ detail: 'Email already registered' }, 400);
    }

    const now = nowIso();
    const newUser: StoredUser = {
      id: `usr-${Date.now()}`,
      email,
      password: String(body.password || ''),
      role: email.includes('admin') ? 'admin' : 'parent',
      first_name: String(body.first_name || 'Usuario').trim(),
      last_name: String(body.last_name || '').trim(),
      is_active: true,
      consent_given: Boolean(body.consent_given ?? true),
      consent_date: now,
      last_login: now,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    };
    db.users.push(newUser);
    saveDb(db);
    return jsonResponse(newUser, 201);
  }

  if (path === '/api/v1/auth/refresh' && method === 'POST') {
    const body = await parseJsonBody(init);
    const refresh = String(body.refresh_token || '');
    const userId = refresh.replace('mock-refresh-', '') || db.users[0].id;
    return jsonResponse({
      access_token: `mock-token-${userId}`,
      refresh_token: `mock-refresh-${userId}`,
      token_type: 'bearer',
    });
  }

  if (path === '/api/v1/auth/forgot-password' && method === 'POST') {
    return jsonResponse({ message: 'Código de verificación enviado' });
  }

  if (path === '/api/v1/auth/reset-password' && method === 'POST') {
    return jsonResponse({ message: 'Contraseña actualizada correctamente' });
  }

  // ============================================
  // CURRENT USER (/api/v1/users/me)
  // ============================================
  if (path === '/api/v1/users/me' && method === 'GET') {
    const currentUser = extractUserFromAuthHeader(init?.headers);
    return jsonResponse(currentUser);
  }

  if (path === '/api/v1/users/me' && method === 'PUT') {
    const currentUser = extractUserFromAuthHeader(init?.headers);
    const body = await parseJsonBody(init);
    if (body.first_name !== undefined) currentUser.first_name = String(body.first_name).trim();
    if (body.last_name !== undefined) currentUser.last_name = String(body.last_name).trim();
    currentUser.updated_at = nowIso();
    saveDb(db);
    return jsonResponse(currentUser);
  }

  if (path === '/api/v1/users/me/password' && method === 'PUT') {
    const currentUser = extractUserFromAuthHeader(init?.headers);
    const body = await parseJsonBody(init);
    currentUser.password = String(body.new_password || currentUser.password || '');
    currentUser.updated_at = nowIso();
    saveDb(db);
    return jsonResponse({ message: 'Password updated successfully' });
  }

  // ============================================
  // CHILDREN (/api/v1/children)
  // ============================================
  if (path === '/api/v1/children/import-template' && method === 'GET') {
    const csv = 'id,nombre,fecha_nacimiento,genero\n';
    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="plantilla_ninos.csv"',
      },
    });
  }

  if (path === '/api/v1/children/import' && method === 'POST') {
    const currentUser = extractUserFromAuthHeader(init?.headers);
    if (!(init?.body instanceof FormData)) {
      return jsonResponse({ detail: 'Se requiere un archivo CSV o XLSX.' }, 422);
    }

    const uploadedFile = init.body.get('file');
    if (!uploadedFile || typeof uploadedFile !== 'object' || typeof (uploadedFile as File).text !== 'function') {
      return jsonResponse({ detail: 'No se pudo leer el archivo seleccionado.' }, 422);
    }

    const fileName = (uploadedFile as File).name?.toLowerCase() || '';
    if (!fileName.endsWith('.csv')) {
      return jsonResponse({
        detail: 'En la vista de demostración usa la plantilla CSV. El backend real también admite XLSX.',
      }, 422);
    }

    const parsed = parseMockChildrenCsv(await (uploadedFile as File).text());
    if (parsed.fileError) {
      return jsonResponse({ detail: parsed.fileError }, 422);
    }

    const errors = [...parsed.errors];
    let createdCount = 0;
    let updatedCount = 0;
    const now = nowIso();

    parsed.rows.forEach((row, index) => {
      let target: Child | undefined;
      if (row.id) {
        target = db.children.find((child) => (
          child.id === row.id
          && child.parent_id === currentUser.id
          && child.is_active
        ));
        if (!target) {
          errors.push({ row: row.rowNumber, message: 'no se encontró un niño activo con ese id' });
          return;
        }
      } else {
        target = db.children.find((child) => (
          child.parent_id === currentUser.id
          && child.is_active
          && child.name.trim().toLowerCase() === row.name.toLowerCase()
        ));
      }

      if (target) {
        target.name = row.name;
        target.birth_date = row.birth_date;
        target.gender = row.gender;
        target.updated_at = now;
        updatedCount += 1;
        return;
      }

      db.children.unshift({
        id: `chd-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
        parent_id: currentUser.id,
        name: row.name,
        birth_date: row.birth_date,
        gender: row.gender,
        is_active: true,
        consent_given: true,
        consent_date: now,
        created_at: now,
        updated_at: now,
      });
      createdCount += 1;
    });

    saveDb(db);
    return jsonResponse({
      total_rows: parsed.rows.length + parsed.errors.length,
      created_count: createdCount,
      updated_count: updatedCount,
      error_count: errors.length,
      errors,
    });
  }

  if (path === '/api/v1/children' && method === 'GET') {
    const activeChildren = db.children.filter((c) => c.is_active);
    const skipParam = Number(searchParams.get('skip') || '0');
    const limitParam = Number(searchParams.get('limit') || '10');
    const skip = Number.isFinite(skipParam) ? Math.max(0, Math.floor(skipParam)) : 0;
    const limit = Number.isFinite(limitParam) ? Math.min(100, Math.max(1, Math.floor(limitParam))) : 10;
    return jsonResponse({
      children: activeChildren.slice(skip, skip + limit),
      total: activeChildren.length,
      skip,
      limit,
    });
  }

  if (path === '/api/v1/children' && method === 'POST') {
    const currentUser = extractUserFromAuthHeader(init?.headers);
    const body = await parseJsonBody(init);
    const now = nowIso();
    const newChild: Child = {
      id: `chd-${Date.now()}`,
      parent_id: currentUser.id,
      name: String(body.name || 'Niño').trim(),
      birth_date: String(body.birth_date || '2020-01-01'),
      gender: (body.gender as Gender) || 'female',
      is_active: true,
      consent_given: Boolean(body.consent_given ?? true),
      consent_date: now,
      created_at: now,
      updated_at: now,
    };
    db.children.unshift(newChild);
    saveDb(db);
    return jsonResponse(newChild, 201);
  }

  const childIdMatch = path.match(/^\/api\/v1\/children\/([^/]+)$/);
  if (childIdMatch) {
    const childId = childIdMatch[1];
    const childIndex = db.children.findIndex((c) => c.id === childId && c.is_active);
    if (childIndex === -1) {
      return jsonResponse({ detail: 'Child not found' }, 404);
    }

    if (method === 'GET') {
      return jsonResponse(db.children[childIndex]);
    }

    if (method === 'PUT') {
      const body = await parseJsonBody(init);
      const target = db.children[childIndex];
      if (body.name !== undefined) target.name = String(body.name).trim();
      if (body.birth_date !== undefined) target.birth_date = String(body.birth_date);
      if (body.gender !== undefined) target.gender = body.gender as Gender;
      target.updated_at = nowIso();
      saveDb(db);
      return jsonResponse(target);
    }

    if (method === 'DELETE') {
      db.children[childIndex].is_active = false;
      saveDb(db);
      return jsonResponse(null, 204);
    }
  }

  // ============================================
  // EVALUATIONS (/api/v1/evaluations)
  // ============================================
  if (path === '/api/v1/evaluations' && method === 'GET') {
    const childIdFilter = searchParams.get('child_id');
    const limitParam = Number(searchParams.get('limit') || '100');
    let list = [...db.evaluations];
    if (childIdFilter) {
      list = list.filter((e) => e.child_id === childIdFilter);
    }
    list.sort((a, b) => new Date(b.evaluated_at).getTime() - new Date(a.evaluated_at).getTime());
    const sliced = list.slice(0, limitParam);
    return jsonResponse({
      evaluations: sliced,
      total: list.length,
      skip: 0,
      limit: limitParam,
    });
  }

  if (path === '/api/v1/evaluations' && method === 'POST') {
    const currentUser = extractUserFromAuthHeader(init?.headers);
    let childId = db.children[0]?.id || 'chd-001';
    if (init?.body instanceof FormData) {
      const formChildId = init.body.get('child_id');
      if (typeof formChildId === 'string' && formChildId) {
        childId = formChildId;
      }
    } else {
      const body = await parseJsonBody(init);
      if (body.child_id) childId = String(body.child_id);
    }

    const probability = Number((15 + Math.random() * 65).toFixed(1));
    let riskLevel: RiskLevel = 'very_low';
    let diagnosis: Diagnosis = 'negative';
    if (probability > 70) {
      riskLevel = 'high';
      diagnosis = 'positive';
    } else if (probability > 50) {
      riskLevel = 'medium';
      diagnosis = 'positive';
    } else if (probability > 30) {
      riskLevel = 'low';
      diagnosis = 'negative';
    }

    const now = nowIso();
    const newEval: EvaluationResult = {
      id: `evl-${Date.now()}`,
      child_id: childId,
      user_id: currentUser.id,
      image_path: `/uploads/evaluations/${childId}_${Date.now()}.jpg`,
      diagnosis,
      probability,
      risk_level: riskLevel,
      is_simulation: true,
      notes: 'Evaluación preventiva procesada correctamente.',
      evaluated_at: now,
      created_at: now,
      updated_at: now,
    };
    db.evaluations.unshift(newEval);
    saveDb(db);
    return jsonResponse(newEval, 201);
  }

  if (path === '/api/v1/evaluations/sync' && method === 'POST') {
    const body = await parseJsonBody(init);
    const items = Array.isArray(body.evaluations) ? body.evaluations : [];
    const results = items.map((item: any) => {
      const serverId = `evl-sync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const now = nowIso();
      db.evaluations.unshift({
        id: serverId,
        child_id: item.child_id,
        user_id: 'usr-parent-001',
        image_path: `/uploads/evaluations/${serverId}.jpg`,
        diagnosis: item.diagnosis || 'negative',
        probability: Number(item.probability || 20),
        risk_level: item.risk_level || 'low',
        is_simulation: Boolean(item.is_simulation ?? true),
        notes: item.notes || null,
        evaluated_at: item.evaluated_at || now,
        created_at: now,
        updated_at: now,
      });
      return {
        local_id: item.local_id,
        server_id: serverId,
        status: 'created',
      };
    });
    saveDb(db);
    return jsonResponse({
      results,
      synced_count: results.length,
      conflict_count: 0,
      error_count: 0,
    });
  }

  const evalIdMatch = path.match(/^\/api\/v1\/evaluations\/([^/]+)$/);
  if (evalIdMatch && method === 'GET') {
    const evalId = evalIdMatch[1];
    const found = db.evaluations.find((e) => e.id === evalId);
    if (!found) {
      return jsonResponse({ detail: 'Evaluation not found' }, 404);
    }
    return jsonResponse(found);
  }

  // ============================================
  // EDUCATION (/api/v1/education & /api/v1/admin/education)
  // ============================================
  if (path === '/api/v1/education/public' && method === 'GET') {
    if (!db.education.is_active) {
      return jsonResponse({ detail: 'El contenido educativo no está disponible' }, 404);
    }
    return jsonResponse(toPublicEducation(db.education));
  }

  if (path === '/api/v1/admin/education' && method === 'GET') {
    return jsonResponse(db.education);
  }

  if (path === '/api/v1/admin/education/method' && method === 'PUT') {
    const body = await parseJsonBody(init);
    Object.assign(db.education, body, {
      version: db.education.version + 1,
      updated_at: nowIso(),
    });
    saveDb(db);
    return jsonResponse({ message: 'Updated', version: db.education.version });
  }

  const eduSectionMatch = path.match(/^\/api\/v1\/admin\/education\/sections\/([^/]+)$/);
  if (eduSectionMatch && method === 'PATCH') {
    const sectionKey = eduSectionMatch[1];
    const body = await parseJsonBody(init);
    const isActive = Boolean(body.is_active);
    if (sectionKey === 'content') db.education.is_active = isActive;
    if (sectionKey === 'videos') db.education.videos_enabled = isActive;
    if (sectionKey === 'faq') db.education.faq_enabled = isActive;
    if (sectionKey === 'glossary') db.education.glossary_enabled = isActive;
    if (sectionKey === 'sources') db.education.sources_enabled = isActive;
    db.education.version += 1;
    db.education.updated_at = nowIso();
    saveDb(db);
    return jsonResponse({ message: 'Section updated', version: db.education.version });
  }

  const eduCollectionMatch = path.match(/^\/api\/v1\/admin\/education\/(videos|faqs|glossary|sources)(?:\/([^/]+))?$/);
  if (eduCollectionMatch) {
    const collectionKey = eduCollectionMatch[1];
    const itemId = eduCollectionMatch[2];
    const propMap: Record<string, 'videos' | 'faqs' | 'glossary_terms' | 'sources'> = {
      videos: 'videos',
      faqs: 'faqs',
      glossary: 'glossary_terms',
      sources: 'sources',
    };
    const listProp = propMap[collectionKey];
    const list = db.education[listProp] as any[];

    if (method === 'POST') {
      const body = await parseJsonBody(init);
      const now = nowIso();
      const newItem = {
        id: `${collectionKey}-${Date.now()}`,
        ...body,
        created_at: now,
        updated_at: now,
      };
      list.push(newItem);
      db.education.version += 1;
      saveDb(db);
      return jsonResponse(newItem, 201);
    }

    if (itemId && method === 'PUT') {
      const body = await parseJsonBody(init);
      const idx = list.findIndex((item) => item.id === itemId);
      if (idx === -1) return jsonResponse({ detail: 'Not found' }, 404);
      list[idx] = { ...list[idx], ...body, updated_at: nowIso() };
      db.education.version += 1;
      saveDb(db);
      return jsonResponse(list[idx]);
    }

    if (itemId && method === 'DELETE') {
      const idx = list.findIndex((item) => item.id === itemId);
      if (idx !== -1) list.splice(idx, 1);
      db.education.version += 1;
      saveDb(db);
      return jsonResponse({ message: 'Deleted', version: db.education.version });
    }
  }

  // ============================================
  // ADMIN USERS (/api/v1/admin/users)
  // ============================================
  if (path === '/api/v1/admin/users' && method === 'GET') {
    const roleFilter = searchParams.get('role');
    const searchFilter = (searchParams.get('search') || '').toLowerCase();
    const includeDeleted = searchParams.get('include_deleted') === 'true';

    let users = db.users.filter((u) => includeDeleted || !u.deleted_at);
    if (roleFilter) {
      users = users.filter((u) => u.role === roleFilter);
    }
    if (searchFilter) {
      users = users.filter(
        (u) =>
          u.email.toLowerCase().includes(searchFilter) ||
          u.first_name.toLowerCase().includes(searchFilter) ||
          u.last_name.toLowerCase().includes(searchFilter)
      );
    }
    return jsonResponse({
      users,
      total: users.length,
      skip: 0,
      limit: 100,
    });
  }

  if (path === '/api/v1/admin/users' && method === 'POST') {
    const body = await parseJsonBody(init);
    const now = nowIso();
    const newUser: StoredUser = {
      id: `usr-${Date.now()}`,
      email: String(body.email || '').trim().toLowerCase(),
      password: String(body.password || '12345678'),
      role: (body.role as UserRole) || 'health_tech',
      first_name: String(body.first_name || 'Nuevo').trim(),
      last_name: String(body.last_name || 'Usuario').trim(),
      is_active: true,
      consent_given: true,
      consent_date: now,
      last_login: null,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    };
    db.users.push(newUser);
    saveDb(db);
    return jsonResponse(newUser, 201);
  }

  const adminUserMatch = path.match(/^\/api\/v1\/admin\/users\/([^/]+)$/);
  if (adminUserMatch) {
    const userId = adminUserMatch[1];
    const user = db.users.find((u) => u.id === userId);
    if (!user) return jsonResponse({ detail: 'User not found' }, 404);

    if (method === 'GET') return jsonResponse(user);
    if (method === 'PUT') {
      const body = await parseJsonBody(init);
      Object.assign(user, body, { updated_at: nowIso() });
      saveDb(db);
      return jsonResponse(user);
    }
    if (method === 'DELETE') {
      user.deleted_at = nowIso();
      user.is_active = false;
      saveDb(db);
      return jsonResponse(null, 204);
    }
  }

  // ============================================
  // ML MODELS (/api/v1/ml-models)
  // ============================================
  if (path === '/api/v1/ml-models' && method === 'GET') {
    return jsonResponse({
      models: db.mlModels,
      total: db.mlModels.length,
      skip: 0,
      limit: 50,
    });
  }

  if (path === '/api/v1/ml-models/active' && method === 'GET') {
    const active = db.mlModels.find((m) => m.is_active) || null;
    return jsonResponse({
      has_active_model: Boolean(active),
      model: active,
      simulation_mode: !active,
    });
  }

  if (path === '/api/v1/ml-models' && method === 'POST') {
    const now = nowIso();
    let name = 'Nuevo Modelo IA';
    let version = '1.0.0';
    if (init?.body instanceof FormData) {
      name = String(init.body.get('name') || name);
      version = String(init.body.get('version') || version);
    }
    const newModel: MLModel = {
      id: `mdl-${Date.now()}`,
      name,
      description: 'Modelo cargado desde el panel de administración',
      version,
      model_type: 'classification',
      model_format: 'onnx',
      file_path: `/models/${name.toLowerCase().replace(/\s+/g, '_')}.onnx`,
      file_size: 12400000,
      file_hash: 'a1b2c3d4e5f6',
      input_shape: { width: 224, height: 224, channels: 3 },
      labels: ['negative', 'positive'],
      preprocessing: { normalize: true, resize_mode: 'bilinear' },
      is_active: false,
      offline_enabled: true,
      accuracy: 0.91,
      precision_score: 0.9,
      recall: 0.92,
      f1_score: 0.91,
      training_date: now,
      test_results: null,
      last_tested_at: null,
      created_by: 'usr-admin-001',
      created_at: now,
      updated_at: now,
    };
    db.mlModels.unshift(newModel);
    saveDb(db);
    return jsonResponse(newModel, 201);
  }

  const mlModelActionMatch = path.match(/^\/api\/v1\/ml-models\/([^/]+)\/(activate|deactivate|test|tests|download-info)$/);
  if (mlModelActionMatch) {
    const [, modelId, action] = mlModelActionMatch;
    const model = db.mlModels.find((m) => m.id === modelId);
    if (!model) return jsonResponse({ detail: 'Model not found' }, 404);

    if (action === 'activate' && method === 'POST') {
      db.mlModels.forEach((m) => {
        m.is_active = m.id === modelId;
      });
      model.updated_at = nowIso();
      saveDb(db);
      return jsonResponse(model);
    }

    if (action === 'deactivate' && method === 'POST') {
      model.is_active = false;
      model.updated_at = nowIso();
      saveDb(db);
      return jsonResponse(model);
    }

    if (action === 'test' && method === 'POST') {
      const now = nowIso();
      const testItem: MLModelTest = {
        id: `tst-${Date.now()}`,
        model_id: modelId,
        test_image_path: '/uploads/tests/conjunctiva_test.jpg',
        expected_label: 'negative',
        predicted_label: 'negative',
        confidence: 0.93,
        all_predictions: [
          { label: 'negative', confidence: 0.93 },
          { label: 'positive', confidence: 0.07 },
        ],
        inference_time_ms: 34.2,
        tested_by: 'usr-admin-001',
        created_at: now,
      };
      if (!db.mlTests[modelId]) db.mlTests[modelId] = [];
      db.mlTests[modelId].unshift(testItem);
      model.last_tested_at = now;
      saveDb(db);
      return jsonResponse(testItem);
    }

    if (action === 'tests' && method === 'GET') {
      const tests = db.mlTests[modelId] || [];
      return jsonResponse({ tests, total: tests.length, skip: 0, limit: 20 });
    }

    if (action === 'download-info' && method === 'GET') {
      return jsonResponse({
        id: model.id,
        name: model.name,
        version: model.version,
        model_format: model.model_format,
        file_size: model.file_size,
        file_hash: model.file_hash,
        download_url: `/api/v1/ml-models/${model.id}/download`,
        input_shape: model.input_shape,
        labels: model.labels,
        preprocessing: model.preprocessing,
      });
    }
  }

  const mlModelMatch = path.match(/^\/api\/v1\/ml-models\/([^/]+)$/);
  if (mlModelMatch) {
    const modelId = mlModelMatch[1];
    const idx = db.mlModels.findIndex((m) => m.id === modelId);
    if (idx === -1) return jsonResponse({ detail: 'Model not found' }, 404);
    if (method === 'GET') return jsonResponse(db.mlModels[idx]);
    if (method === 'PUT') {
      const body = await parseJsonBody(init);
      db.mlModels[idx] = { ...db.mlModels[idx], ...body, updated_at: nowIso() };
      saveDb(db);
      return jsonResponse(db.mlModels[idx]);
    }
    if (method === 'DELETE') {
      db.mlModels.splice(idx, 1);
      saveDb(db);
      return jsonResponse(null, 204);
    }
  }

  // ============================================
  // REPORTS (/api/v1/reports/*)
  // ============================================
  if (path === '/api/v1/reports/overview' && method === 'GET') {
    const pos = db.evaluations.filter((e) => e.diagnosis === 'positive').length;
    const neg = db.evaluations.filter((e) => e.diagnosis === 'negative').length;
    const sim = db.evaluations.filter((e) => e.is_simulation).length;
    return jsonResponse({
      total_users: db.users.filter((u) => !u.deleted_at).length,
      total_children: db.children.filter((c) => c.is_active).length,
      total_evaluations: db.evaluations.length,
      positive_evaluations: pos,
      negative_evaluations: neg,
      simulation_evaluations: sim,
      active_users_last_30_days: db.users.filter((u) => u.is_active).length,
    });
  }

  if (path === '/api/v1/reports/evaluations' && method === 'GET') {
    const total = db.evaluations.length || 1;
    const avgProb =
      db.evaluations.reduce((acc, e) => acc + e.probability, 0) / total;
    return jsonResponse({
      by_diagnosis: {
        positive: db.evaluations.filter((e) => e.diagnosis === 'positive').length,
        negative: db.evaluations.filter((e) => e.diagnosis === 'negative').length,
      },
      by_risk_level: {
        very_low: db.evaluations.filter((e) => e.risk_level === 'very_low').length,
        low: db.evaluations.filter((e) => e.risk_level === 'low').length,
        medium: db.evaluations.filter((e) => e.risk_level === 'medium').length,
        high: db.evaluations.filter((e) => e.risk_level === 'high').length,
      },
      by_month: [
        { month: '2026-08', count: 2 },
        { month: '2026-09', count: 3 },
        { month: '2026-10', count: db.evaluations.length },
      ],
      average_probability: Number(avgProb.toFixed(1)),
      total: db.evaluations.length,
    });
  }

  if (path === '/api/v1/reports/users' && method === 'GET') {
    const activeUsers = db.users.filter((u) => !u.deleted_at);
    return jsonResponse({
      by_role: {
        parent: activeUsers.filter((u) => u.role === 'parent').length,
        health_tech: activeUsers.filter((u) => u.role === 'health_tech').length,
        nutritionist: activeUsers.filter((u) => u.role === 'nutritionist').length,
        researcher: activeUsers.filter((u) => u.role === 'researcher').length,
        admin: activeUsers.filter((u) => u.role === 'admin').length,
      },
      active_count: activeUsers.filter((u) => u.is_active).length,
      inactive_count: activeUsers.filter((u) => !u.is_active).length,
      new_users_last_30_days: activeUsers.length,
      total: activeUsers.length,
    });
  }

  if (path === '/api/v1/reports/children' && method === 'GET') {
    const activeChildren = db.children.filter((c) => c.is_active);
    return jsonResponse({
      total: activeChildren.length,
      by_gender: {
        male: activeChildren.filter((c) => c.gender === 'male').length,
        female: activeChildren.filter((c) => c.gender === 'female').length,
        other: activeChildren.filter((c) => c.gender === 'other').length,
      },
      by_age_group: [
        { range: '2-5 años', count: 1 },
        { range: '6-11 años', count: 1 },
        { range: '12-18 años', count: 0 },
      ],
      with_consent: activeChildren.filter((c) => c.consent_given).length,
    });
  }

  if (path === '/api/v1/reports/trends' && method === 'GET') {
    const period = searchParams.get('period') || 'month';
    return jsonResponse({
      evaluations_by_period: [
        { date: '2026-08', count: 2 },
        { date: '2026-09', count: 3 },
        { date: '2026-10', count: db.evaluations.length },
      ],
      registrations_by_period: [
        { date: '2026-08', count: 1 },
        { date: '2026-09', count: 2 },
        { date: '2026-10', count: db.users.length },
      ],
      period_type: period,
    });
  }

  return jsonResponse({ message: 'OK' });
}

let isInstalled = false;
const nativeFetch: typeof fetch | undefined =
  typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : undefined;

export async function appFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const urlStr =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;

  const isApiCall = urlStr.includes('/api/v1/') || urlStr.endsWith('/health');

  if (isApiCall) {
    const isRemoteWebPreview =
      typeof window !== 'undefined' &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1';

    const targetsLocalBackend =
      urlStr.includes('localhost:8000') ||
      urlStr.includes('127.0.0.1:8000') ||
      urlStr.includes(':8000/api/v1/');

    if (isRemoteWebPreview && targetsLocalBackend) {
      return handleMockApiRequest(urlStr, init);
    }

    if (nativeFetch) {
      try {
        return await nativeFetch(input, init);
      } catch {
        return handleMockApiRequest(urlStr, init);
      }
    }

    return handleMockApiRequest(urlStr, init);
  }

  if (nativeFetch) {
    return nativeFetch(input, init);
  }

  return handleMockApiRequest(urlStr, init);
}

export function installMockBackendInterceptor(): void {
  if (isInstalled) return;
  isInstalled = true;

  try {
    Object.defineProperty(globalThis, 'fetch', {
      value: appFetch,
      writable: true,
      configurable: true,
    });
  } catch {
    // In environments where window.fetch is non-configurable or getter-only,
    // modules use appFetch directly.
  }
}

