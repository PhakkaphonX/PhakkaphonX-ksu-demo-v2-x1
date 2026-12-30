// H-01: เรียก reportDamage ตัวจริงใน app/actions.ts (สิทธิ์ → กฎสถานะ → เขียน → redirect)
// ไม่ต่อฐานข้อมูลจริง: ใส่ PrismaClient จำลองไว้ใน cache ที่ lib/db.ts ใช้ และจำลองคุกกี้/cache ของ Next
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fiscalYearOf } from '../lib/format.ts';

delete process.env.DATABASE_URL; // กันพลาด: ถ้าหลุดจากตัวจำลอง ต้อง error ไม่ใช่ไปต่อฐานข้อมูลจริง

let status = 'active';
let writes: string[] = [];
const db = {
  $transaction: (fn: (t: unknown) => Promise<unknown>) => fn(db),
  async $queryRawUnsafe(sql: string) {
    if (sql.startsWith('INSERT INTO disposal_cases')) return writes.push(sql), [{ id: 1 }];
    if (sql.includes('FROM assets')) return [{ code: 'CPE', custodian: null, status }];
    if (/FROM (disposal_cases|repairs)/.test(sql)) return [];
    throw new Error(`คำสั่งที่ตัวจำลองไม่รู้จัก: ${sql}`);
  },
  async $executeRawUnsafe(sql: string) {
    writes.push(sql);
    return 1;
  },
};
(globalThis as any).demoPrisma = db;

const require = createRequire(import.meta.url);
const cookies: Record<string, string> = { demo_role: 'branch', demo_branch: 'CPE' };
require('next/headers').cookies = async () => ({ get: (k: string) => (cookies[k] ? { value: cookies[k] } : undefined) });
require('next/cache').revalidatePath = () => {};

async function report(from: string): Promise<string | null> {
  status = from;
  writes = [];
  const { reportDamage } = await import('../app/actions.ts');
  const form = new FormData();
  form.set('asset_id', '7');
  form.set('back', '/assets/7');
  form.set('year', String(fiscalYearOf(new Date())));
  try {
    await reportDamage(form);
    return null;
  } catch (e: any) {
    if (!String(e?.digest).startsWith('NEXT_REDIRECT')) throw e;
    return new URL(e.digest.split(';')[2], 'http://local').searchParams.get('error');
  }
}

test('ส่งฟอร์มแจ้งชำรุดของที่สถานะไม่ให้แจ้ง → ได้ข้อความเตือน และไม่เขียนอะไรเลย', async () => {
  for (const s of ['disposed', 'converted', 'pending_disposal', 'damaged']) {
    assert.equal(await report(s), 'สถานะปัจจุบันของชิ้นนี้แจ้งชำรุดไม่ได้', s);
    assert.deepEqual(writes, [], s);
  }
});

test('ของที่ใช้งานอยู่หรือตรวจไม่พบ → เปิดเรื่องและเปลี่ยนสถานะเป็นชำรุด', async () => {
  for (const s of ['active', 'missing']) {
    assert.equal(await report(s), null, s);
    assert.ok(writes.some(w => w.startsWith('INSERT INTO disposal_cases')), s);
    assert.ok(writes.some(w => w.startsWith("UPDATE assets SET status = 'damaged'")), s);
  }
});
