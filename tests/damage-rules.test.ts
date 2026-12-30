import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canReportDamage } from '../lib/damage-rules.ts';

// H-01: ของที่จำหน่ายแล้วต้องกลับมาเป็นชำรุดไม่ได้
test('สถานะอื่นนอกจากใช้งาน/ไม่พบ แจ้งชำรุดไม่ได้', () => {
  for (const s of ['disposed', 'converted', 'cancelled', 'pending_disposal', 'damaged']) assert.equal(canReportDamage(s), false, s);
});

test('ใช้งานอยู่หรือตรวจไม่พบ แจ้งชำรุดได้', () => {
  for (const s of ['active', 'missing']) assert.equal(canReportDamage(s), true, s);
});
