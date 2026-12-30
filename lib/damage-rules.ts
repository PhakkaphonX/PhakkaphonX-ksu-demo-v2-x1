// กฎ: แจ้งชำรุดได้เฉพาะของที่ใช้งานอยู่หรือตรวจไม่พบ (ตรงกับเงื่อนไขแสดงฟอร์มใน app/assets/[id]/page.tsx)
// ไม่แตะฐานข้อมูล ทดสอบได้ใน tests/damage-rules.test.ts
export const canReportDamage = (status: string): boolean => status === 'active' || status === 'missing';
