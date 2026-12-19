"use client";

import Link from "next/link";
import { Menu, Search, User, Settings, LogOut, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/theme-context";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { logout } from "@/actions/auth";
import {
  getRoleLabel,
  getUserDisplayName,
  getUserInitials,
} from "@/lib/auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { mediaUrl } from "@/lib/media";
import { Notifications } from "@/components/admin/notifications";
import { useAuth } from "@/hooks/useAuth";
import { pageAdmin } from "@/lib/navigation-admin";
import { hasAccessToPage } from "@/lib/permissions";
import { Badge } from "@/components/ui/badge";

interface AdminHeaderProps {
  onOpenSidebar: () => void;
  onOpenSearch: () => void;
}

export default function AdminHeader({
  onOpenSidebar,
  onOpenSearch,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const { user: currentUser } = useAuth();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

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

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background px-4 md:px-6">
      <Button
        variant="outline"
        size="icon"
        className="lg:hidden"
        onClick={onOpenSidebar}
        aria-label="Ouvrir le menu"
      >
        <Menu className="h-5 w-5" />
        <span className="sr-only">Ouvrir le menu</span>
      </Button>
      <p className="hidden truncate text-lg font-semibold sm:block lg:max-w-56">
        {pageAdmin(pathname)?.label || "Administration"}
      </p>
      <div className="flex min-w-0 flex-1 justify-end sm:justify-center">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Rechercher dans l'administration"
          aria-keyshortcuts="Control+K"
          className="flex h-10 items-center gap-2 rounded-full border bg-muted/50 px-3 text-sm text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-full sm:max-w-md"
        >
          <Search className="h-4 w-4 shrink-0" aria-hidden />
          <span className="hidden truncate sm:inline">
            Rechercher dans l&apos;administration
          </span>
          <kbd className="ml-auto hidden shrink-0 rounded-md border bg-background px-1.5 py-0.5 font-sans text-xs md:inline">
            Ctrl K
          </kbd>
        </button>
      </div>
      <div className="flex items-center gap-1">
        <Notifications />
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          className="rounded-full"
          aria-label="Changer de thème"
        >
          {theme === "dark" ? (
            <Sun className="h-5 w-5" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full"
              aria-label="Mon compte"
            >
              <Avatar className="size-9 border">
                <AvatarImage
                  src={mediaUrl(currentUser?.avatar)}
                  alt={getUserDisplayName(currentUser)}
                  className="object-cover"
                />
                <AvatarFallback className="text-xs font-semibold">
                  {getUserInitials(currentUser)}
                </AvatarFallback>
              </Avatar>
              <span className="sr-only">Mon compte</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <DropdownMenuLabel>Mon compte</DropdownMenuLabel>
            <div className="space-y-2 px-2 py-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-semibold">
                  {getUserDisplayName(currentUser)}
                </p>
                <Badge variant="secondary">
                  {getRoleLabel(currentUser?.role)}
                </Badge>
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {currentUser?.email || "Email inconnu"}
              </p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/admin/profile">
                <User className="mr-2 h-4 w-4" />
                Profil
              </Link>
            </DropdownMenuItem>
            {currentUser && hasAccessToPage(currentUser.role, "/admin/settings") && (
              <DropdownMenuItem asChild>
                <Link href="/admin/settings">
                  <Settings className="mr-2 h-4 w-4" />
                  Paramètres
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Déconnexion
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
