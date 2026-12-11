import { Prisma } from '@prisma/client';
import { Request, Response, NextFunction } from 'express';
import { CustomResponse, PlainDto, ResponseErrorDto } from '@cms/types';
import ClientError from '../exceptions/client-error';
import CustomError from '../exceptions/custom-error';
import NotFoundError from '../exceptions/not-found-error';
import logger from '../utils/logger';
import { isProduction } from '../config/env';

// 'brandName' -> 'brand name'
function humanizeModelName(modelName?: string): string {
  if (!modelName) return 'record';
  return modelName.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
}

// P2002 = unique constraint violation. meta looks like
// { modelName: 'Post', target: ['slug'] }
function duplicateRecordMessage(err: Prisma.PrismaClientKnownRequestError): string {
  const target = err.meta?.['target'];
  const fields = Array.isArray(target)
    ? target.filter((c): c is string => typeof c === 'string')
    : typeof target === 'string' && !/_(key|idx)$/.test(target)
      ? [target]
      : [];
  const model = humanizeModelName(err.meta?.['modelName'] as string | undefined);

  if (fields.length === 0) return `This ${model} already exists.`;
  return `A ${model} with this ${fields.join(' and ')} already exists.`;
}

// P2003 = foreign key violation: the body pointed at a parent row that does not exist.
// meta looks like
// { modelName: 'Post', field_name: 'Post_createdById_fkey (index)' }
function missingRelationMessage(err: Prisma.PrismaClientKnownRequestError): string {
  const rawField = err.meta?.['field_name'];
  const fieldName = typeof rawField === 'string' ? rawField : '';
  const modelName = err.meta?.['modelName'] as string | undefined;

  // Reduce the constraint name back to the column the caller actually sent.
  // Older Prisma versions report the bare column instead, which this also handles.
  const columns = fieldName
    .replace(/\s*\(index\)\s*$/, '')
    .replace(/_fkey$/, '')
    .split('_')
    .filter((part) => part && part !== modelName);

  const column = columns[columns.length - 1];
  if (!column) return 'A record referenced by this request does not exist.';

  // 'categoryId' -> 'category', 'brandNameId' -> 'brand name'
  return `The selected ${humanizeModelName(column.replace(/Id$/, ''))} does not exist.`;
}

export default function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  // A duplicate value is bad user input, not a server fault. Prisma's P2002 is
  // not a CustomError, so without this it would fall through as a 500 - and the
  // web client rejects any 500 outright, so the UI could never show the message.
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    err = new ClientError(duplicateRecordMessage(err));
  }

  // A record the caller asked for by id that Prisma could not find is a 404,
  // not a crash. P2025 otherwise reaches the client as an opaque 500.
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
    err = new NotFoundError('The requested record no longer exists.');
  }

  // Pointing at a parent row that does not exist is bad user input. Without this it
  // reaches the client as a 500 whose message quotes the failing query and its file path.
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
    err = new ClientError(missingRelationMessage(err));
  }

  // Malformed JSON in the request body: body-parser throws a SyntaxError with
  // a `body` property, which is a client mistake rather than a server fault.
  if (err instanceof SyntaxError && 'body' in err) {
    err = new ClientError('Request body is not valid JSON.');
  }

  const requestId = req.requestId;

  if (!(err instanceof CustomError)) {
    // The only place an unexpected failure is recorded. Without this the cause
    // of a production 500 is unrecoverable, since the response deliberately
    // withholds the message.
    logger.error('unhandled error', {
      requestId,
      method: req.method,
      path: req.originalUrl,
      userId: req.user?.userId,
      name: err?.name,
      error: err?.message,
      stack: err?.stack,
    });

    const response: CustomResponse<PlainDto> = {
      success: false,
      // The real message can name a table, a column or a connection string, so
      // it is only echoed outside production.
      message: isProduction ? 'Server error, please try again later' : err?.message || 'Server error',
      ...(requestId ? { errorCode: requestId } : {}),
    };

    res.status(500).json(response);
    return;
  }

  const customError = err as CustomError;

  // 4xx is the client's problem and is already visible in the access log; a
  // 5xx raised deliberately still needs the detail captured.
  if (customError.status >= 500) {
    logger.error('handled server error', {
      requestId,
      method: req.method,
      path: req.originalUrl,
      status: customError.status,
      error: customError.message,
      stack: customError.stack,
    });
  }

  const response = { message: customError.message } as ResponseErrorDto;

  // Check if there is more info to return.
  if (customError.additionalInfo) {
    response.additionalInfo = customError.additionalInfo;
  }

  const jsonResponse: CustomResponse<PlainDto> = {
    success: false,
    message: response.message,
    ...(response.additionalInfo ? { errors: [response.additionalInfo] } : {}),
  };

  res.status(customError.status).json(jsonResponse);
}
