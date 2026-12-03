import { InstallButton } from "@/components/install";
import { Card, Label, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { PasswordForm, ProfileForm } from "./forms";

export const metadata = { title: "Mi perfil" };

export default async function ProfilePage() {
  const { profile } = await requireUser();
  return (
    <>
      <PageTitle>Mi perfil</PageTitle>
      <div className="grid gap-4 md:grid-cols-2 items-start">
        <Card><Label>Mis datos</Label><ProfileForm p={profile} /></Card>
        <div className="flex flex-col gap-4">
          <Card><Label>Contraseña</Label><PasswordForm /></Card>
          <Card><Label>Instalar en el celular</Label><InstallButton /></Card>
        </div>
      </div>
    </>
  );
}
