import {
  BadRequestException,
  type StandardSchemaValidationPipeOptions,
} from '@nestjs/common';

type ExceptionFactory = NonNullable<
  StandardSchemaValidationPipeOptions['exceptionFactory']
>;

export const validationExceptionFactory: ExceptionFactory = (issues) =>
  new BadRequestException({
    code: 'VALIDATION_ERROR',
    message: 'Validation failed',
    details: issues.map((issue) => ({
      // segment ของ path เป็นได้ทั้ง key ธรรมดา หรือ object ที่เก็บ key
      // ไว้ข้างใน
      field: (issue.path ?? [])
        .map((segment) =>
          String(typeof segment === 'object' ? segment.key : segment),
        )
        .join('.'),
      message: issue.message,
    })),
  });
