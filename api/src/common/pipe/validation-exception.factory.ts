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
      // A path segment is either a plain key or an object holding one.
      field: (issue.path ?? [])
        .map((segment) =>
          String(typeof segment === 'object' ? segment.key : segment),
        )
        .join('.'),
      message: issue.message,
    })),
  });
