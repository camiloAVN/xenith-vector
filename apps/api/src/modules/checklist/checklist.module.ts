import { Module } from '@nestjs/common';
import { ChecklistController } from './checklist/checklist.controller';
import { ChecklistService } from './checklist/checklist.service';
import { ChecklistPdfService } from './pdf/checklist-pdf.service';

@Module({
  controllers: [ChecklistController],
  providers: [ChecklistService, ChecklistPdfService],
  exports: [ChecklistService],
})
export class ChecklistModule {}
