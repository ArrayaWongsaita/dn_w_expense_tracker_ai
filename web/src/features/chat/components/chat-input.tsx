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

export function ChatInput() {
  const send = useChatStore((state) => state.send);
  const busy = useChatStore((state) => state.busy);
  const approval = useChatStore((state) => state.approval);
  const form = useForm<ChatMessageFormValues>({
    resolver: zodResolver(chatMessageSchema),
    mode: 'onChange',
    defaultValues: { text: '' },
  });
  const composing = useRef(false);

  const { isSubmitting } = form.formState;
  const text = useWatch({ control: form.control, name: 'text' });
  const canSend = !busy && !approval && !isSubmitting && text.trim().length > 0;

  function onSubmit(values: ChatMessageFormValues): void {
    const sent = send(values.text);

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
