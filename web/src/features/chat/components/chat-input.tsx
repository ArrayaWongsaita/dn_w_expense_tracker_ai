'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { SendIcon } from 'lucide-react';
import { useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Field, FieldError } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import {
  CHAT_MAX_LENGTH,
  chatMessageSchema,
  type ChatMessageFormValues,
} from '../schemas/chat-message.schema';
import { useChatStore } from '../store/chat.store';

// Enter คือส่ง Shift+Enter คือขึ้นบรรทัดใหม่ ฟอร์มตรวจด้วย schema เดียวกับที่ store
// ใช้ จึงไม่มีกฎซ้ำสองที่
export function ChatInput() {
  const send = useChatStore((state) => state.send);
  const busy = useChatStore((state) => state.busy);
  const approval = useChatStore((state) => state.approval);
  const form = useForm<ChatMessageFormValues>({
    resolver: zodResolver(chatMessageSchema),
    // ตรวจทุกครั้งที่พิมพ์ ข้อความยาวเกินจึงเตือนทันที
    mode: 'onChange',
    defaultValues: { text: '' },
  });
  // คำภาษาไทยพิมพ์ผ่าน IME และบางเบราว์เซอร์รายงาน Enter ตั้งแต่ยัง compose อยู่
  // ถ้าส่งตอนนั้นคำจะถูกตัดขาด
  const composing = useRef(false);

  const { isSubmitting } = form.formState;
  const text = useWatch({ control: form.control, name: 'text' });
  const canSend = !busy && !approval && !isSubmitting && text.trim().length > 0;

  function onSubmit(values: ChatMessageFormValues): void {
    const sent = send(values.text);

    // ถ้าได้ false ข้อความยังอยู่ ผู้ใช้จึงแก้ได้แทนที่จะต้องพิมพ์ใหม่
    if (sent) {
      form.reset({ text: '' });
    }
  }

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex items-start gap-2"
    >
      <Controller
        name="text"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="flex-1">
            <Textarea
              {...field}
              onKeyDown={(event) => {
                if (
                  event.key !== 'Enter' ||
                  event.shiftKey ||
                  composing.current ||
                  event.nativeEvent.isComposing
                ) {
                  return;
                }

                event.preventDefault();

                if (canSend) {
                  void form.handleSubmit(onSubmit)();
                }
              }}
              onCompositionStart={() => {
                composing.current = true;
              }}
              onCompositionEnd={() => {
                composing.current = false;
              }}
              rows={2}
              placeholder="พิมพ์ข้อความ…"
              aria-label="ข้อความถึงผู้ช่วย"
              aria-invalid={fieldState.invalid}
              className="max-h-32 min-h-16 resize-none"
            />
            {/* ตัวนับขึ้นเฉพาะเมื่อยาวเกิน ส่วนกรณีว่างไม่ต้องฟ้อง เพราะปุ่มส่งถูกปิดอยู่ */}
            {text.length > CHAT_MAX_LENGTH && fieldState.error && (
              <FieldError errors={[fieldState.error]} />
            )}
          </Field>
        )}
      />
      <Button
        type="submit"
        size="icon"
        aria-label="ส่งข้อความ"
        disabled={!canSend}
      >
        {isSubmitting ? <Spinner /> : <SendIcon />}
      </Button>
    </form>
  );
}
