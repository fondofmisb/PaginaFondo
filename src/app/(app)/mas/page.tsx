import { MoreMenu } from "@/components/nav";
import { PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { logout } from "../../login/actions";

export default async function MorePage() {
  const { profile } = await requireUser();
  return (
    <>
      <PageTitle>Más opciones</PageTitle>
      <MoreMenu isAdmin={profile.role === "admin"} isMember={profile.is_member} />
      <form action={logout}><button className="text-sm text-bad py-2 cursor-pointer">Salir</button></form>
    </>
  );
}
