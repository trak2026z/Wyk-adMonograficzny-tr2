import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  async findAll(userId: string, opts: any) {
    const where: any = { userId };

    if (opts.archived !== undefined) where.archived = opts.archived === 'true';
    if (opts.status) where.status = opts.status;
    if (opts.priority) where.priority = opts.priority;

    if (opts.q) {
      where.OR = [
        { title: { contains: opts.q, mode: 'insensitive' } },
        { description: { contains: opts.q, mode: 'insensitive' } },
      ];
    }

    const sortField = ['dueDate', 'createdAt', 'priority'].includes(opts.sort)
      ? opts.sort
      : 'createdAt';

    const sortOrder = opts.order === 'asc' ? 'asc' : 'desc';

    return this.prisma.task.findMany({
      where,
      orderBy: { [sortField]: sortOrder },
    });
  }

  async create(userId: string, dto: CreateTaskDto) {
    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        priority: dto.priority ?? 'MEDIUM',
        tags: dto.tags ?? [],
        userId,
      },
    });

    // 🔔 POWIADOMIENIE
    await this.prisma.notification.create({
      data: {
        userId,
        message: `Utworzono zadanie: "${task.title}"`,
      },
    });

    return task;
  }

  async update(userId: string, id: string, dto: UpdateTaskDto) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task || task.userId !== userId) throw new ForbiddenException();

    const updated = await this.prisma.task.update({
      where: { id },
      data: {
        ...dto,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
      },
    });

    // 🔔 POWIADOMIENIA ZALEŻNE OD ZMIANY
    if (dto.status && dto.status !== task.status) {
      await this.prisma.notification.create({
        data: {
          userId,
          message: `Zmieniono status zadania "${task.title}" na ${dto.status}`,
        },
      });
    }

    if (dto.archived === true && task.archived === false) {
      await this.prisma.notification.create({
        data: {
          userId,
          message: `Zarchiwizowano zadanie "${task.title}"`,
        },
      });
    }

    return updated;
  }

  async remove(userId: string, id: string) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task || task.userId !== userId) throw new ForbiddenException();

    await this.prisma.task.delete({ where: { id } });

    await this.prisma.notification.create({
      data: {
        userId,
        message: `Usunięto zadanie "${task.title}"`,
      },
    });

    return { ok: true };
  }
}
