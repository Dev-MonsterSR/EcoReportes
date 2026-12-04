import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../../database/entities/category.entity';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
  ) {}

  async findAll() {
    const list = await this.categoryRepo.find({
      where: { is_active: true },
      order: { sla_hours: 'ASC' },
    });
    return {
      success: true,
      count: list.length,
      data: list,
    };
  }

  async create(dto: {
    code: string;
    name: string;
    description?: string;
    sla_hours?: number;
    icon?: string;
  }) {
    const existing = await this.categoryRepo.findOne({
      where: { code: dto.code.toUpperCase().trim() },
    });

    if (existing) {
      throw new ConflictException(`Ya existe una categoría con el código ${dto.code}`);
    }

    const cat = this.categoryRepo.create({
      code: dto.code.toUpperCase().trim(),
      name: dto.name,
      description: dto.description,
      sla_hours: dto.sla_hours || 24,
      icon: dto.icon || 'trash-alt',
      is_active: true,
    });

    const saved = await this.categoryRepo.save(cat);
    return {
      success: true,
      message: 'Categoría ambiental creada exitosamente',
      data: saved,
    };
  }

  async findOne(id: string) {
    const cat = await this.categoryRepo.findOne({ where: { id } });
    if (!cat) {
      throw new NotFoundException('Categoría no encontrada');
    }
    return { success: true, data: cat };
  }
}
