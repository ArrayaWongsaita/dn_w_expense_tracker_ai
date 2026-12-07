'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { CONNECTION_ERROR, setServerErrors } from '@/lib/form';
import { loginAction, type LoginActionResult } from '../actions/login.action';
import {
  loginSchema,
  type LoginFormInput,
  type LoginFormValues,
} from '../schemas/login.schema';

export function LoginForm() {
  const form = useForm<LoginFormInput, unknown, LoginFormValues>({
    resolver: zodResolver(loginSchema),
    // ตรวจ field ตอนที่ผู้ใช้เลื่อนออกจากช่องนั้นก่อน แล้วค่อยตรวจทุกครั้งที่แก้
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  });
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function onSubmit(values: LoginFormValues) {
    startTransition(async () => {
      let result: LoginActionResult;

      try {
        result = await loginAction(values);
      } catch (error) {
        // แสดงในฟอร์มแทนที่จะปล่อยให้ error boundary จัดการ
        console.error(error);
        form.setError('root.server', { message: CONNECTION_ERROR });
        return;
      }

      if (result.ok) {
        // เรียก push ใน startTransition เพื่อให้ isPending เป็น true ไปจนกว่า
        // หน้า home จะ render เสร็จ
        startTransition(() => router.push('/'));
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
              <FieldLabel htmlFor={field.name}>รหัสผ่าน</FieldLabel>
              <Input
                {...field}
                id={field.name}
                type="password"
                autoComplete="current-password"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending && <Spinner data-icon="inline-start" />}
          เข้าสู่ระบบ
        </Button>
      </FieldGroup>
    </form>
  );
}
