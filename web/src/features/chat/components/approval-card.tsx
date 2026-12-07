'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { formatAmount, formatDate } from '@/features/transaction/format';
import type { Transaction } from '@/features/transaction/types';
import { cn } from '@/lib/utils';
import { useChatStore } from '../store/chat.store';
import type { ChatAction, ChatApproval, ChatDecision } from '../types';

// field ที่การเขียนหนึ่งครั้งส่งมาได้ เรียงตามลำดับที่การ์ดแสดง
const FIELD_ORDER = [
  'transactionDate',
  'type',
  'amount',
  'category',
  'note',
] as const;

type ActionField = (typeof FIELD_ORDER)[number];

const FIELD_LABEL: Record<ActionField, string> = {
  transactionDate: 'วันที่',
  type: 'ประเภท',
  amount: 'จำนวนเงิน',
  category: 'หมวดหมู่',
  note: 'หมายเหตุ',
};

const TOOL_TITLE: Record<ChatAction['tool'], string> = {
  create_transaction: 'เพิ่มรายการ',
  update_transaction: 'แก้ไขรายการ',
  delete_transaction: 'ลบรายการ',
};

const NOT_FOUND = 'ไม่พบรายการ';
const EMPTY_VALUE = 'ไม่ระบุ';

interface Row {
  label: string;
  value: string;
  // เป็น undefined เมื่อ field นี้ไม่ได้อยู่ในการเทียบ (create, delete) นอกนั้น
  // บอกว่า field นี้คือส่วนที่ update เปลี่ยนหรือไม่
  changed?: boolean;
}

// ค่ามาเป็น JSON ที่ไม่น่าไว้ใจจากโมเดล แต่ละค่าจึงถูกจำกัดชนิดก่อนแสดง ที่นี่ไม่
// พิมพ์ id ออกมาเลย เพราะการ์ดไว้ใช้ตัดสินใจ ไม่ใช่ไว้อ่าน tool call
function display(field: ActionField, value: unknown): string {
  switch (field) {
    case 'type':
      if (value === 'INCOME') {
        return 'รายรับ';
      }
      return value === 'EXPENSE' ? 'รายจ่าย' : EMPTY_VALUE;
    case 'amount':
      return typeof value === 'number' ? formatAmount(value) : EMPTY_VALUE;
    case 'transactionDate':
      // รับเฉพาะรูปแบบวันเท่านั้น ค่าอื่นจะทำให้ formatDate ได้วันที่ที่ไม่ถูกต้อง
      return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? formatDate(value)
        : EMPTY_VALUE;
    case 'category':
      return typeof value === 'string' && value.length > 0
        ? value
        : EMPTY_VALUE;
    case 'note':
      // null คือการล้างบันทึก ซึ่งที่นี่อ่านเป็น "ไม่ระบุ"
      return typeof value === 'string' && value.length > 0
        ? value
        : EMPTY_VALUE;
  }
}

function rowsFromArgs(args: Record<string, unknown>): Row[] {
  return FIELD_ORDER.filter((field) => args[field] !== undefined).map(
    (field) => ({
      label: FIELD_LABEL[field],
      value: display(field, args[field]),
    }),
  );
}

// แสดงทั้งแถว ผู้ใช้จึงบอกได้ว่ากำลังเปลี่ยนรายการไหน: field ที่เปลี่ยนอ่านเป็น
// "เดิม → ใหม่" ส่วนที่เหลือคงสีจางไว้ตามเดิม ค่าที่ agent ส่งมาแต่ไม่ได้เปลี่ยน
// จริงก็นับว่าไม่เปลี่ยน
function rowsFromChange(
  args: Record<string, unknown>,
  current: Transaction,
): Row[] {
  return FIELD_ORDER.map((field) => {
    const label = FIELD_LABEL[field];
    const oldText = display(field, current[field]);

    if (args[field] === undefined) {
      return { label, value: oldText, changed: false };
    }

    const newText = display(field, args[field]);

    return newText === oldText
      ? { label, value: oldText, changed: false }
      : { label, value: `${oldText} → ${newText}`, changed: true };
  });
}

// แถวที่จะหายไป
function rowsFromTransaction(current: Transaction): Row[] {
  return FIELD_ORDER.map((field) => ({
    label: FIELD_LABEL[field],
    value: display(field, current[field]),
  }));
}

// แถวที่ API หาไม่เจอ (id ของผู้ใช้อื่น หรือถูกลบไปแล้ว) ไม่มีค่าให้แสดง แต่
// ผู้ใช้ยังตอบได้อยู่
function describe(action: ChatAction): { rows: Row[]; missing: boolean } {
  if (action.tool === 'create_transaction') {
    return { rows: rowsFromArgs(action.args), missing: false };
  }

  if (action.current === null) {
    return { rows: [], missing: true };
  }

  return {
    rows:
      action.tool === 'update_transaction'
        ? rowsFromChange(action.args, action.current)
        : rowsFromTransaction(action.current),
    missing: false,
  };
}

