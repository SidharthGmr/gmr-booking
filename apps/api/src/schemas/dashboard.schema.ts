import { DashboardParams } from '@taxi/shared';
import { z } from 'zod';
import { SchemaFor } from './common.schema';

export const dashboardQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(90).default(7),
}) satisfies SchemaFor<DashboardParams>;
