import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../database/prisma.service'
import { CreateVendorDto } from './dto/create-vendor.dto'
import { UpdateVendorDto } from './dto/update-vendor.dto'
import { CreateVendorServiceDto } from './dto/create-vendor-service.dto'
import { UpdateVendorServiceDto } from './dto/update-vendor-service.dto'
import { VendorCategory } from '@prisma/client'

@Injectable()
export class VendorsService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string, search?: string, page = 1, pageSize = 20) {
    const where = {
      tenantId,
      ...(search
        ? {
            OR: [
              { businessName: { contains: search, mode: 'insensitive' as const } },
              { tradeName: { contains: search, mode: 'insensitive' as const } },
              { nit: { contains: search, mode: 'insensitive' as const } },
              { contactName: { contains: search, mode: 'insensitive' as const } },
              { city: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    }

    const [data, total] = await Promise.all([
      this.prisma.vendor.findMany({
        where,
        include: { _count: { select: { services: true } } },
        orderBy: { businessName: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.vendor.count({ where }),
    ])

    return {
      data,
      meta: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    }
  }

  async findById(id: string, tenantId: string) {
    const vendor = await this.prisma.vendor.findFirst({
      where: { id, tenantId },
      include: {
        services: {
          where: { isActive: true },
          orderBy: [{ category: 'asc' }, { name: 'asc' }],
        },
      },
    })
    if (!vendor) throw new NotFoundException('Vendor not found')
    return vendor
  }

  create(dto: CreateVendorDto, tenantId: string) {
    return this.prisma.vendor.create({
      data: {
        tenantId,
        businessName: dto.businessName,
        tradeName: dto.tradeName,
        nit: dto.nit,
        legalType: dto.legalType,
        taxRegime: dto.taxRegime,
        contactName: dto.contactName,
        contactPhone: dto.contactPhone,
        contactPhone2: dto.contactPhone2,
        contactEmail: dto.contactEmail,
        whatsapp: dto.whatsapp,
        address: dto.address,
        city: dto.city,
        department: dto.department,
        website: dto.website,
        bankName: dto.bankName,
        bankAccountType: dto.bankAccountType,
        bankAccountNumber: dto.bankAccountNumber,
        notes: dto.notes,
      },
      include: { _count: { select: { services: true } } },
    })
  }

  async update(id: string, dto: UpdateVendorDto, tenantId: string) {
    await this.findById(id, tenantId)
    return this.prisma.vendor.update({
      where: { id },
      data: {
        ...(dto.businessName !== undefined && { businessName: dto.businessName }),
        ...(dto.tradeName !== undefined && { tradeName: dto.tradeName }),
        ...(dto.nit !== undefined && { nit: dto.nit }),
        ...(dto.legalType !== undefined && { legalType: dto.legalType }),
        ...(dto.taxRegime !== undefined && { taxRegime: dto.taxRegime }),
        ...(dto.contactName !== undefined && { contactName: dto.contactName }),
        ...(dto.contactPhone !== undefined && { contactPhone: dto.contactPhone }),
        ...(dto.contactPhone2 !== undefined && { contactPhone2: dto.contactPhone2 }),
        ...(dto.contactEmail !== undefined && { contactEmail: dto.contactEmail }),
        ...(dto.whatsapp !== undefined && { whatsapp: dto.whatsapp }),
        ...(dto.address !== undefined && { address: dto.address }),
        ...(dto.city !== undefined && { city: dto.city }),
        ...(dto.department !== undefined && { department: dto.department }),
        ...(dto.website !== undefined && { website: dto.website }),
        ...(dto.bankName !== undefined && { bankName: dto.bankName }),
        ...(dto.bankAccountType !== undefined && { bankAccountType: dto.bankAccountType }),
        ...(dto.bankAccountNumber !== undefined && { bankAccountNumber: dto.bankAccountNumber }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
      },
      include: { _count: { select: { services: true } } },
    })
  }

  async deactivate(id: string, tenantId: string) {
    const vendor = await this.findById(id, tenantId)
    return this.prisma.vendor.update({
      where: { id },
      data: { isActive: !vendor.isActive },
    })
  }

  async createService(vendorId: string, dto: CreateVendorServiceDto, tenantId: string) {
    // Verify vendor belongs to tenant
    await this.findById(vendorId, tenantId)
    return this.prisma.vendorService.create({
      data: {
        tenantId,
        vendorId,
        name: dto.name,
        category: dto.category,
        description: dto.description,
        unitPrice: dto.unitPrice !== undefined ? dto.unitPrice : undefined,
        priceUnit: dto.priceUnit,
      },
    })
  }

  async updateService(serviceId: string, dto: UpdateVendorServiceDto, tenantId: string) {
    const svc = await this.prisma.vendorService.findFirst({
      where: { id: serviceId, tenantId },
    })
    if (!svc) throw new NotFoundException('VendorService not found')
    return this.prisma.vendorService.update({
      where: { id: serviceId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.category !== undefined && { category: dto.category }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.unitPrice !== undefined && { unitPrice: dto.unitPrice }),
        ...(dto.priceUnit !== undefined && { priceUnit: dto.priceUnit }),
      },
    })
  }

  async deleteService(serviceId: string, tenantId: string) {
    const svc = await this.prisma.vendorService.findFirst({
      where: { id: serviceId, tenantId },
    })
    if (!svc) throw new NotFoundException('VendorService not found')
    await this.prisma.vendorService.delete({ where: { id: serviceId } })
    return { deleted: true }
  }

  findAllServices(tenantId: string, category?: string) {
    return this.prisma.vendorService.findMany({
      where: {
        tenantId,
        isActive: true,
        ...(category ? { category: category as VendorCategory } : {}),
      },
      include: {
        vendor: {
          select: { id: true, businessName: true, tradeName: true },
        },
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    })
  }
}
