'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { CONNECTION_ERROR, setServerErrors } from '@/lib/form';
import {
  registerAction,
  type RegisterActionResult,
} from '../actions/register.action';
import {
  registerSchema,
  type RegisterFormInput,
  type RegisterFormValues,
} from '../schemas/register.schema';

export function RegisterForm() {
  const form = useForm<RegisterFormInput, unknown, RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    // ตรวจ field ตอนที่ผู้ใช้เลื่อนออกจากช่องนั้นก่อน แล้วค่อยตรวจทุกครั้งที่แก้
    mode: 'onTouched',
    defaultValues: { email: '', password: '', confirmPassword: '' },
  });
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function onSubmit(values: RegisterFormValues) {
    startTransition(async () => {
      let result: RegisterActionResult;

      try {
        result = await registerAction(values);
      } catch (error) {
        // แสดงในฟอร์มแทนที่จะปล่อยให้ error boundary จัดการ
        console.error(error);
        form.setError('root.server', { message: CONNECTION_ERROR });
        return;
      }

      if (result.ok) {
        // นำทางจากตรงนี้แทนการใช้ redirect() ใน action เพราะ redirect ทำให้การ
        // เรียก action ถูก reject ซึ่ง catch ข้างบนจะตีความว่าเป็น connection
        // error ส่วนการเรียก push ใน startTransition ทำให้ isPending เป็น true
        // ไปจนกว่า /login จะ render เสร็จ
        startTransition(() => router.push('/login'));
        return;
      }

      setServerErrors(form.setError, result);
    });
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
        <FormError message={form.formState.errors.root?.server?.message} />
        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>อีเมล</FieldLabel>
              <Input
                {...field}
                id={field.name}
                type="email"
                autoComplete="email"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>รหัสผ่านใหม่</FieldLabel>
              <Input
                {...field}
                onChange={(event) => {
                  field.onChange(event);
                  // อัปเดตข้อความ "รหัสผ่านไม่ตรงกัน" ให้ตรงอยู่เสมอ แต่ทำเฉพาะ
                  // เมื่อผู้ใช้เคยเข้ามาในช่องยืนยันรหัสผ่านแล้ว
                  if (form.getFieldState('confirmPassword').isTouched) {
                    void form.trigger('confirmPassword');
                  }
                }}
                id={field.name}
                type="password"
                autoComplete="new-password"
                aria-invalid={fieldState.invalid}
              />
              <FieldDescription>
                8–128 ตัวอักษร ใช้ได้เฉพาะ A-Z a-z 0-9 และ @ _ !
              </FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="confirmPassword"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>ยืนยันรหัสผ่าน</FieldLabel>
              <Input
                {...field}
                id={field.name}
                type="password"
                autoComplete="new-password"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending && <Spinner data-icon="inline-start" />}
          สมัครใช้งาน
        </Button>
      </FieldGroup>
    </form>
  );
}
