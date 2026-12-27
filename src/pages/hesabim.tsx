import { useEffect, useState } from "react";
import { KeyRound, Loader2, LogOut, UserCircle2 } from "lucide-react";
import { Brand } from "@/components/Brand";
import { Navigation } from "@/components/Navigation";
import { SEO } from "@/components/SEO";
import { ChangePasswordForm } from "@/components/account/ChangePasswordForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { authService } from "@/services/authService";

const ROLE_LABEL: Record<string, string> = { admin: "Admin", manager: "Yönetici", user: "Antrenör", parent: "Veli", pending: "Beklemede" };

/** Her kullanıcının kendi hesabı: bilgiler + şifre değiştirme. Geçici şifreyle ilk girişte zorunlu ekran. */
export default function AccountPage() {
  const { toast } = useToast();
  const [profile, setProfile] = useState<Awaited<ReturnType<typeof authService.getCurrentUser>>>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authService.getCurrentUser().then(setProfile).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (profile?.must_change_password) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-green-50 to-blue-50 p-4">
        <SEO title="Şifrenizi Belirleyin - FootbalLab" />
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mb-2 flex justify-center">
              <Brand size={56} showName={false} />
            </div>
            <CardTitle className="text-2xl">Şifrenizi Belirleyin</CardTitle>
            <CardDescription>
              Merhaba {profile.full_name || profile.email}. Geçici şifreyle giriş yaptınız; devam etmek için yalnızca sizin bileceğiniz yeni bir şifre belirleyin.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Tam sayfa yenileme: üst bileşendeki zorunlu şifre durumu da yeniden okunur */}
            <ChangePasswordForm forced onDone={() => window.location.assign("/")} />
            <Button
              variant="ghost"
              className="w-full text-gray-600"
              onClick={async () => {
                await authService.signOut();
                window.location.assign("/login");
              }}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Çıkış
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <SEO title="Hesabım - FootbalLab" />
      <Navigation />
      <main className="container mx-auto px-4 py-4 sm:py-8">
        <h1 className="mb-6 text-2xl font-bold text-gray-900 sm:text-3xl">Hesabım</h1>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCircle2 className="h-5 w-5 text-emerald-600" />
                Bilgilerim
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                ["Ad Soyad", profile?.full_name],
                ["E-posta", profile?.email],
                ["Görev", ROLE_LABEL[profile?.role ?? "pending"]],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-sm text-gray-600">{label}</p>
                  <p className="break-all font-medium">{value || "-"}</p>
                </div>
              ))}
              <p className="text-sm text-gray-600">Ad, e-posta ya da görev değişikliği için admine başvurun.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-emerald-600" />
                Şifremi Değiştir
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ChangePasswordForm onDone={() => toast({ title: "Şifreniz değişti", description: "Bir sonraki girişte yeni şifrenizi kullanın." })} />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
