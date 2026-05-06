/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-return */
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";

export const notificationRouter = createTRPCRouter({
  // Obtener mis notificaciones
  getAll: protectedProcedure.query(async ({ ctx }) => {
    return await ctx.db.notification.findMany({
      where: { notifiedUserId: ctx.session.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        notifier: { select: { name: true, image: true } },
        tweet: { select: { content: true } },
      },
    });
  }),

  // Marcar todas como leídas
  markAsRead: protectedProcedure.mutation(async ({ ctx }) => {
    return await ctx.db.notification.updateMany({
      where: { notifiedUserId: ctx.session.user.id, read: false },
      data: { read: true },
    });
  }),
});