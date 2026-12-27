import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { Brand } from "@/components/Brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { authService } from "@/services/authService";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { parentService } from "@/services/parentService";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForgot, setShowForgot] = useState(false);

  const [parentSignupOpen, setParentSignupOpen] = useState(false);
  useEffect(() => {
    parentService.isRegistrationOpen().then(setParentSignupOpen);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await authService.signIn(email, password);
      const profile = await authService.getCurrentUser();
      router.push(profile?.must_change_password ? "/hesabim" : "/");
    } catch (err) {
      console.error("Login error:", err);
      setError("Giriş başarısız. E-posta ve şifrenizi kontrol edin.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-blue-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <Brand size={64} showName={false} />
          </div>
          <CardTitle className="text-2xl font-bold">FootbalLab</CardTitle>
          <CardDescription>Yönetim paneline giriş yapın</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-posta</Label>
              <Input
                id="email"
                type="email"
                placeholder="ornek@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Şifre</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Giriş yapılıyor...
                </>
              ) : (
                "Giriş Yap"
              )}
            </Button>
          </form>
          <div className="mt-4 text-center text-sm">
            <button type="button" className="font-medium text-emerald-700 underline" onClick={() => setShowForgot(!showForgot)}>
              Şifremi unuttum
            </button>
            {showForgot && (
              <p className="mt-2 rounded-md bg-emerald-50 p-3 text-left text-emerald-900">
                Okulun adminine haber verin; size geçici bir şifre versin. Geçici şifreyle girince kendi yeni şifrenizi belirlersiniz.
              </p>
            )}
          </div>
          {parentSignupOpen && (
            <p className="mt-4 text-center text-sm text-gray-600">
              Veli misiniz?{" "}
              <Link href="/veli-kayit" className="font-medium text-emerald-700 underline">
                Davet kodunuzla kayıt olun
              </Link>
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}