import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';


@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  // co minutę: generuje powiadomienie dla zadań z dueDate = dziś i status != DONE
  @Cron('*/60 * * * * *')
  async tick() {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const tasks = await this.prisma.task.findMany({
      where: {
        dueDate: { gte: todayStart, lte: todayEnd },
        status: { not: 'DONE' as any },
      },
      include: { user: true },
      take: 200,
    });

    for (const t of tasks) {
      const msg = `Masz zadanie na dziś: "${t.title}"`;
      // żeby nie spamować co minutę: prosty “cooldown” 30 min
      const since = new Date(Date.now() - 30 * 60 * 1000);

      const existing = await this.prisma.notification.findFirst({
        where: {
          userId: t.userId,
          message: msg,
          createdAt: { gte: since },
        },
      });

      if (!existing) {
        await this.prisma.notification.create({
          data: { userId: t.userId, message: msg },
        });
      }
    }
  }
}
