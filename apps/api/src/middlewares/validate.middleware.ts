import { NextFunction, Request, Response } from 'express';
import { ZodTypeAny } from 'zod';

interface RequestSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

/**
 * Parses (and coerces/strips) body, query and params. On success the parsed values
 * replace the raw ones, so controllers receive typed, sanitised input.
 * ZodErrors are formatted centrally by the error middleware.
 */
export const validate =
  (schemas: RequestSchemas) => (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schemas.params) req.params = schemas.params.parse(req.params);
      if (schemas.query) req.query = schemas.query.parse(req.query);
      if (schemas.body) req.body = schemas.body.parse(req.body ?? {});
      next();
    } catch (error) {
      next(error);
    }
  };
