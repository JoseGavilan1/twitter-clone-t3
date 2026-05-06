"use client";

import { useState } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import { api } from "~/trpc/react";
import Link from "next/link";
// 🔴 NUEVO: Importamos el botón de UploadThing
import { UploadButton } from "~/utils/uploadthing";

export default function Home() {
  const { data: session } = useSession();
  const [content, setContent] = useState("");
  const [tab, setTab] = useState<"all" | "following">("all");
  const [searchQuery, setSearchQuery] = useState("");
  // 🔴 NUEVO: Estado para guardar la URL de la imagen que acabamos de subir
  const [imageUrl, setImageUrl] = useState("");

  const utils = api.useUtils();

  const allTweets = api.tweet.getAll.useQuery(undefined, {
    enabled: !!session && tab === "all",
  });
  const followingTweets = api.tweet.getFollowingTweets.useQuery(undefined, {
    enabled: !!session && tab === "following",
  });
  const searchResults = api.profile.search.useQuery(
    { query: searchQuery },
    { enabled: searchQuery.length >= 2 }
  );

  const { data: notifications } = api.notification.getAll.useQuery(undefined, {
    enabled: !!session,
    refetchInterval: 10000,
  });

  const unreadNotificationsCount = notifications?.filter(n => !n.read).length ?? 0;
  const tweetsData = tab === "all" ? allTweets.data : followingTweets.data;
  const isLoading = tab === "all" ? allTweets.isLoading : followingTweets.isLoading;

  const createTweet = api.tweet.create.useMutation({
    onSuccess: async () => {
      setContent("");
      setImageUrl(""); // 🔴 Limpiamos la foto después de postear
      await utils.tweet.getAll.invalidate();
      await utils.tweet.getFollowingTweets.invalidate();
    },
  });

  const toggleLikeMutation = api.tweet.toggleLike.useMutation({
    onSuccess: async () => {
      await utils.tweet.getAll.invalidate();
      await utils.tweet.getFollowingTweets.invalidate();
      await utils.notification.getAll.invalidate();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !imageUrl) return; // Permitimos postear si hay texto O imagen
    
    createTweet.mutate({ 
      content: content.trim() ? content : "📷 Foto", // Si solo sube foto, ponemos un texto por defecto
      imageUrl: imageUrl || undefined 
    });
  };

  return (
    <main className="flex min-h-screen flex-col items-center bg-black text-white">
      <div className="min-h-screen w-full max-w-2xl border-x border-gray-800 pb-20">
        
        {/* NAVEGACIÓN SUPERIOR */}
        <div className="sticky top-0 z-30 border-b border-gray-800 bg-black/60 backdrop-blur-md">
          <div className="flex items-center justify-between p-4">
            <div className="flex gap-6 items-center">
              <h1 className="text-xl font-bold">Inicio</h1>
              {session && (
                <Link href="/notifications" className="relative p-2 hover:bg-white/10 rounded-full transition group">
                  <span className="text-xl">🔔</span>
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#1d9bf0] text-[10px] font-bold text-white border-2 border-black">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </Link>
              )}
            </div>

            {session ? (
              <div className="flex items-center gap-3">
                <Link href={`/user/${session.user.id}`} className="transition hover:opacity-80">
                  <img src={session.user.image ?? ""} alt="Perfil" className="h-8 w-8 rounded-full border border-gray-700 object-cover" />
                </Link>
                <button onClick={() => void signOut()} className="text-sm text-gray-500 hover:text-white transition">Cerrar sesión</button>
              </div>
            ) : (
              <button onClick={() => void signIn()} className="rounded-full bg-white px-4 py-1.5 font-bold text-black hover:bg-gray-200 transition">Iniciar sesión</button>
            )}
          </div>

          {session && (
            <div className="flex w-full">
              <button onClick={() => setTab("all")} className="relative flex-1 py-4 text-center font-bold hover:bg-white/10 transition">
                <span className={tab === "all" ? "text-white" : "text-gray-500"}>Para ti</span>
                {tab === "all" && <div className="absolute bottom-0 left-1/2 h-1 w-16 -translate-x-1/2 rounded-full bg-[#1d9bf0]" />}
              </button>
              <button onClick={() => setTab("following")} className="relative flex-1 py-4 text-center font-bold hover:bg-white/10 transition">
                <span className={tab === "following" ? "text-white" : "text-gray-500"}>Siguiendo</span>
                {tab === "following" && <div className="absolute bottom-0 left-1/2 h-1 w-16 -translate-x-1/2 rounded-full bg-[#1d9bf0]" />}
              </button>
            </div>
          )}
        </div>

        {/* BUSCADOR */}
        <div className="relative border-b border-gray-800 p-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Buscar usuarios..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-gray-800 bg-gray-900 py-2 px-10 text-white outline-none transition focus:border-[#1d9bf0]"
            />
            <svg viewBox="0 0 24 24" className="absolute left-3 top-2.5 h-5 w-5 text-gray-500" fill="currentColor">
              <path d="M10.25 3.75a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM2.25 10.25a8 8 0 1114.39 4.94l4.12 4.12a.75.75 0 01-1.06 1.06l-4.12-4.12A8 8 0 012.25 10.25z" />
            </svg>
          </div>
          {searchQuery.length >= 2 && searchResults.data && searchResults.data.length > 0 && (
            <div className="absolute left-4 right-4 top-16 z-50 flex flex-col overflow-hidden rounded-xl border border-gray-700 bg-[#16181c] shadow-2xl">
              {searchResults.data.map((user) => (
                <Link key={user.id} href={`/user/${user.id}`} onClick={() => setSearchQuery("")} className="flex items-center gap-3 border-b border-gray-800 p-3 transition last:border-none hover:bg-white/10">
                  {user.image ? (
                    <img src={user.image} className="h-10 w-10 rounded-full border border-gray-700 object-cover" alt="" />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-gray-700 flex items-center justify-center font-bold">{user.name?.charAt(0)}</div>
                  )}
                  <div className="flex flex-col">
                    <span className="font-bold text-white">{user.name}</span>
                    <span className="text-xs text-gray-500">Ver perfil</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* FORMULARIO PARA POSTEAR */}
        {session && (
          <form onSubmit={handleSubmit} className="border-b border-gray-800 p-4">
            <div className="flex gap-4">
              <img src={session.user.image ?? ""} alt="Avatar" className="h-12 w-12 rounded-full object-cover" />
              <div className="flex flex-1 flex-col gap-2">
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="¿Qué está pasando?"
                  className="w-full resize-none bg-transparent text-xl outline-none placeholder:text-gray-600"
                  rows={2}
                />
                
                {/* 🔴 VISTA PREVIA DE LA IMAGEN */}
                {imageUrl && (
                  <div className="relative mt-2">
                    <img src={imageUrl} alt="Preview" className="rounded-2xl max-h-64 w-full object-cover border border-gray-800" />
                    <button 
                      type="button" 
                      onClick={() => setImageUrl("")} 
                      className="absolute top-2 right-2 bg-black/70 hover:bg-black text-white p-1.5 rounded-full transition"
                    >
                      ✕
                    </button>
                  </div>
                )}

                <div className="flex justify-between items-center border-t border-gray-800 pt-3">
                  
                  {/* 🔴 BOTÓN DE SUBIDA (UPLOADTHING) */}
                  <div className="flex items-center">
                    {!imageUrl && (
                      <UploadButton
                        endpoint="imageUploader"
                        onClientUploadComplete={(res) => {
                          if (res && res[0]) {
                            setImageUrl(res[0].url);
                          }
                        }}
                        onUploadError={(error: Error) => {
                          alert(`Error al subir: ${error.message}`);
                        }}
                        appearance={{
                          button: "bg-transparent text-[#1d9bf0] text-sm font-bold border border-[#1d9bf0] rounded-full px-4 hover:bg-[#1d9bf0]/10 h-8 w-auto flex items-center gap-2 transition",
                          allowedContent: "hidden"
                        }}
                        content={{ button: "📷 Subir Foto" }}
                      />
                    )}
                  </div>

                  <button 
                    type="submit" 
                    disabled={createTweet.isPending || (!content.trim() && !imageUrl)} 
                    className="rounded-full bg-[#1d9bf0] px-5 py-2 font-bold text-white transition hover:bg-[#1a8cd8] disabled:opacity-50"
                  >
                    {createTweet.isPending ? "Posteando..." : "Postear"}
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* FEED DE TWEETS */}
        <div className="flex flex-col">
          {!session ? (
            <div className="p-10 text-center text-gray-500">Inicia sesión para ver y publicar tweets.</div>
          ) : isLoading ? (
            <div className="p-10 text-center text-gray-500">Cargando tweets...</div>
          ) : (
            tweetsData?.map((tweet) => (
              <div key={tweet.id} className="flex gap-4 border-b border-gray-800 p-4 transition hover:bg-white/[0.03]">
                <Link href={`/user/${tweet.author.id}`}>
                  {tweet.author.image ? (
                    <img src={tweet.author.image} alt="Avatar" className="h-12 w-12 cursor-pointer rounded-full transition hover:opacity-80 object-cover" />
                  ) : (
                    <div className="h-12 w-12 rounded-full bg-gray-700 flex items-center justify-center font-bold">{tweet.author.name?.charAt(0)}</div>
                  )}
                </Link>
                <div className="flex w-full flex-col">
                  <div className="flex items-center gap-2">
                    <Link href={`/user/${tweet.author.id}`}>
                      <span className="cursor-pointer font-bold hover:underline">{tweet.author.name}</span>
                    </Link>
                    <span className="text-sm text-gray-500">· {new Date(tweet.createdAt).toLocaleDateString()}</span>
                  </div>
                  
                  <Link href={`/tweet/${tweet.id}`} className="cursor-pointer">
                    <p className="mt-1 text-[15px] leading-normal">{tweet.content}</p>
                  </Link>

                  {/* 🔴 MOSTRAR IMAGEN EN EL FEED SI EXISTE */}
                  {tweet.imageUrl && (
                    <Link href={`/tweet/${tweet.id}`} className="cursor-pointer">
                      <img 
                        src={tweet.imageUrl} 
                        alt="Post image" 
                        className="mt-3 rounded-2xl max-h-80 w-full object-cover border border-gray-800 transition hover:opacity-90" 
                      />
                    </Link>
                  )}
                  
                  <div className="mt-3 flex items-center gap-8 text-gray-500">
                    <button 
                      onClick={() => toggleLikeMutation.mutate({ tweetId: tweet.id })} 
                      className={`group flex items-center gap-1.5 transition-colors ${tweet.isLiked ? "text-pink-600" : "hover:text-pink-600"}`}
                    >
                      <div className={`rounded-full p-2 transition-colors group-hover:bg-pink-600/10 ${tweet.isLiked ? "bg-transparent" : ""}`}>
                        <svg viewBox="0 0 24 24" fill={tweet.isLiked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                        </svg>
                      </div>
                      <span className="text-sm">{tweet._count?.likes ?? ""}</span>
                    </button>

                    <Link href={`/tweet/${tweet.id}`} className="group flex cursor-pointer items-center gap-1.5 transition-colors hover:text-[#1d9bf0]">
                      <div className="rounded-full p-2 transition-colors group-hover:bg-[#1d9bf0]/10">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                      </div>
                      <span className="text-sm">{tweet._count?.replies ?? ""}</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  );
}