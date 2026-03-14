import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { TemplatesService } from '../templates/templates.service';

@Injectable()
export class EmailSendingService {
  constructor(
    private prisma: PrismaService,
    private templates: TemplatesService,
  ) {}

  sendEmail(to: string, subject: string, _html: string) {
    console.log(`[EMAIL] To: ${to}, Subject: ${subject}`);
    // TODO: integrate with Resend/SES
  }

  async sendToContact(contactId: string, templateId: string, variables: Record<string, string> = {}, tenantId: string) {
    const contact = await this.prisma.contact.findFirst({ where: { id: contactId, tenantId } });
    if (!contact || !contact.email) return;
    const template = await this.templates.findById(templateId, tenantId);
    const mergedVars = { firstName: contact.firstName, lastName: contact.lastName, ...variables };
    const subject = this.templates.renderTemplate(template.subject, mergedVars);
    const body = this.templates.renderTemplate(template.body, mergedVars);
    this.sendEmail(contact.email, subject, body);
    return this.prisma.emailLog.create({
      data: {
        tenantId,
        contactId,
        to: contact.email,
        subject,
        status: 'SENT',
        sentAt: new Date(),
      },
    });
  }
}
