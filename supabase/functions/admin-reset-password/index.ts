import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, errorResponse, HttpError, jsonResponse, requireStaff, serviceClient } from "../_shared/security.ts";

/**
 * Admin, şifresini unutan kullanıcıya geçici şifre verir. Kullanıcı bu şifreyle girince
 * kendi şifresini belirlemeden paneli açamaz (profiles.must_change_password).
 * Admin hesaplarının şifresi buradan değiştirilemez.
 */
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabase = serviceClient();
    const { userId: adminId } = await requireStaff(req, supabase, { adminOnly: true });
    const { userId, password } = await req.json();

    if (typeof userId !== "string" || !/^[0-9a-f-]{36}$/i.test(userId)) throw new HttpError(400, "Kullanıcı seçilmedi");
    if (typeof password !== "string" || password.length < 8) throw new HttpError(400, "Şifre en az 8 karakter olmalı");
    if (userId === adminId) throw new HttpError(400, "Kendi şifrenizi Hesabım sayfasından değiştirin");

    const { data: target } = await supabase.from("profiles").select("id, role").eq("id", userId).maybeSingle();
    if (!target) throw new HttpError(404, "Kullanıcı bulunamadı");
    if (target.role === "admin") throw new HttpError(403, "Admin hesabının şifresi buradan değiştirilemez");

    const { error } = await supabase.auth.admin.updateUserById(userId, { password });
    if (error) throw new HttpError(400, error.message);

    // Şifre değişince trigger işareti kaldırır; bu yüzden işaret şifreden SONRA konur
    const { error: flagError } = await supabase.from("profiles").update({ must_change_password: true }).eq("id", userId);
    if (flagError) throw new HttpError(500, "Şifre değişti ama ilk girişte yenileme işareti konamadı. Tekrar deneyin.");

    return jsonResponse({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
});
