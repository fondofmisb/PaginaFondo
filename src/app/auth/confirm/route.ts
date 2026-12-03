import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Enlaces de invitación y de cambio de contraseña que llegan por correo. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const next = searchParams.get("next")?.startsWith("/") ? searchParams.get("next")! : "/auth/clave";
  const supabase = await createClient();

  const { error } = token_hash && type
    ? await supabase.auth.verifyOtp({ type, token_hash })
    : code
      ? await supabase.auth.exchangeCodeForSession(code)
      : { error: new Error("sin token") };

  return NextResponse.redirect(new URL(error ? "/login?error=enlace" : next, origin));
}
