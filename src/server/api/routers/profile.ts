
import { z } from "zod";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "~/server/api/trpc";

export const profileRouter = createTRPCRouter({
  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      const currentUserId = ctx.session?.user?.id;
      const user = await ctx.db.user.findUnique({
        where: { id: input.id },
        select: {
          id: true,
          name: true,
          image: true,
          bio: true,
          _count: { select: { followers: true, follows: true } },
          followers: currentUserId ? { where: { id: currentUserId } } : false,
        },
      });

      if (!user) return null;

      return {
        ...user,
        isFollowing: currentUserId ? user.followers.length > 0 : false,
      };
    }),

  update: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(50),
        bio: z.string().max(160).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.user.update({
        where: { id: ctx.session.user.id },
        data: {
          name: input.name,
          bio: input.bio,
        },
      });
    }),

  toggleFollow: protectedProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const currentUserId = ctx.session.user.id;
      const existingFollow = await ctx.db.user.findFirst({
        where: { id: input.userId, followers: { some: { id: currentUserId } } },
      });

      if (existingFollow) {
        await ctx.db.user.update({
          where: { id: input.userId },
          data: { followers: { disconnect: { id: currentUserId } } },
        });
        return { addedFollow: false };
      } else {
        await ctx.db.user.update({
          where: { id: input.userId },
          data: { followers: { connect: { id: currentUserId } } },
        });

        if (input.userId !== currentUserId) {
          await ctx.db.notification.create({
            data: {
              type: "FOLLOW",
              notifiedUserId: input.userId,
              notifierId: currentUserId,
            },
          });
        }
        return { addedFollow: true };
      }
    }),

  search: publicProcedure
    .input(z.object({ query: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const term = input.query.trim();
        if (term.length < 2) return [];
        return await ctx.db.user.findMany({
          where: { name: { contains: term } },
          select: { id: true, name: true, image: true },
          take: 5,
        });
      } catch (error) {
        return [];
      }
    }),
});