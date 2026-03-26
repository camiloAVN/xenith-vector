import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { UpdatePdfTemplateDto } from './dto/update-pdf-template.dto';

@Injectable()
export class PdfTemplateService {
  constructor(private readonly prisma: PrismaService) {}

  async findByTenant(tenantId: string) {
    return this.prisma.pdfTemplate.findUnique({ where: { tenantId } });
  }

  async upsert(tenantId: string, dto: UpdatePdfTemplateDto) {
    return this.prisma.pdfTemplate.upsert({
      where: { tenantId },
      update: dto,
      create: { tenantId, ...dto },
    });
  }
}
