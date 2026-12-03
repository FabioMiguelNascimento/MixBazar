import { createZodDto } from 'nestjs-zod';
import { importRequestSchema } from '@repo/contracts';

export class ImportRequestDto extends createZodDto(importRequestSchema) {}
