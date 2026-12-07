import 'server-only';

// ใช้ร่วมกันใน action ของ transaction ไม่ใส่ 'use server' เพราะทุก export ของ
// ไฟล์แบบนั้นจะกลายเป็น action ที่เรียกได้ ซึ่งของพวกนี้เป็นแค่ helper

import { z } from 'zod';
import { ApiError } from '@/lib/api';
import { clearAccessToken } from '@/lib/session';
import type { TransactionIdInput } from '../schemas/transaction-id.schema';

// ไม่มี fieldErrors เพราะปุ่มลบไม่มี field ให้ผู้ใช้แก้ ความล้มเหลวทุกกรณีจึง
// เป็นข้อความเดียวสำหรับ toast
export type DeleteTransactionActionResult =
  { ok: true } | { ok: false; formError: string };

const FORM_ERROR = 'ทำรายการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';
const UNAUTHENTICATED = 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่';
const TRANSACTION_NOT_FOUND = 'ไม่พบรายการนี้ อาจถูกลบไปแล้ว';

// ข้อความ toast ที่ปุ่มลบแสดงเมื่อ API ปฏิเสธอะไรก็ตาม
export async function toTransactionActionFailure(
  error: unknown,
  actionName: string,
): Promise<string> {
  if (!(error instanceof ApiError)) {
    console.error(`${actionName}: unexpected error`, typeof error);
    return FORM_ERROR;
  }

  // ห้าม redirect จากใน action (ดู conventions) การลบ cookie ทำให้ Next render
  // หน้าเดิมซ้ำใน response เดียวกัน ซึ่งจะไม่เจอ session แล้วพาผู้ใช้ไป /login
  // ข้อความนี้ไว้ใช้ในจังหวะก่อนหน้านั้น
  if (error.code === 'UNAUTHENTICATED') {
    await clearAccessToken();
    return UNAUTHENTICATED;
  }

  // แท็บอื่น (หรือแถวของ API เอง) ลบไปก่อนแล้ว รายการที่หน้าแสดงอยู่จึงเก่า ซึ่ง
  // เป็นเหตุผลที่ผู้เรียก refresh ไม่ว่ากรณีไหน
  if (error.code === 'TRANSACTION_NOT_FOUND') {
    return TRANSACTION_NOT_FOUND;
  }

  // เอาแค่ status กับ code เพราะ ApiError ไม่มีข้อมูลของ request ติดมา
  console.error(`${actionName}: API error ${error.status} ${error.code}`);
  return FORM_ERROR;
}

// input ไม่ผ่าน schema แปลว่ามีคนเรียกโดยข้ามปุ่มลบไป
export function toInvalidIdFailure(
  error: z.ZodError<TransactionIdInput>,
): DeleteTransactionActionResult {
  const { fieldErrors } = z.flattenError(error);

  return { ok: false, formError: fieldErrors.id?.[0] ?? FORM_ERROR };
}
