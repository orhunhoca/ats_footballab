import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MIN_PASSWORD_LENGTH, passwordProblem } from "@/lib/password";
import { authService } from "@/services/authService";

/** forced: geçici şifreyle ilk giriş — mevcut şifre yeniden sorulmaz */
export function ChangePasswordForm({ forced = false, onDone }: { forced?: boolean; onDone: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = !forced && !current ? "Mevcut şifrenizi yazın." : passwordProblem(next, again);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    setSaving(true);
    try {
      await authService.changeOwnPassword(next, forced ? undefined : current);
      setCurrent("");
      setNext("");
      setAgain("");
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Şifre değiştirilemedi.");
    } finally {
      setSaving(false);
    }
  };

  const type = show ? "text" : "password";
  return (
    <form onSubmit={submit} className="space-y-4">
      {!forced && (
        <div className="space-y-2">
          <Label htmlFor="current-password">Mevcut Şifre</Label>
          <Input id="current-password" type={type} autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="new-password">Yeni Şifre</Label>
        <Input id="new-password" type={type} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        <p className="text-xs text-gray-600">En az {MIN_PASSWORD_LENGTH} karakter; en az bir harf ve bir rakam.</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirm-password">Yeni Şifre (Tekrar)</Label>
        <Input id="confirm-password" type={type} autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
      </div>
      <Button type="button" variant="ghost" size="sm" className="px-0" onClick={() => setShow(!show)}>
        {show ? <EyeOff className="mr-2 h-4 w-4" /> : <Eye className="mr-2 h-4 w-4" />}
        {show ? "Şifreyi gizle" : "Şifreyi göster"}
      </Button>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-700">
        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Şifremi Kaydet
      </Button>
    </form>
  );
}
