"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { api } from "~/trpc/react";
import { useSession } from "next-auth/react";
import Link from "next/link";

export default function ProfilePage() {
  const params = useParams<{ id: string }>();
  const userId = params?.id ?? "";
  const { data: session } = useSession();
  const utils = api.useUtils();

  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<"posts" | "likes">("posts");
  const [newName, setNewName] = useState("");
  const [newBio, setNewBio] = useState("");

  const { data: user, isLoading: userLoading } = api.profile.getById.useQuery(
    { id: userId },
    { enabled: !!userId }
  );

  const { data: tweets, isLoading: tweetsLoading } = api.tweet.getUserTweets.useQuery(
    { userId },
    { enabled: !!userId && activeTab === "posts" }
  );

  const { data: likedTweets, isLoading: likesLoading } = api.tweet.getLikedTweets.useQuery(
    { userId },
    { enabled: !!userId && activeTab === "likes" }
  );

  const currentTweets = activeTab === "posts" ? tweets : likedTweets;
  const isListLoading = activeTab === "posts" ? tweetsLoading : likesLoading;

  const updateProfile = api.profile.update.useMutation({
    onSuccess: async () => {
      setIsEditing(false);
      await utils.profile.getById.invalidate({ id: userId });
    },
  });

  const toggleFollow = api.profile.toggleFollow.useMutation({
    onSuccess: () => utils.profile.getById.invalidate({ id: userId }),
  });

  if (userLoading) return <div className="p-10 text-center text-white">Cargando perfil...</div>;
  if (!user) return <div className="p-10 text-center text-white">Usuario no encontrado.</div>;

  return (
    <main className="flex min-h-screen flex-col items-center bg-black text-white">
      <div className="w-full max-w-2xl border-x border-gray-800 min-h-screen pb-20">
        
        {/* Cabecera */}
        <div className="flex items-center gap-6 p-4 sticky top-0 bg-black/60 backdrop-blur-md z-10">
          <Link href="/" className="hover:bg-white/10 p-2 rounded-full transition">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M7.414 13l5.043 5.04-1.414 1.42L3.586 12l7.457-7.46 1.414 1.42L7.414 11H21v2H7.414z" /></svg>
          </Link>
          <div>
            <h1 className="text-xl font-bold">{user.name}</h1>
            <p className="text-sm text-gray-500">{user._count.follows + user._count.followers} interacciones</p>
          </div>
        </div>

        <div className="h-36 bg-zinc-900 w-full" />

        <div className="px-4 flex justify-between items-end -mt-16 mb-4">
          <img src={user.image ?? ""} className="h-32 w-32 rounded-full border-4 border-black bg-black object-cover" alt="" />
          {session?.user.id === user.id ? (
            <button onClick={() => { setNewName(user.name ?? ""); setNewBio(user.bio ?? ""); setIsEditing(true); }} className="border border-gray-600 px-4 py-1.5 rounded-full font-bold hover:bg-white/10 transition mb-2">
              Editar perfil
            </button>
          ) : (
            <button onClick={() => toggleFollow.mutate({ userId: user.id })} className={`px-4 py-1.5 rounded-full font-bold transition mb-2 ${user.isFollowing ? "border border-gray-600" : "bg-white text-black"}`}>
              {user.isFollowing ? "Siguiendo" : "Seguir"}
            </button>
          )}
        </div>

        <div className="px-4 mb-6">
          <h2 className="text-xl font-extrabold">{user.name}</h2>
          <p className="text-gray-500 text-sm mb-3">@{user.name?.replace(/\s+/g, '').toLowerCase()}</p>
          <p className="text-[15px] mb-3">{user.bio || "Sin biografía."}</p>
          <div className="flex gap-4 text-sm text-gray-500">
            <span><strong className="text-white">{user._count.follows}</strong> Siguiendo</span>
            <span><strong className="text-white">{user._count.followers}</strong> Seguidores</span>
          </div>
        </div>

        {/* Pestañas */}
        <div className="flex border-b border-gray-800 sticky top-[60px] bg-black z-10">
          <button onClick={() => setActiveTab("posts")} className="flex-1 py-4 font-bold relative hover:bg-white/5 transition">
            <span className={activeTab === "posts" ? "text-white" : "text-gray-500"}>Posts</span>
            {activeTab === "posts" && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-1 w-12 bg-[#1d9bf0] rounded-full" />}
          </button>
          <button onClick={() => setActiveTab("likes")} className="flex-1 py-4 font-bold relative hover:bg-white/5 transition">
            <span className={activeTab === "likes" ? "text-white" : "text-gray-500"}>Likes</span>
            {activeTab === "likes" && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-1 w-12 bg-[#1d9bf0] rounded-full" />}
          </button>
        </div>

        {/* Contenido */}
        <div className="flex flex-col">
          {isListLoading ? (
            <p className="p-10 text-center text-gray-500">Cargando...</p>
          ) : currentTweets?.length === 0 ? (
            <p className="p-10 text-center text-gray-500">No hay posts todavía.</p>
          ) : (
            currentTweets?.map(tweet => (
              <div key={tweet.id} className="p-4 border-b border-gray-800 flex gap-3 hover:bg-white/[0.02]">
                <Link href={`/user/${tweet.author.id}`}>
                  <img src={tweet.author.image ?? ""} className="h-10 w-10 rounded-full object-cover" alt="" />
                </Link>
                <div className="flex-1">
                  <div className="flex gap-2 text-sm">
                    <span className="font-bold">{tweet.author.name}</span>
                    <span className="text-gray-500">· {new Date(tweet.createdAt).toLocaleDateString()}</span>
                  </div>
                  <Link href={`/tweet/${tweet.id}`}>
                    <p className="mt-1 text-[15px]">{tweet.content}</p>
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modal Editar */}
        {isEditing && (
          <div className="fixed inset-0 bg-zinc-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-black border border-gray-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-gray-800">
                <div className="flex items-center gap-4">
                  <button onClick={() => setIsEditing(false)} className="p-2 hover:bg-white/10 rounded-full transition">✕</button>
                  <h2 className="text-xl font-bold">Editar perfil</h2>
                </div>
                <button 
                  onClick={() => updateProfile.mutate({ name: newName, bio: newBio })}
                  className="bg-white text-black px-4 py-1.5 rounded-full font-bold hover:bg-gray-200"
                >
                  Guardar
                </button>
              </div>
              <div className="p-4 flex flex-col gap-5">
                <div className="border border-gray-800 rounded p-2 focus-within:border-[#1d9bf0]">
                  <label className="block text-xs text-gray-500">Nombre</label>
                  <input value={newName} onChange={e => setNewName(e.target.value)} className="w-full bg-transparent outline-none" />
                </div>
                <div className="border border-gray-800 rounded p-2 focus-within:border-[#1d9bf0]">
                  <label className="block text-xs text-gray-500">Biografía</label>
                  <textarea value={newBio} onChange={e => setNewBio(e.target.value)} className="w-full bg-transparent outline-none resize-none" rows={3} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}