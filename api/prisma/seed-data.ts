export interface SeedTransaction {
  type: 'INCOME' | 'EXPENSE';
  amount: number;
  category: string;
  note: string | null;
  transactionDate: Date;
}

// เริ่มที่วันอาทิตย์ วันหยุดสุดสัปดาห์ใช้เงินน้อยกว่า วันศุกร์เป็นมื้อเย็นใหญ่
const FOOD_BY_WEEKDAY = [120, 60, 75, 80, 90, 150, 110];
const FOOD_NOTE_BY_WEEKDAY = [
  'ข้าวผัด',
  'ข้าวเที่ยง',
  'ข้าวเย็น',
  'กาแฟและขนม',
  'ข้าวกล่อง',
  'มื้อเย็นนอกบ้าน',
  'มื้อกลางวัน',
];
const TRANSPORT_BY_WEEKDAY = [0, 50, 44, 50, 44, 50, 0];

// สามเดือนก่อน `today` โดยจำกัดวันไว้ไม่เกินสิ้นเดือนนั้น:
// 31 พ.ค. -> 28 ก.พ. และ 31 พ.ค. 2028 -> 29 ก.พ. 2028
function windowStart(today: Date): Date {
  const year = today.getFullYear();
  const month = today.getMonth() - 3;
  const lastDay = new Date(year, month + 1, 0).getDate();

  return new Date(year, month, Math.min(today.getDate(), lastDay));
}

// คอลัมน์ date ไม่มีเวลา เก็บวันตามปฏิทินท้องถิ่นเป็นเที่ยงคืน UTC เพื่อให้
// API คืนวันเดิมไม่ว่า timezone ของเซิร์ฟเวอร์จะเป็นอะไร
function utcMidnight(date: Date): Date {
  return new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
}

function add(
  transactions: SeedTransaction[],
  transactionDate: Date,
  type: SeedTransaction['type'],
  amount: number,
  category: string,
  note: string | null,
): void {
  transactions.push({ type, amount, category, note, transactionDate });
}

// ประวัติสามเดือนคงที่สิ้นสุดที่ `today` ทั้งรายรับและรายจ่าย ไม่มีความสุ่ม
// รันซ้ำในวันเดิมจึงได้แถวเดิม
export function buildSeedTransactions(today: Date): SeedTransaction[] {
  const start = windowStart(today);
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const transactions: SeedTransaction[] = [];

  for (
    let day = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    day <= end;
    day.setDate(day.getDate() + 1)
  ) {
    const transactionDate = utcMidnight(day);
    const dayOfMonth = day.getDate();
    const weekday = day.getDay();

    if (dayOfMonth === 1) {
      add(
        transactions,
        transactionDate,
        'INCOME',
        30000,
        'เงินเดือน',
        'เงินเดือนประจำเดือน',
      );
    }

    if (dayOfMonth === 5) {
      add(transactions, transactionDate, 'EXPENSE', 12000, 'ค่าเช่า', 'ค่าเช่าบ้าน');
    }

    if (dayOfMonth === 10) {
      add(
        transactions,
        transactionDate,
        'EXPENSE',
        1450.5,
        'สาธารณูปโภค',
        'ค่าน้ำค่าไฟ',
      );
    }

    // ค่าอาหารเกือบทุกวัน: ทุกวันก็นับว่าเกือบทุกวัน และยังทำให้วันแรกกับ
    // วันสุดท้ายของช่วงอยู่ในประวัติด้วย
    add(
      transactions,
      transactionDate,
      'EXPENSE',
      FOOD_BY_WEEKDAY[weekday],
      'อาหาร',
      FOOD_NOTE_BY_WEEKDAY[weekday],
    );

    if (weekday >= 1 && weekday <= 5) {
      add(
        transactions,
        transactionDate,
        'EXPENSE',
        TRANSPORT_BY_WEEKDAY[weekday],
        'เดินทาง',
        'รถไฟฟ้า',
      );
    }

    if (dayOfMonth === 15) {
      add(
        transactions,
        transactionDate,
        'EXPENSE',
        599,
        'อินเทอร์เน็ต',
        'ค่าอินเทอร์เน็ต',
      );
    }

    if (dayOfMonth === 20) {
      add(
        transactions,
        transactionDate,
        'EXPENSE',
        350.5,
        'ของใช้',
        'ของใช้ในบ้าน',
      );
    }

    if (dayOfMonth === 25) {
      add(
        transactions,
        transactionDate,
        'INCOME',
        250,
        'รายได้อื่น',
        'ขายของมือสอง',
      );
    }
  }

  return transactions;
}
