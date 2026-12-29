import "./globals.css";
import "./play.css";
import "./mobile.css";
import "./stage.css";
import "./palmares.css";
import "./twilight.css";
import "./victory.css";
export const metadata = {
  title: "Kōban — Le quiz du shōgun",
  description:
    "Huit questions pour sauver 250 000 kōbans. Déjoue les trappes de Maître Genzō en solo ou avec tes amis.",
  icons: { icon: "/favicon.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
