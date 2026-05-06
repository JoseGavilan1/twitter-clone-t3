import { z } from "zod";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "~/server/api/trpc";

export const tweetRouter = createTRPCRouter({
  create: protectedProcedure
    .input(z.object({ 
      content: z.string().min(1).max(280),
      parentId: z.string().optional(),
      imageUrl: z.string().optional() // 👈 NUEVO: Aceptamos imagen opcional
    }))
    .mutation(async ({ ctx, input }) => {
      const tweet = await ctx.db.tweet.create({
        data: {
          content: input.content,
          authorId: ctx.session.user.id,
          parentId: input.parentId,
          imageUrl: input.imageUrl, // 👈 NUEVO: Guardamos la imagen
        },
      });

      if (input.parentId) {
        const parentTweet = await ctx.db.tweet.findUnique({
          where: { id: input.parentId },
          select: { authorId: true },
        });

        if (parentTweet && parentTweet.authorId !== ctx.session.user.id) {
          await ctx.db.notification.create({
            data: {
              type: "REPLY",
              notifiedUserId: parentTweet.authorId,
              notifierId: ctx.session.user.id,
              tweetId: tweet.id,
            },
          });
        }
      }

      return tweet;
    }),

  getAll: publicProcedure.query(async ({ ctx }) => {
    const currentUserId = ctx.session?.user?.id;
    const tweets = await ctx.db.tweet.findMany({
      where: { parentId: null },
      orderBy: { createdAt: "desc" },
      include: {
        author: { select: { id: true, name: true, image: true } },
        likes: currentUserId ? { where: { userId: currentUserId } } : false,
        _count: { select: { likes: true, replies: true } },
      },
    });

    return tweets.map((t) => ({
      ...t,
      isLiked: currentUserId ? t.likes.length > 0 : false,
    }));
  }),

  getLikedTweets: publicProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ ctx, input }) => {
      const currentUserId = ctx.session?.user?.id;
      
      const tweets = await ctx.db.tweet.findMany({
        where: {
          likes: { some: { userId: input.userId } }
        },
        orderBy: { createdAt: "desc" },
        include: {
          author: { select: { id: true, name: true, image: true } },
          likes: currentUserId ? { where: { userId: currentUserId } } : false,
          _count: { select: { likes: true, replies: true } },
        },
      });

      return tweets.map((t) => ({
        ...t,
        isLiked: currentUserId ? t.likes.length > 0 : false,
      }));
    }),

  getFollowingTweets: protectedProcedure.query(async ({ ctx }) => {
    const currentUserId = ctx.session.user.id;
    const tweets = await ctx.db.tweet.findMany({
      where: {
        parentId: null,
        author: { followers: { some: { id: currentUserId } } },
      },
      orderBy: { createdAt: "desc" },
      include: {
        author: { select: { id: true, name: true, image: true } },
        likes: { where: { userId: currentUserId } },
        _count: { select: { likes: true, replies: true } },
      },
    });

    return tweets.map((t) => ({
      ...t,
      isLiked: t.likes.length > 0,
    }));
  }),

  getUserTweets: publicProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ ctx, input }) => {
      const currentUserId = ctx.session?.user?.id;
      const tweets = await ctx.db.tweet.findMany({
        where: { authorId: input.userId, parentId: null },
        orderBy: { createdAt: "desc" },
        include: {
          author: { select: { id: true, name: true, image: true } },
          likes: currentUserId ? { where: { userId: currentUserId } } : false,
          _count: { select: { likes: true, replies: true } },
        },
      });

      return tweets.map((t) => ({
        ...t,
        isLiked: currentUserId ? t.likes.length > 0 : false,
      }));
    }),

  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const currentUserId = ctx.session?.user?.id;
      const tweet = await ctx.db.tweet.findUnique({
        where: { id: input.id },
        include: {
          author: { select: { id: true, name: true, image: true } },
          replies: {
            orderBy: { createdAt: "desc" },
            include: {
              author: { select: { id: true, name: true, image: true } },
              likes: currentUserId ? { where: { userId: currentUserId } } : false,
              _count: { select: { likes: true, replies: true } },
            },
          },
          likes: currentUserId ? { where: { userId: currentUserId } } : false,
          _count: { select: { likes: true, replies: true } },
        },
      });

      if (!tweet) return null;

      return {
        ...tweet,
        isLiked: currentUserId ? tweet.likes.length > 0 : false,
        replies: tweet.replies.map((r) => ({
          ...r,
          isLiked: currentUserId ? r.likes.length > 0 : false,
        })),
      };
    }),

  toggleLike: protectedProcedure
    .input(z.object({ tweetId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;
      const data = { tweetId: input.tweetId, userId };

      const existingLike = await ctx.db.like.findUnique({
        where: { tweetId_userId: data },
      });

      if (existingLike) {
        await ctx.db.like.delete({ where: { tweetId_userId: data } });
        return { addedLike: false };
      } else {
        await ctx.db.like.create({ data });

        const tweet = await ctx.db.tweet.findUnique({
          where: { id: input.tweetId },
          select: { authorId: true },
        });

        if (tweet && tweet.authorId !== userId) {
          await ctx.db.notification.create({
            data: {
              type: "LIKE",
              notifiedUserId: tweet.authorId,
              notifierId: userId,
              tweetId: input.tweetId,
            },
          });
        }

        return { addedLike: true };
      }
    }),
});