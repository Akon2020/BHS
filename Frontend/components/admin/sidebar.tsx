"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { NAVIGATION_ADMIN, pageAdmin } from "@/lib/navigation-admin";
import { hasAccessToPage } from "@/lib/permissions";
import { useParametres } from "@/contexts/parametres-context";
import { mediaUrl } from "@/lib/media";
import { LOGO_DEFAUT } from "@/lib/parametres";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Home, LogOut, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { logout } from "@/actions/auth";

interface SidebarProps {
  /** Mode réduit (icônes seules) sur desktop. */
  collapsed: boolean;
  /** Bascule le mode réduit (desktop). */
  onToggleCollapse: () => void;
  /** Drawer ouvert sur mobile/tablette. */
  mobileOpen: boolean;
  /** Ferme le drawer mobile. */
  onMobileClose: () => void;
}

export default function AdminSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onMobileClose,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const { identite } = useParametres();

  const handleLogout = async () => {
    try {
      await logout();
      router.push("/connexion");
      router.refresh();
    } catch (error) {
      console.error("Erreur de déconnexion :", error);
      toast?.error("Impossible de se déconnecter");
    }
  };

  // Liens accessibles au rôle, puis retrait des groupes devenus vides.
  const groups = NAVIGATION_ADMIN.map((group) => ({
    label: group.label,
    liens: group.liens.filter(
      (lien) => user && hasAccessToPage(user.role, lien.href),
    ),
  })).filter((group) => group.liens.length > 0);
  const actif = pageAdmin(pathname)?.href;

  // Le label est masqué uniquement en mode réduit ET sur desktop (≥ lg).
  // Sur mobile le drawer est toujours pleine largeur, donc on garde les libellés.
  const labelHidden = collapsed ? "lg:hidden" : "";

  return (
    <>
      {/* Backdrop (mobile uniquement) */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          aria-hidden="true"
          onClick={onMobileClose}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-screen flex-col border-r bg-background transition-[transform,width] duration-300 ease-in-out",
          // Mobile : drawer pleine largeur, masqué hors écran par défaut
          "w-64",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          // Desktop : statique, largeur selon le mode réduit
          "lg:static lg:z-auto lg:translate-x-0",
          collapsed ? "lg:w-16" : "lg:w-64",
        )}
      >
        <div className={cn(
            "flex h-16 shrink-0 items-center justify-between border-b px-3",
            collapsed && "lg:justify-center",
          )}>
          <Link
            href="/admin"
            onClick={onMobileClose}
            className={cn(
              "flex min-w-0 items-center gap-2.5",
              collapsed && "lg:hidden",
            )}
          >
            <Image
              src={mediaUrl(identite.logo) || LOGO_DEFAUT}
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 object-contain"
            />
            <span className="truncate font-serif text-lg font-bold">
              {identite.nom}
            </span>
          </Link>

          {/* Toggle réduit (desktop) */}
          <Button
            onClick={onToggleCollapse}
            variant="ghost"
            size="icon"
            className="hidden h-8 w-8 lg:flex"
            aria-label={collapsed ? "Déplier le menu" : "Réduire le menu"}
          >
            {collapsed ? (
              <ChevronRight size={18} />
            ) : (
              <ChevronLeft size={18} />
            )}
          </Button>

          {/* Fermer le drawer (mobile) */}
          <Button
            onClick={onMobileClose}
            variant="ghost"
            size="icon"
            className="h-8 w-8 lg:hidden"
            aria-label="Fermer le menu"
          >
            <X size={18} />
          </Button>
        </div>

        <ScrollArea className="min-h-0 flex-1 py-2">
          <nav className="flex flex-col gap-1 px-2">
            {groups.map((group) => (
              <div key={group.label} className="flex flex-col gap-1">
                {/* Titre de groupe (masqué en mode réduit sur desktop) */}
                <p
                  className={cn(
                    "px-3 pb-1 pt-3 text-xs font-medium text-muted-foreground/80",
                    collapsed && "lg:hidden",
                  )}
                >
                  {group.label}
                </p>
                {group.liens.map((route) => (
                  <Link
                    key={route.href}
                    href={route.href}
                    onClick={onMobileClose}
                    title={collapsed ? route.label : undefined}
                    aria-current={route.href === actif ? "page" : undefined}
                    className={cn(
                      "flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      collapsed && "lg:justify-center",
                      route.href === actif
                        ? "bg-primary/10 font-medium text-primary"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <route.icone size={18} className="shrink-0" aria-hidden />
                    <span className={cn("truncate", labelHidden)}>
                      {route.label}
                    </span>
                  </Link>
                ))}
              </div>
            ))}
          </nav>
        </ScrollArea>

        <div className="mt-auto border-t p-2">
          <Button
            variant="ghost"
            asChild
            className={cn(
              "mb-1 w-full justify-start gap-3",
              collapsed && "lg:justify-center",
            )}
          >
            <Link href="/" onClick={onMobileClose}>
              <Home size={20} className="shrink-0" />
              <span className={cn(labelHidden)}>Retour à l'accueil</span>
            </Link>
          </Button>

          <Button
            variant="ghost"
            onClick={handleLogout}
            className={cn(
              "w-full justify-start gap-3 border-t text-destructive hover:text-destructive",
              collapsed && "lg:justify-center",
            )}
          >
            <LogOut size={20} className="shrink-0" />
            <span className={cn(labelHidden)}>Déconnexion</span>
          </Button>
        </div>
      </aside>
    </>
  );
}
