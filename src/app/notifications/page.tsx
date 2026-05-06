"use client";

import { useEffect } from "react";
import { api } from "~/trpc/react";
import { useRouter } from "next/navigation";

export default function NotificationsPage() {
  const { data: notifications, isLoading } = api.notification.getAll.useQuery();
  const utils = api.useUtils();
  const router = useRouter();

  // Mutación para marcar como leídas
  const markRead = api.notification.markAsRead.useMutation({
    onSuccess: () => {
      // Refrescamos los datos para que el contador de la campana se actualice
      void utils.notification.getAll.invalidate();
    },
  });

  // 🔴 EFECTO DE AUTO-LIMPIEZA:
  // Se ejecuta apenas cargan las notificaciones si hay alguna sin leer
  useEffect(() => {
    const hasUnread = notifications?.some((n) => !n.read);
    if (hasUnread) {
      markRead.mutate();
    }
  }, [notifications, markRead]);

  if (isLoading)
    return (
      <div className="p-10 text-center text-white">
        Cargando notificaciones...
      </div>
    );

  return (
    <main className="flex min-h-screen flex-col items-center bg-black text-white">
      <div className="min-h-screen w-full max-w-2xl border-x border-gray-800">
        {/* Cabecera */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-800 bg-black/60 p-4 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="rounded-full p-2 transition hover:bg-white/10"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                <path d="M7.414 13l5.043 5.04-1.414 1.42L3.586 12l7.457-7.46 1.414 1.42L7.414 11H21v2H7.414z"></path>
              </svg>
            </button>
            <h1 className="text-xl font-bold">Notificaciones</h1>
          </div>
          {/* El botón limpiar ahora es opcional porque se hace solo, pero lo dejamos por si acaso */}
          <button
            onClick={() => markRead.mutate()}
            className="text-sm font-bold text-[#1d9bf0] transition hover:underline"
          >
            Marcar todo como leído
          </button>
        </div>

        {/* Lista de Notificaciones */}
        <div className="flex flex-col">
          {notifications?.length === 0 ? (
            <div className="p-10 text-center text-lg text-gray-500">
              No tienes notificaciones todavía.
            </div>
          ) : (
            notifications?.map((n) => (
              <div
                key={n.id}
                className={`flex gap-4 border-b border-gray-800 p-4 transition hover:bg-white/2 ${!n.read ? "bg-[#1d9bf0]/5" : ""}`}
              >
                <div className="mt-1 min-w-7.5 text-2xl">
                  {n.type === "LIKE" && "❤️"}
                  {n.type === "FOLLOW" && "👤"}
                  {n.type === "REPLY" && "💬"}
                </div>
                <div className="flex w-full flex-col gap-1">
                  <div className="flex items-center gap-2">
                    {n.notifier?.image ? (
                      <img
                        src={n.notifier.image}
                        className="h-8 w-8 rounded-full border border-gray-700 object-cover"
                        alt=""
                      />
                    ) : (
                      <div className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-600 bg-gray-700 text-[10px]">
                        {n.notifier?.name?.charAt(0) || "?"}
                      </div>
                    )}
                    <span className="font-bold">{n.notifier?.name}</span>
                    <span className="text-sm text-gray-500 sm:text-base">
                      {n.type === "LIKE" && "le dio like a tu post"}
                      {n.type === "FOLLOW" && "empezó a seguirte"}
                      {n.type === "REPLY" && "respondió a tu post"}
                    </span>
                  </div>

                  {n.tweet && (
                    <div className="mt-1 ml-10">
                      <p className="line-clamp-2 text-sm break-all text-gray-500 italic">
                        "{n.tweet.content.split("//")[0]?.trim()}"
                      </p>
                    </div>
                  )}

                  <span className="ml-10 text-[12px] text-gray-600">
                    {new Date(n.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  );
}
