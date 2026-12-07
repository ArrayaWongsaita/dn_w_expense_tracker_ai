import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { LoginForm } from '@/features/auth/components/login-form';

export const metadata: Metadata = {
  title: 'เข้าสู่ระบบ | Expense Tracker',
};

export default function LoginPage() {
  return (
    <Card>
      <CardHeader className="border-b text-center">
        <CardTitle>เข้าสู่ระบบ</CardTitle>
      </CardHeader>
      <CardContent>
        <LoginForm />
      </CardContent>
      <CardFooter className="justify-center">
        <span className="text-muted-foreground">ยังไม่มีบัญชี?</span>
        <Button variant="link" asChild>
          <Link href="/register">สร้างบัญชีใหม่</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
