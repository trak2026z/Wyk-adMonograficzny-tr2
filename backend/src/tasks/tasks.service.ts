import { Prisma } from '@prisma/client';

import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

type FindOpts = {
  status?: string;
  q?: string;
  priority?: string;
  archived?: string;
  sort?: string;
  order?: 'asc' | 'desc';
};

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}



  async findAll(userId: string, opts: FindOpts) {
    const where = buildWhere(userId, opts);
    const { sortField, sortOrder } = buildSort(opts);

    return this.prisma.task.findMany({
      where,
      orderBy: { [sortField]: sortOrder },
    });
  }

  async create(userId: string, dto: CreateTaskDto) {

    const data = mapCreateDtoToData(userId, dto);

    const task = await this.prisma.task.create({ data });

    await this.createNotification(
      userId,
      `Utworzono zadanie: "${task.title}"`,
    );

    return task;
  }

  async update(userId: string, id: string, dto: UpdateTaskDto) {
    const existing = await this.ensureOwner(userId, id);

    const data = mapUpdateDtoToData(dto);
    const updated = await this.prisma.task.update({
      where: { id },
      data,
    });

    const messages = buildNotificationsForUpdate(existing, dto);
    await Promise.all(
      messages.map((msg) => this.createNotification(userId, msg)),
    );

    return updated;
  }

  async remove(userId: string, id: string) {
    const existing = await this.ensureOwner(userId, id);

    await this.prisma.task.delete({ where: { id } });

    await this.createNotification(
      userId,
      `Usunięto zadanie "${existing.title}"`,
    );

    return { ok: true };
  }

  

  private async ensureOwner(userId: string, id: string) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) throw new NotFoundException('Task not found');
    if (task.userId !== userId) throw new ForbiddenException('Not your task');
    return task;
  }

  private createNotification(userId: string, message: string) {
    return this.prisma.notification.create({
      data: { userId, message },
    });
  }
}



function buildWhere(userId: string, opts: FindOpts) {
  const where: any = { userId };

  if (opts.archived !== undefined) {
    where.archived = opts.archived === 'true';
  }
  if (opts.status) {
    where.status = opts.status;
  }
  if (opts.priority) {
    where.priority = opts.priority;
  }

  if (opts.q) {
    where.OR = [
      { title: { contains: opts.q, mode: 'insensitive' } },
      { description: { contains: opts.q, mode: 'insensitive' } },
    ];
  }

  return where;
}

function buildSort(opts: FindOpts) {
  const allowed = ['dueDate', 'createdAt', 'priority'] as const;
  const sortField = allowed.includes(opts.sort as any)
    ? (opts.sort as (typeof allowed)[number])
    : 'createdAt';
  const sortOrder = opts.order === 'asc' ? 'asc' : 'desc';

  return { sortField, sortOrder };
}
function mapCreateDtoToData(
  userId: string,
  dto: CreateTaskDto,
): Prisma.TaskUncheckedCreateInput {
  return {
    title: dto.title,
    description: dto.description ?? null,
    status: 'TODO' as any, 
    dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
    priority: (dto.priority ?? 'MEDIUM') as any, 
    tags: dto.tags ?? [],
    archived: false,
    userId, 
  };
}

function mapUpdateDtoToData(dto: UpdateTaskDto) {
  const data: any = {};

  if (dto.title !== undefined) data.title = dto.title;
  if (dto.description !== undefined) data.description = dto.description ?? null;
  if (dto.status !== undefined) data.status = dto.status as any;
  if (dto.dueDate !== undefined) {
    data.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
  }
  if (dto.priority !== undefined) data.priority = dto.priority as any;
  if (dto.tags !== undefined) data.tags = dto.tags ?? [];
  if (dto.archived !== undefined) data.archived = !!dto.archived;

  return data;
}

function buildNotificationsForUpdate(existing: any, dto: UpdateTaskDto): string[] {
  const messages: string[] = [];

  if (dto.status && dto.status !== existing.status) {
    messages.push(
      `Zmieniono status zadania "${existing.title}" na ${dto.status}`,
    );
  }

  if (dto.archived === true && existing.archived === false) {
    messages.push(`Zarchiwizowano zadanie "${existing.title}"`);
  }

  return messages;
}
