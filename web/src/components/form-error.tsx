import { CircleAlertIcon } from 'lucide-react';
import { Alert, AlertTitle } from '@/components/ui/alert';

// error ของทั้งฟอร์ม (ไม่ใช่ของ field ไหน) แสดงเหนือ field ต่าง ๆ ของมัน
export function FormError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertTitle>{message}</AlertTitle>
    </Alert>
  );
}
