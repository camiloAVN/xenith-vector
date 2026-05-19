import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './core/auth/auth.module';
import { TenantModule } from './core/tenant/tenant.module';
import { UsersModule } from './core/users/users.module';
import { RolesModule } from './core/roles/roles.module';
import { ModuleRegistryModule } from './core/module-registry/module-registry.module';
import { CrmModule } from './modules/crm/crm.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { QuotesModule } from './modules/quotes/quotes.module';
import { EmailModule } from './modules/email/email.module';
import { CalendarModule } from './modules/calendar/calendar.module';
import { TasksModule } from './modules/tasks/tasks.module';
import { ReportsModule } from './modules/reports/reports.module';
import { VendorsModule } from './modules/vendors/vendors.module';
import { ServicesModule } from './modules/services/services.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { PackagesModule } from './modules/packages/packages.module';
import { ChecklistModule } from './modules/checklist/checklist.module';
import { PdfTemplateModule } from './modules/pdf-template/pdf-template.module';
import { RepairsModule } from './modules/repairs/repairs.module';
import { NotificationsModule } from './core/notifications/notifications.module';
import { SuperAdminModule } from './core/super-admin/super-admin.module';
import { validate } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
      validate,
    }),
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60000,
        limit: 200,
      },
    ]),
    DatabaseModule,
    AuthModule,
    TenantModule,
    UsersModule,
    RolesModule,
    ModuleRegistryModule,
    CrmModule,
    InventoryModule,
    QuotesModule,
    EmailModule,
    CalendarModule,
    TasksModule,
    ReportsModule,
    VendorsModule,
    ServicesModule,
    ProjectsModule,
    PackagesModule,
    ChecklistModule,
    PdfTemplateModule,
    RepairsModule,
    NotificationsModule,
    SuperAdminModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
