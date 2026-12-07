import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { RegisterForm } from '@/features/auth/components/register-form';

export const metadata: Metadata = {
  title: 'สร้างบัญชีใหม่ | Expense Tracker',
};

export default function RegisterPage() {
  return (
    <Card>
      <CardHeader className="border-b text-center">
        <CardTitle>สร้างบัญชีใหม่</CardTitle>
        <CardDescription>ง่ายและรวดเร็ว</CardDescription>
      </CardHeader>
      <CardContent>
        <RegisterForm />
      </CardContent>
      <CardFooter className="justify-center">
        <span className="text-muted-foreground">มีบัญชีอยู่แล้ว?</span>
        <Button variant="link" asChild>
          <Link href="/login">เข้าสู่ระบบ</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
