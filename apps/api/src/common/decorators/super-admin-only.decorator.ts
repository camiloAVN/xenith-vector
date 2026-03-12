import { UseGuards } from '@nestjs/common';
import { SuperAdminGuard } from '../guards/super-admin.guard';

export const SuperAdminOnly = () => UseGuards(SuperAdminGuard);
