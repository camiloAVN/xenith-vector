import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { ChecklistService } from './checklist.service';
import { ChecklistPdfService } from '../pdf/checklist-pdf.service';
import { PdfTemplateService } from '../../pdf-template/pdf-template.service';
import { CreateChecklistFromQuoteDto, ToggleItemDto } from './dto/checklist.dto';
import { ModuleGuard } from '../../../common/guards/module.guard';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/types/jwt-payload.interface';

@RequireModule('checklist')
@UseGuards(ModuleGuard)
@Controller('checklists')
export class ChecklistController {
  constructor(
    private readonly svc: ChecklistService,
    private readonly pdf: ChecklistPdfService,
    private readonly templateSvc: PdfTemplateService,
  ) {}

  @Get()
  findAll(@CurrentTenantId() tenantId: string, @Query() filters: any) {
    return this.svc.findAll(tenantId, filters);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findById(id, tenantId);
  }

  @Get(':id/pdf')
  async getPdf(@Param('id') id: string, @CurrentTenantId() tenantId: string, @Res() res: Response) {
    const [checklist, template] = await Promise.all([
      this.svc.findById(id, tenantId),
      this.templateSvc.findByTenant(tenantId),
    ]);
    const buffer = await this.pdf.generateChecklistPdf(checklist, template ?? undefined);
    const filename = `checklist-${(checklist as any).quote?.number ?? id}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  @Post('from-quote/:quoteId')
  createFromQuote(
    @Param('quoteId') quoteId: string,
    @Body() dto: CreateChecklistFromQuoteDto,
    @CurrentTenantId() tenantId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.svc.createFromQuote(quoteId, tenantId, user.sub, dto.notes);
  }

  @Get('by-quote/:quoteId')
  findByQuote(@Param('quoteId') quoteId: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findByQuote(quoteId, tenantId);
  }

  @Patch(':id/items/:itemId/toggle')
  toggleItem(
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @Body() dto: ToggleItemDto,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.svc.toggleItem(id, itemId, dto.isChecked, tenantId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.remove(id, tenantId);
  }
}
