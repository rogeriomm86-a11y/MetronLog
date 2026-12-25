import { useState } from "react";
import { ChevronDown, KeyRound, LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChangePasswordDialog } from "@/components/auth/change-password-dialog";
import { useAuth } from "@/components/auth/auth-provider";

const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");

export const AccountMenu = () => {
  const { profile, signOut } = useAuth();
  const [changeOpen, setChangeOpen] = useState(false);

  if (!profile) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="brand" size="sm" className="h-9 gap-2 rounded-lg px-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-fg/20 text-[10.5px] font-bold uppercase text-brand-fg">
              {initialsOf(profile.fullName) || "ML"}
            </span>
            <span className="hidden max-w-[110px] truncate text-[12.5px] font-semibold sm:inline">
              {profile.login}
            </span>
            <ChevronDown className="h-3.5 w-3.5 opacity-80" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="space-y-0.5">
            <span className="block truncate text-[13px] font-semibold text-foreground">
              {profile.fullName}
            </span>
            <span className="block truncate text-[11.5px] font-normal text-muted-foreground">
              {profile.login}
              {profile.role === "admin" ? " · administrador" : ""}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setChangeOpen(true)}>
            <KeyRound />
            Alterar senha
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => void signOut()}
            className="text-destructive focus:text-destructive"
          >
            <LogOut />
            Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ChangePasswordDialog open={changeOpen} onOpenChange={setChangeOpen} />
    </>
  );
};
