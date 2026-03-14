import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { CreateTemplateDto } from './dto/create-template.dto';
import { UpdateTemplateDto } from './dto/update-template.dto';

@Injectable()
export class TemplatesService {
  constructor(private prisma: PrismaService) {}

  findAll(tenantId: string) {
    return this.prisma.emailTemplate.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string, tenantId: string) {
    const tmpl = await this.prisma.emailTemplate.findFirst({ where: { id, tenantId } });
    if (!tmpl) throw new NotFoundException('Template not found');
    return tmpl;
  }

  create(dto: CreateTemplateDto, tenantId: string) {
    return this.prisma.emailTemplate.create({
      data: {
        tenantId,
        name: dto.name,
        subject: dto.subject,
        body: dto.body,
        variables: dto.variables ?? [],
        isActive: dto.isActive ?? true,
      },
    });
  }

  async update(id: string, dto: UpdateTemplateDto, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.emailTemplate.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.subject !== undefined && { subject: dto.subject }),
        ...(dto.body !== undefined && { body: dto.body }),
        ...(dto.variables !== undefined && { variables: dto.variables }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });
  }

  async delete(id: string, tenantId: string) {
    await this.findById(id, tenantId);
    await this.prisma.emailTemplate.delete({ where: { id } });
    return { success: true };
  }

  async preview(id: string, tenantId: string) {
    const tmpl = await this.findById(id, tenantId);
    const sampleVars: Record<string, string> = {
      firstName: 'Ana',
      lastName: 'Martínez',
      companyName: 'Audiovisuales Demo',
      eventTitle: 'Boda Rodríguez-García',
      eventDate: '15 de junio de 2026',
    };
    return {
      subject: this.renderTemplate(tmpl.subject, sampleVars),
      body: this.renderTemplate(tmpl.body, sampleVars),
    };
  }

  renderTemplate(content: string, variables: Record<string, string>): string {
    return content.replace(/\{\{(\w+)\}\}/g, (_, key) => variables[key] ?? `{{${key}}}`);
  }
}
