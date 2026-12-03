import {
  Controller,
  Get,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { importRequestSchema } from '@repo/contracts';
import { createAppError } from '@repo/utils';
import { Roles } from '../../auth/roles.decorator.js';
import { AuthGuard, type AuthenticatedRequest } from '../../auth/auth.guard.js';
import { RolesGuard } from '../../auth/roles.guard.js';
import { ImportRequestDto } from './dto/import.dto.js';
import { ImportsService } from './imports.service.js';

type UploadedImportFile = {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
};

@Controller('imports/connectplug')
@UseGuards(AuthGuard, RolesGuard)
@Roles('STAFF', 'ADMIN')
export class ImportsController {
  constructor(private readonly imports: ImportsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  importFile(
    @Req() req: AuthenticatedRequest,
    @UploadedFile() file: UploadedImportFile | undefined,
  ) {
    if (!file)
      throw createAppError({
        code: 'VALIDATION_ERROR',
        message: 'Import file is required.',
        status: 400,
      });
    const parsed = importRequestSchema.safeParse(req.body);
    if (!parsed.success)
      throw createAppError({
        code: 'VALIDATION_ERROR',
        message: 'Import data type is invalid.',
        status: 400,
      });
    const input = parsed.data as ImportRequestDto;
    return this.imports.importFile(req.auth!.user.id, file, input);
  }

  @Get()
  list() {
    return this.imports.listRuns();
  }
}