function ActionValues({ rows }: { rows: Row[] }) {
  return (
    <dl className="flex flex-col gap-1 text-sm">
      {rows.map((row) => (
        <div key={row.label} className="flex justify-between gap-2">
          <dt className="shrink-0 text-muted-foreground">{row.label}</dt>
          <dd
            className={cn(
              'text-right break-words',
              // undefined หมายถึง field นี้ไม่ได้อยู่ในการเทียบ
              row.changed === true && 'font-medium',
              row.changed === false && 'text-muted-foreground',
            )}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// คำขออนุมัติหนึ่งครั้งจากผู้ใช้ ถ้ามี action เดียว สองปุ่มจะตอบให้ทันที ถ้ามี
// หลายอันผู้ใช้ต้องเลือกทีละอันแล้วยืนยันครั้งเดียว เพราะ chat:decide รับ
// decisions เป็นลิสต์เดียวสำหรับทั้งคำขอ
export function ApprovalCard({ approval }: { approval: ChatApproval }) {
  const decide = useChatStore((state) => state.decide);
  const busy = useChatStore((state) => state.busy);
  const stateVersion = useChatStore((state) => state.stateVersion);
  // บนจอกว้างยังมี panel ค้างอยู่ข้างหลังสำเนาใน sheet id ของ radio จึงต้องมี
  // prefix ต่างกันในแต่ละอินสแตนซ์: การคลิก label ต้องไปถึงการ์ดของตัวเอง ไม่ใช่
  // ใบที่ซ่อนอยู่
  const instanceId = useId();
  const [decisions, setDecisions] = useState<(ChatDecision | null)[]>(() =>
    approval.actions.map(() => null),
  );
  // ปิดหลังส่งไปแล้วและ API รับแล้ว เพราะมันใช้คำตัดสินไปแล้ว และจะตอบครั้งที่สอง
  // ด้วย NO_PENDING_APPROVAL
  const [sent, setSent] = useState(false);
  // chat:state ที่การ์ดใบนี้ตอบไป ถ้ามีอันใหม่กว่าที่ยังมีคำขอนี้อยู่ แปลว่าคำ
  // ตัดสินไปไม่ถึง
  const answeredAt = useRef<number | null>(null);

  useEffect(() => {
    if (!sent || busy) {
      return;
    }

    if (answeredAt.current === stateVersion) {
      return;
    }

    // state ที่ใหม่กว่ายังเห็นคำขอนี้ค้างอยู่ แปลว่าคำตอบหายไประหว่างทาง (socket
    // หลุด, ต่อใหม่) ปล่อยให้ผู้ใช้ตอบอีกครั้ง
    setSent(false);
  }, [sent, busy, stateVersion]);

  const chosen = decisions.filter(
    (decision): decision is ChatDecision => decision !== null,
  );
  const complete = chosen.length === approval.actions.length;
  const single = approval.actions.length === 1;

  function submit(list: ChatDecision[]): void {
    answeredAt.current = stateVersion;
    setSent(true);

    void decide(list).then((accepted) => {
      // ถูกปฏิเสธ (กำลังยุ่ง, ถูกตัดสินที่อื่น) หรือไม่มี ack กลับมา: การ์ดต้องยัง
      // ตอบได้อยู่ ดีกว่าอ้างว่าส่งคำตอบไปแล้ว
      if (!accepted) {
        setSent(false);
      }
    });
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border p-2.5">
      <p className="text-sm font-medium">ขออนุญาตทำรายการ</p>
      <ul className="flex flex-col gap-3">
        {approval.actions.map((action, index) => {
          const { rows, missing } = describe(action);
          const values = missing ? (
            <p className="text-sm text-muted-foreground">{NOT_FOUND}</p>
          ) : (
            <ActionValues rows={rows} />
          );
          const approveId = `${instanceId}-${index}-approve`;
          const rejectId = `${instanceId}-${index}-reject`;

          return (
            <li
              key={`${approval.id}-${index}`}
              className="flex flex-col gap-1.5"
            >
              {single ? (
                <>
                  <p className="text-sm font-medium">
                    {TOOL_TITLE[action.tool]}
                  </p>
                  {values}
                </>
              ) : (
                <FieldSet className="gap-1.5">
                  <FieldLegend variant="label">
                    {TOOL_TITLE[action.tool]}
                  </FieldLegend>
                  {values}
                  <RadioGroup
                    value={decisions[index] ?? ''}
                    onValueChange={(value) =>
                      setDecisions((current) =>
                        current.map((decision, position) =>
                          position === index
                            ? (value as ChatDecision)
                            : decision,
                        ),
                      )
                    }
                    disabled={sent}
                    aria-label={TOOL_TITLE[action.tool]}
                  >
                    <Field orientation="horizontal">
                      <RadioGroupItem value="approve" id={approveId} />
                      <FieldLabel htmlFor={approveId}>อนุญาต</FieldLabel>
                    </Field>
                    <Field orientation="horizontal">
                      <RadioGroupItem value="reject" id={rejectId} />
                      <FieldLabel htmlFor={rejectId}>ไม่อนุญาต</FieldLabel>
                    </Field>
                  </RadioGroup>
                </FieldSet>
              )}
            </li>
          );
        })}
      </ul>
      {sent ? (
        <p className="text-sm text-muted-foreground">ส่งคำตอบแล้ว</p>
      ) : single ? (
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => submit(['reject'])}
          >
            ไม่อนุญาต
          </Button>
          <Button type="button" size="sm" onClick={() => submit(['approve'])}>
            อนุญาต
          </Button>
        </div>
      ) : (
        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            disabled={!complete}
            onClick={() => submit(chosen)}
          >
            ยืนยัน
          </Button>
        </div>
      )}
    </div>
  );
}
