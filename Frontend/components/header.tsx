"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  Moon,
  Sun,
  Heart,
  User,
  Settings,
  LogOut,
  LayoutDashboard,
  Search,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTheme } from "@/contexts/theme-context";
import {
  getCurrentUser,
  getRoleLabel,
  getUserDisplayName,
  getUserInitials,
  User as AuthUser,
} from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { logout as logoutAction } from "@/actions/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { mediaUrl } from "@/lib/media";
import { LogoSite } from "@/components/logo-site";
import { MenuMobile } from "@/components/menu-mobile";
import { useParametres } from "@/contexts/parametres-context";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { navigation: menu } = useParametres();
  const navigation = menu.liens
    .filter((l) => l.visible)
    .map((l) => ({ name: l.nom, href: l.lien }));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const syncUser = () => setCurrentUser(getCurrentUser());

    syncUser();
    window.addEventListener("storage", syncUser);
    window.addEventListener("focus", syncUser);

    return () => {
      window.removeEventListener("storage", syncUser);
      window.removeEventListener("focus", syncUser);
    };
  }, []);

  const authenticated = !!currentUser;

  const handleLogout = async () => {
    try {
      await logoutAction();
      setCurrentUser(null);
      setMobileMenuOpen(false);
      router.push("/connexion");
      router.refresh();
    } catch (error) {
      console.error("Erreur de déconnexion :", error);
      toast.error("Impossible de se déconnecter");
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-x-6 px-4 py-2 lg:px-8">
        {/* Logo */}
        <div className="flex shrink-0 xl:flex-1">
          <Link href="/" className="shrink-0">
            <LogoSite priority />
          </Link>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden xl:flex xl:gap-x-5 2xl:gap-x-6">
          {/* Le logo mène déjà à l'accueil : lien omis sur desktop. */}
          {navigation
            .filter((item) => item.href !== "/")
            .map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`whitespace-nowrap text-sm font-medium transition-colors hover:text-primary ${
                pathname === item.href
                  ? "text-primary"
                  : "text-muted-foreground"
              }`}
            >
              {item.name}
            </Link>
          ))}
        </div>

        {/* Right side actions */}
        <div className="flex flex-1 items-center justify-end gap-x-1 sm:gap-x-2">
          <Link href="/recherche" aria-label="Rechercher">
            <Button variant="ghost" size="icon" className="rounded-full">
              <Search className="h-5 w-5" />
            </Button>
          </Link>

          {menu.boutonDon && (
            <Link href="/don" className="hidden sm:block">
              <Button variant="default" size="sm" className="gap-2">
                <Heart className="h-4 w-4" />
                <span className="hidden md:inline">{menu.texteDon}</span>
                <span className="md:hidden">Don</span>
              </Button>
            </Link>
          )}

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

          {authenticated ? (
            <>
              {/* À côté des liens en ligne, la place manque pour le texte. */}
              <Button
                asChild
                variant="outline"
                size="sm"
                className="hidden bg-transparent sm:inline-flex xl:size-9 xl:rounded-full xl:p-0"
              >
                <Link href="/admin" title="Administration">
                  <LayoutDashboard className="hidden size-4 xl:block" aria-hidden />
                  <span className="xl:sr-only">Administration</span>
                </Link>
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
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-72">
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
                  <DropdownMenuItem>
                    <Link href="/admin/profile" className="flex items-center gap-2">
                      <User className="mr-2 h-4 w-4" />
                      Profil
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Link href="/admin/settings" className="flex items-center gap-2">
                      <Settings className="mr-2 h-4 w-4" />
                      Paramètres
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Déconnexion
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Link href="/connexion">
              <Button
                variant="outline"
                size="sm"
                className="hidden sm:inline-flex bg-transparent"
              >
                Connexion
              </Button>
            </Link>
          )}

          {/* Mobile menu button */}
          <Button
            variant="ghost"
            size="icon"
            className="xl:hidden"
            aria-label="Ouvrir le menu"
            aria-haspopup="dialog"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </Button>
        </div>
      </nav>

      <MenuMobile
        ouvert={mobileMenuOpen}
        onOuvertChange={setMobileMenuOpen}
        liens={navigation}
        pathname={pathname}
        utilisateur={currentUser}
      />
    </header>
  );
}
