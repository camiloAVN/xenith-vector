import { Module } from '@nestjs/common';
import { PdfTemplateController } from './pdf-template.controller';
import { PdfTemplateService } from './pdf-template.service';
import { DatabaseModule } from '../../database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [PdfTemplateController],
  providers: [PdfTemplateService],
  exports: [PdfTemplateService],
})
export class PdfTemplateModule {}
