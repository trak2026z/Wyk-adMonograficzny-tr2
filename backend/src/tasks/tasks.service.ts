import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';


@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  list(userId: string, status?: string) {
    return this.prisma.task.findMany({
      where: { userId, ...(status ? { status: status as any } : {}) },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    });
  }

  create(userId: string, data: { title: string; description?: string; dueDate?: string }) {
    return this.prisma.task.create({
      data: {
        userId,
        title: data.title,
        description: data.description,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
      },
    });
  }

  update(userId: string, id: string, data: any) {
    return this.prisma.task.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.dueDate !== undefined ? { dueDate: data.dueDate ? new Date(data.dueDate) : null } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
      },
    });
  }

  remove(userId: string, id: string) {
    return this.prisma.task.delete({ where: { id } });
  }
}
