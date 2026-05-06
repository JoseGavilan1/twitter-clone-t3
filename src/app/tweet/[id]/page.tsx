/* eslint-disable @typescript-eslint/prefer-nullish-coalescing */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable jsx-a11y/alt-text */
/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { api } from "~/trpc/react";
import { useSession } from "next-auth/react";
import Link from "next/link";

export default function TweetDetailPage() {
  const params = useParams<{ id: string }>();
  const tweetId = params?.id ?? "";
  const { data: session } = useSession();
  const utils = api.useUtils();
  const [replyContent, setReplyContent] = useState("");

  const { data: tweet, isLoading } = api.tweet.getById.useQuery(
    { id: tweetId },
    { enabled: !!tweetId }
  );

  const createReply = api.tweet.create.useMutation({
    onSuccess: async () => {
      setReplyContent("");
      await utils.tweet.getById.invalidate({ id: tweetId });
    },
  });

  const toggleLikeMutation = api.tweet.toggleLike.useMutation({
    onSuccess: () => utils.tweet.getById.invalidate({ id: tweetId }),
  });

  if (isLoading) return <div className="p-10 text-center text-white">Cargando hilo...</div>;
  if (!tweet) return <div className="p-10 text-center text-white">Tweet no encontrado.</div>;

  return (
    <main className="flex min-h-screen flex-col items-center bg-black text-white">
      <div className="w-full max-w-2xl border-x border-gray-800 min-h-screen">
        
        {/* Cabecera */}
        <div className="sticky top-0 z-10 flex items-center gap-4 border-b border-gray-800 bg-black/60 p-4 backdrop-blur-md">
          <Link href="/" className="rounded-full p-2 hover:bg-white/10 transition">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5"><path d="M7.414 13l5.043 5.04-1.414 1.42L3.586 12l7.457-7.46 1.414 1.42L7.414 11H21v2H7.414z"></path></svg>
          </Link>
          <h1 className="text-xl font-bold">Post</h1>
        </div>

        {/* Tweet Principal */}
        <div className="p-4 border-b border-gray-800">
          <div className="flex gap-3 items-center mb-4">
            <img src={tweet.author.image ?? ""} className="h-12 w-12 rounded-full" />
            <div className="flex flex-col">
              <span className="font-bold">{tweet.author.name}</span>
              <span className="text-gray-500 text-sm">@{tweet.author.name?.replace(/\s+/g, '').toLowerCase()}</span>
            </div>
          </div>
          <p className="text-xl leading-normal mb-4">{tweet.content}</p>
          <div className="text-gray-500 text-sm mb-4 border-b border-gray-800 pb-4">
            {new Date(tweet.createdAt).toLocaleString()}
          </div>
          
          <div className="flex gap-10 py-2">
            <button 
              onClick={() => toggleLikeMutation.mutate({ tweetId: tweet.id })}
              className={`flex items-center gap-2 ${tweet.isLiked ? "text-pink-600" : "text-gray-500"}`}
            >
              <svg viewBox="0 0 24 24" fill={tweet.isLiked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" className="h-6 w-6"><path d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" /></svg>
              <span>{tweet._count?.likes || 0}</span>
            </button>
          </div>
        </div>

        {/* Input para responder */}
        {session && (
          <div className="p-4 border-b border-gray-800">
            <div className="flex gap-4">
              <img src={session.user.image ?? ""} className="h-12 w-12 rounded-full" />
              <div className="flex-1">
                <textarea 
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  placeholder="Postea tu respuesta"
                  className="w-full bg-transparent text-lg outline-none resize-none placeholder:text-gray-600"
                  rows={2}
                />
                <div className="flex justify-end pt-2">
                  <button 
                    disabled={!replyContent.trim() || createReply.isPending}
                    onClick={() => createReply.mutate({ content: replyContent, parentId: tweet.id })}
                    className="bg-[#1d9bf0] px-5 py-1.5 rounded-full font-bold disabled:opacity-50"
                  >
                    Responder
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Lista de Respuestas */}
        <div className="flex flex-col">
          {tweet.replies.map((reply) => (
            <div key={reply.id} className="p-4 border-b border-gray-800 flex gap-4">
              <img src={reply.author.image ?? ""} className="h-10 w-10 rounded-full" />
              <div className="flex-1">
                <div className="flex gap-2 items-center">
                  <span className="font-bold">{reply.author.name}</span>
                  <span className="text-gray-500 text-sm">· {new Date(reply.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="mt-1">{reply.content}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}