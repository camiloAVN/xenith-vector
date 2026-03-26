import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, Res } from '@nestjs/common';
import { Response } from 'express';
import { QuotesService } from './quotes.service';
import { PdfService } from '../pdf/pdf.service';
import { PdfTemplateService } from '../../pdf-template/pdf-template.service';
import { CreateQuoteDto } from './dto/create-quote.dto';
import { UpdateQuoteDto } from './dto/update-quote.dto';
import { AddQuoteItemDto, RejectQuoteDto, ReorderItemsDto } from './dto/add-quote-item.dto';
import { ModuleGuard } from '../../../common/guards/module.guard';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/types/jwt-payload.interface';

@RequireModule('quotes')
@UseGuards(ModuleGuard)
@Controller('quotes')
export class QuotesController {
  constructor(
    private readonly svc: QuotesService,
    private readonly pdf: PdfService,
    private readonly templateSvc: PdfTemplateService,
  ) {}

  @Get('stats')
  getStats(@CurrentTenantId() tenantId: string) {
    return this.svc.getStats(tenantId);
  }

  @Get('check-availability')
  checkAvailability(
    @CurrentTenantId() tenantId: string,
    @Query('productId') productId: string,
    @Query('quantity') quantity: string,
  ) {
    return this.svc.checkProductAvailability(tenantId, productId, parseInt(quantity ?? '1'));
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
    const [quote, template] = await Promise.all([
      this.svc.findById(id, tenantId),
      this.templateSvc.findByTenant(tenantId),
    ]);
    const buffer = await this.pdf.generateQuotePdf(quote as any, template ?? undefined);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${quote.number}.pdf"`);
    res.send(buffer);
  }

  @Post()
  create(@Body() dto: CreateQuoteDto, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.create(dto, tenantId, user.sub);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateQuoteDto, @CurrentTenantId() tenantId: string) {
    return this.svc.update(id, dto, tenantId);
  }

  @Post(':id/items')
  addItem(@Param('id') id: string, @Body() dto: AddQuoteItemDto, @CurrentTenantId() tenantId: string) {
    return this.svc.addItem(id, dto, tenantId);
  }

  @Patch(':id/items/:itemId')
  updateItem(@Param('id') id: string, @Param('itemId') itemId: string, @Body() dto: Partial<AddQuoteItemDto>, @CurrentTenantId() tenantId: string) {
    return this.svc.updateItem(id, itemId, dto, tenantId);
  }

  @Delete(':id/items/:itemId')
  removeItem(@Param('id') id: string, @Param('itemId') itemId: string, @CurrentTenantId() tenantId: string) {
    return this.svc.removeItem(id, itemId, tenantId);
  }

  @Post(':id/items/reorder')
  reorderItems(@Param('id') id: string, @Body() dto: ReorderItemsDto, @CurrentTenantId() tenantId: string) {
    return this.svc.reorderItems(id, dto.itemIds, tenantId);
  }

  @Post(':id/send')
  send(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.send(id, tenantId);
  }

  @Post(':id/accept')
  accept(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.accept(id, tenantId);
  }

  @Post(':id/reject')
  reject(@Param('id') id: string, @Body() dto: RejectQuoteDto, @CurrentTenantId() tenantId: string) {
    return this.svc.reject(id, tenantId, dto.reason);
  }

  @Post(':id/duplicate')
  duplicate(@Param('id') id: string, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.duplicate(id, tenantId, user.sub);
  }

  @Post(':id/packages/:packageId')
  addPackage(
    @Param('id') id: string,
    @Param('packageId') packageId: string,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.svc.addPackage(id, packageId, tenantId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.remove(id, tenantId);
  }
}
