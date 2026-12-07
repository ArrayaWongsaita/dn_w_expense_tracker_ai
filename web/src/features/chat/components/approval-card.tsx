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

// The fields a write can carry, in the order the card shows them.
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
  // undefined when the field is not being compared (create, delete); otherwise
  // whether this field is the part the update changes.
  changed?: boolean;
}

// Values arrive as untrusted JSON from the model, so each one is narrowed before
// it is shown. Nothing here prints an id: the card is for deciding, not for
// reading the tool call.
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
      // A day only; anything else would make formatDate produce an invalid date.
      return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? formatDate(value)
        : EMPTY_VALUE;
    case 'category':
      return typeof value === 'string' && value.length > 0
        ? value
        : EMPTY_VALUE;
    case 'note':
      // null clears the note, which reads as "not set" here.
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

// The whole row, so the user can tell which transaction is being changed: a
// changed field reads "เดิม → ใหม่", the rest stay muted as they are. A value the
// agent sent but did not actually change counts as unchanged.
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

// The row that will be gone.
function rowsFromTransaction(current: Transaction): Row[] {
  return FIELD_ORDER.map((field) => ({
    label: FIELD_LABEL[field],
    value: display(field, current[field]),
  }));
}

// A row the API could not find (another user's id, or one already deleted) has
// no values to show, but the user still gets to answer.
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
              // undefined means the field is not part of a comparison.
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

// One request for the user's approval. With a single action the two buttons
// answer straight away; with several the user decides each one and confirms
// once, because chat:decide takes one list of decisions for the whole request.
export function ApprovalCard({ approval }: { approval: ChatApproval }) {
  const decide = useChatStore((state) => state.decide);
  const busy = useChatStore((state) => state.busy);
  const stateVersion = useChatStore((state) => state.stateVersion);
  // The wide screen keeps a panel mounted behind the sheet's copy, so the radio
  // ids need a prefix per instance: a label click has to reach its own card, not
  // the hidden one.
  const instanceId = useId();
  const [decisions, setDecisions] = useState<(ChatDecision | null)[]>(() =>
    approval.actions.map(() => null),
  );
  // Disabled after a send that the API accepted: it applies the decisions and
  // would answer a second attempt with NO_PENDING_APPROVAL.
  const [sent, setSent] = useState(false);
  // The chat:state this card answered. A newer one that still carries the
  // request means the decision never landed.
  const answeredAt = useRef<number | null>(null);

  useEffect(() => {
    if (!sent || busy) {
      return;
    }

    if (answeredAt.current === stateVersion) {
      return;
    }

    // A newer state still shows this request as pending: the answer was lost on
    // the way (a dropped socket, a reconnect). Let the user give it again.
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
      // Refused (busy, decided elsewhere) or never acknowledged: the card must
      // stay answerable rather than claim the answer was sent.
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
