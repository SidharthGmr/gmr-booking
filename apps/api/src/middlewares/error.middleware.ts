import { Prisma } from '@prisma/client';
import { ApiErrorResponse } from '@taxi/shared';
import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { AppError } from '../utils/app-error';

export const notFoundHandler = (req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(404, `Route ${req.method} ${req.originalUrl} not found`, 'ROUTE_NOT_FOUND'));
};

const fromPrisma = (error: Prisma.PrismaClientKnownRequestError): AppError => {
  switch (error.code) {
    case 'P2002': {
      const target = (error.meta?.target as string[] | undefined)?.join(', ') ?? 'field';
      return AppError.conflict(`A record with this ${target} already exists`);
    }
    case 'P2025':
      return AppError.notFound('Record');
    case 'P2003':
      return AppError.conflict('This record is referenced by other data and cannot be changed');
    default:
      return new AppError(500, 'Database error', 'DATABASE_ERROR');
  }
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  let error: AppError;

  if (err instanceof AppError) {
    error = err;
  } else if (err instanceof ZodError) {
    error = new AppError(
      400,
      'Please check the highlighted fields',
      'VALIDATION_ERROR',
      err.issues.map((i) => ({ field: i.path.join('.') || 'body', message: i.message })),
    );
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    error = fromPrisma(err);
  } else if (err instanceof SyntaxError && 'body' in err) {
    error = AppError.badRequest('Malformed JSON body');
  } else {
    error = new AppError(500, 'Something went wrong. Please try again.', 'INTERNAL_ERROR');
  }

  if (error.statusCode >= 500) {
    // eslint-disable-next-line no-console
    console.error('[error]', err);
  }

  const body: ApiErrorResponse & { stack?: string } = {
    success: false,
    message: error.message,
    code: error.code,
    ...(error.errors && { errors: error.errors }),
    ...(env.isDevelopment && error.statusCode >= 500 && err instanceof Error && { stack: err.stack }),
  };
  res.status(error.statusCode).json(body);
};
