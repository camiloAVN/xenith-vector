import { Controller, Get, Post, Param, Body, Query, UseGuards, Res } from '@nestjs/common';
import { Response } from 'express';
import { InvoicesService } from './invoices.service';
import { PdfService } from '../pdf/pdf.service';
import { PdfTemplateService } from '../../pdf-template/pdf-template.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { RecordPaymentDto } from './dto/record-payment.dto';
import { ModuleGuard } from '../../../common/guards/module.guard';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/types/jwt-payload.interface';

@RequireModule('invoices')
@UseGuards(ModuleGuard)
@Controller('invoices')
export class InvoicesController {
  constructor(
    private readonly svc: InvoicesService,
    private readonly pdf: PdfService,
    private readonly templateSvc: PdfTemplateService,
  ) {}

  @Get('stats')
  getStats(@CurrentTenantId() tenantId: string) {
    return this.svc.getStats(tenantId);
  }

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
    const [invoice, template] = await Promise.all([
      this.svc.findById(id, tenantId),
      this.templateSvc.findByTenant(tenantId),
    ]);
    const buffer = await this.pdf.generateInvoicePdf(invoice as any, template ?? undefined);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${invoice.number}.pdf"`);
    res.send(buffer);
  }

  @Post('from-quote/:quoteId')
  fromQuote(@Param('quoteId') quoteId: string, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.createFromQuote(quoteId, tenantId, user.sub);
  }

  @Post()
  create(@Body() dto: CreateInvoiceDto, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.createManual(dto, tenantId, user.sub);
  }

  @Post(':id/payment')
  recordPayment(@Param('id') id: string, @Body() dto: RecordPaymentDto, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.recordPayment(id, dto, tenantId, user.sub);
  }

  @Post(':id/cancel')
  cancel(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.cancel(id, tenantId);
  }
}
