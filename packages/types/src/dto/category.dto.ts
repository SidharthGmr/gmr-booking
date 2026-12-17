import { Status } from "../enum/status.enum";

// `metadata` is deliberately absent: it is marked `false` in `categorySelect`
// (`category.repository.ts`), so it never leaves the database. It is still accepted on
// create/update - it is write-only.
export interface CategoryResponseDto {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  images: string[];
  parentId: number | null;
  status: Status;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  createdById: string;
  updatedById: string | null;
  deletedById: string | null;
}
