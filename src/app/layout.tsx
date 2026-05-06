import "~/styles/globals.css";
import { TRPCReactProvider } from "~/trpc/react";
import { AuthProvider } from "~/app/_components/session-provider";

export const metadata = {
  title: "Clon de Twitter",
  description: "Creado con T3 Stack",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>
        <AuthProvider>
          <TRPCReactProvider>{children}</TRPCReactProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
