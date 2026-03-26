import { Module } from '@nestjs/common';
import { ChecklistController } from './checklist/checklist.controller';
import { ChecklistService } from './checklist/checklist.service';
import { ChecklistPdfService } from './pdf/checklist-pdf.service';
import { PdfTemplateModule } from '../pdf-template/pdf-template.module';

@Module({
  imports: [PdfTemplateModule],
  controllers: [ChecklistController],
  providers: [ChecklistService, ChecklistPdfService],
  exports: [ChecklistService],
})
export class ChecklistModule {}
