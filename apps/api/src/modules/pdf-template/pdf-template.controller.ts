import { Controller, Get, Patch, Body } from '@nestjs/common';
import { PdfTemplateService } from './pdf-template.service';
import { UpdatePdfTemplateDto } from './dto/update-pdf-template.dto';
import { CurrentTenantId } from '../../common/decorators/current-tenant-id.decorator';

@Controller('pdf-template')
export class PdfTemplateController {
  constructor(private readonly svc: PdfTemplateService) {}

  @Get()
  get(@CurrentTenantId() tenantId: string) {
    return this.svc.findByTenant(tenantId);
  }

  @Patch()
  update(@Body() dto: UpdatePdfTemplateDto, @CurrentTenantId() tenantId: string) {
    return this.svc.upsert(tenantId, dto);
  }
}
