// Dry run by default. Never writes the source CSV or publishes original files.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import Papa from 'papaparse';
import { categoryForTopic, normalizeTopic, OPTION_KEYS } from '../src/lib/salvany/catalog.ts';

const source = process.argv.find((arg) => arg.endsWith('.csv'));
if (!source) throw new Error('Uso: npm run quiz:import -- /ruta/preguntas.csv [--apply]');
const root = path.dirname(path.resolve(source));
const raw = await fs.readFile(source, 'utf8');
const parsed = Papa.parse(raw, { header: true, skipEmptyLines: 'greedy', delimiter: ';', transformHeader: (header) => header.replace(/^\uFEFF/, '').trim() });
const badRows = new Set(parsed.errors.map((error) => error.row));
const questions = new Map();
const images = new Map();
const issues = [];
let annulled = 0;
for (const [index, row] of parsed.data.entries()) {
  const label = `${row.anio}/${row.numero_pregunta || 'sin número'} (fila ${index + 2})`;
  if (row.estado === 'anulada' || /anulada/i.test(row.tematica)) { annulled++; continue; }
  const category = categoryForTopic(row.tematica || '');
  const correct = row.opcion_correcta?.trim();
  const options = OPTION_KEYS.flatMap((key) => row[`opcion_${key}`]?.trim() ? [{ key, text: row[`opcion_${key}`].trim() }] : []);
  if (badRows.has(index) || row.estado !== 'completa' || !category || !row.enunciado?.trim() || !OPTION_KEYS.includes(correct) || !options.some((option) => option.key === correct) || options.length < 2 || !/^20\d{2}$/.test(row.anio)) {
    issues.push({ row: index + 2, label, reason: 'Estructura, estado, categoría o respuesta no válidos' });
    continue;
  }
  const imageIds = [];
  let missing = false;
  for (const reference of (row.imagenes_archivo || '').split('|').map((item) => item.trim()).filter(Boolean)) {
    const file = path.resolve(root, reference);
    if (!file.startsWith(`${root}${path.sep}`)) throw new Error(`Ruta fuera de la carpeta de origen: ${label}`);
    try {
      const data = await fs.readFile(file);
      const ext = path.extname(file).toLowerCase();
      const mime = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' }[ext];
      if (!mime) throw new Error('Formato no admitido');
      const id = createHash('sha256').update(data).digest('hex');
      imageIds.push(id);
      images.set(id, { id, data, mime });
    } catch { missing = true; issues.push({ row: index + 2, label, reason: `Imagen no disponible: ${reference}` }); }
  }
  // Image-dependent questions without a local image cannot be played fairly.
  if (!imageIds.length && /\b(?:IMAGEN\s*\d|imagen adjunta|imagen que se (?:muestra|adjunta))\b/i.test(row.enunciado)) {
    missing = true; issues.push({ row: index + 2, label, reason: 'El enunciado requiere una imagen sin referencia local' });
  }
  if (missing) continue;
  const prompt = row.enunciado.trim();
  const id = createHash('sha256').update(`${row.anio}\n${prompt}`).digest('hex');
  questions.set(id, { id, year: Number(row.anio), number: row.numero_pregunta || '', topic: normalizeTopic(row.tematica), category, enabled: true, payload: { prompt, options, correct, images: imageIds } });
}
const summary = { sourceRows: parsed.data.length, playable: questions.size, annulled, quarantined: issues.length, images: images.size, categories: Object.fromEntries([...new Set([...questions.values()].map((q) => q.category))].map((id) => [id, [...questions.values()].filter((q) => q.category === id).length])), issues };
console.log(JSON.stringify(summary, null, 2));
if (!process.argv.includes('--apply')) { console.log('Validación terminada. Añade --apply para importar en DATABASE_URL.'); process.exit(0); }
if (!questions.size) throw new Error('Banco vacío: se cancela la importación.');
try { process.loadEnvFile?.('.env.local'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const { PrismaClient, Prisma } = await import('@prisma/client');
const { PrismaNeon } = await import('@prisma/adapter-neon');
if (!process.env.DATABASE_URL) throw new Error('Falta DATABASE_URL');
const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL }) });
try {
  const allImages = [...images.values()];
  for (let start = 0; start < allImages.length; start += 20) await prisma.quizImage.createMany({ data: allImages.slice(start, start + 20), skipDuplicates: true });
  const allQuestions = [...questions.values()];
  for (let start = 0; start < allQuestions.length; start += 100) {
    const batch = allQuestions.slice(start, start + 100);
    await prisma.$executeRaw(Prisma.sql`INSERT INTO "QuizQuestion" (id, year, number, topic, category, payload, enabled) VALUES ${Prisma.join(batch.map((q) => Prisma.sql`(${q.id}, ${q.year}, ${q.number}, ${q.topic}, ${q.category}, ${JSON.stringify(q.payload)}::jsonb, true)`))} ON CONFLICT (id) DO UPDATE SET year=EXCLUDED.year, number=EXCLUDED.number, topic=EXCLUDED.topic, category=EXCLUDED.category, payload=EXCLUDED.payload, enabled=true`);
  }
  // Disable questions removed from the validated source only after a successful import.
  await prisma.quizQuestion.updateMany({ where: { id: { notIn: [...questions.keys()] } }, data: { enabled: false } });
  console.log(`Importadas ${questions.size} preguntas y ${images.size} imágenes. No se han generado archivos públicos.`);
} finally { await prisma.$disconnect(); }
