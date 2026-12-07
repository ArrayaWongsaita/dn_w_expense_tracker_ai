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

// Today in the user's own time zone, as the date input wants it. Not
// toISOString(): that is the UTC day, which is already the wrong date for
// users whose evening is UTC's next morning.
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
    // Validate a field once the user leaves it, then on every change.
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

  // In an effect, not in defaultValues: the server prerenders this form, and
  // reading the clock then is a prerender error (and the server's day may not
  // be the user's).
  useEffect(() => {
    form.setValue('transactionDate', today());
  }, [form]);

  function onSubmit() {
    startTransition(async () => {
      let result: CreateTransactionActionResult;

      try {
        // The raw values, so the amount is still the string the user typed;
        // the action parses them with the schema the form just validated.
        result = await createTransactionAction(form.getValues());
      } catch (error) {
        // Show it in the form instead of the error boundary.
        console.error(error);
        form.setError('root.server', { message: CONNECTION_ERROR });
        return;
      }

      if (!result.ok) {
        setServerErrors(form.setError, result);
        return;
      }

      // Clear what was typed, keeping the kind and the date: the next entry is
      // usually the same day, and often the same kind.
      form.reset({ ...form.getValues(), amount: '', category: '', note: '' });
      // Inside startTransition so isPending lasts until the new totals and
      // list are up.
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
                    {/* w-auto: Field is w-full by default, which would put
                        each option on its own line. */}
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
                    {/* A text input: a number input would round what the user
                        types and refuse values the schema should report. */}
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
