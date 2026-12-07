'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useEffect, useTransition } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Spinner } from '@/components/ui/spinner';
import { CONNECTION_ERROR, setServerErrors } from '@/lib/form';
import {
  createTransactionAction,
  type CreateTransactionActionResult,
} from '../actions/create-transaction.action';
import {
  createTransactionSchema,
  type CreateTransactionFormInput,
  type CreateTransactionFormValues,
} from '../schemas/create-transaction.schema';

// วันนี้ตาม time zone ของผู้ใช้ ในรูปแบบที่ input วันที่ต้องการ ไม่ใช้
// toISOString() เพราะนั่นคือวันตาม UTC ซึ่งผิดอยู่แล้วสำหรับผู้ใช้ที่ตอนเย็นของ
// เขาเป็นเช้าวันถัดไปของ UTC
function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${now.getFullYear()}-${month}-${day}`;
}

export function TransactionForm() {
  const form = useForm<
    CreateTransactionFormInput,
    unknown,
    CreateTransactionFormValues
  >({
    resolver: zodResolver(createTransactionSchema),
    // ตรวจ field ตอนที่ผู้ใช้เลื่อนออกจากช่องนั้นก่อน แล้วค่อยตรวจทุกครั้งที่แก้
    mode: 'onTouched',
    defaultValues: {
      type: 'EXPENSE',
      amount: '',
      category: '',
      note: '',
      transactionDate: '',
    },
  });
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // ใส่ใน effect ไม่ใช่ใน defaultValues เพราะเซิร์ฟเวอร์ prerender ฟอร์มนี้ และ
  // การอ่านนาฬิกาตอนนั้นทำให้ prerender error (อีกทั้งวันของเซิร์ฟเวอร์อาจไม่ใช่
  // ของผู้ใช้)
  useEffect(() => {
    form.setValue('transactionDate', today());
  }, [form]);

  function onSubmit() {
    startTransition(async () => {
      let result: CreateTransactionActionResult;

      try {
        // ส่งค่าดิบ ๆ ไป จำนวนเงินจึงยังเป็น string ที่ผู้ใช้พิมพ์ แล้ว action จะ
        // parse ด้วย schema ที่ฟอร์มเพิ่ง validate ไป
        result = await createTransactionAction(form.getValues());
      } catch (error) {
        // แสดงในฟอร์มแทนที่จะปล่อยให้ error boundary จัดการ
        console.error(error);
        form.setError('root.server', { message: CONNECTION_ERROR });
        return;
      }

      if (!result.ok) {
        setServerErrors(form.setError, result);
        return;
      }

      // ล้างสิ่งที่พิมพ์ไว้ แต่เก็บชนิดกับวันที่ไว้ เพราะรายการถัดไปมักเป็นวัน
      // เดียวกันและบ่อยครั้งเป็นชนิดเดียวกัน
      form.reset({ ...form.getValues(), amount: '', category: '', note: '' });
      // อยู่ใน startTransition เพื่อให้ isPending คงอยู่จนยอดรวมกับรายการใหม่ขึ้น
      startTransition(() => router.refresh());
    });
  }

  return (
    <Card>
      <CardContent>
        <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <FormError message={form.formState.errors.root?.server?.message} />
            <Controller
              name="type"
              control={form.control}
              render={({ field, fieldState }) => (
                <FieldSet data-invalid={fieldState.invalid}>
                  <FieldLegend variant="label">ชนิด</FieldLegend>
                  <RadioGroup
                    name={field.name}
                    value={field.value}
                    onValueChange={field.onChange}
                    className="flex flex-wrap gap-4"
                  >
                    {/* w-auto: Field เป็น w-full ตามค่าเริ่มต้น ซึ่งจะทำให้แต่ละ
                        ตัวเลือกขึ้นบรรทัดของตัวเอง */}
                    <Field orientation="horizontal" className="w-auto">
                      <RadioGroupItem value="EXPENSE" id="type-expense" />
                      <FieldLabel htmlFor="type-expense">รายจ่าย</FieldLabel>
                    </Field>
                    <Field orientation="horizontal" className="w-auto">
                      <RadioGroupItem value="INCOME" id="type-income" />
                      <FieldLabel htmlFor="type-income">รายรับ</FieldLabel>
                    </Field>
                  </RadioGroup>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </FieldSet>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                name="amount"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>จำนวนเงิน</FieldLabel>
                    {/* ใช้ text input เพราะ number input จะปัดค่าที่ผู้ใช้พิมพ์
                        และปฏิเสธค่าที่ schema ควรเป็นคนรายงาน */}
                    <Input
                      {...field}
                      id={field.name}
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="0.00"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
              <Controller
                name="transactionDate"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>วันที่</FieldLabel>
                    <Input
                      {...field}
                      id={field.name}
                      type="date"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
              <Controller
                name="category"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>หมวดหมู่</FieldLabel>
                    <Input
                      {...field}
                      id={field.name}
                      type="text"
                      autoComplete="off"
                      placeholder="เช่น อาหาร"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
              <Controller
                name="note"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>บันทึก</FieldLabel>
                    <Input
                      {...field}
                      id={field.name}
                      type="text"
                      autoComplete="off"
                      placeholder="ไม่บังคับ"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            </div>
            <Button type="submit" disabled={isPending} className="self-start">
              {isPending && <Spinner data-icon="inline-start" />}
              เพิ่มรายการ
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
