import { useEffect, useState } from "react";
import { Copy, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { generatePassword, MIN_PASSWORD_LENGTH } from "@/lib/password";
import { SITE_URL } from "@/lib/siteUrl";
import { authService } from "@/services/authService";

interface Props {
  user: { id: string; full_name: string | null; email: string | null } | null;
  onClose: () => void;
  onDone: () => void;
}

/** Admin: şifresini unutan kullanıcıya geçici şifre verir */
export function ResetPasswordDialog({ user, onClose, onDone }: Props) {
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (user) {
      setPassword(generatePassword());
      setDone(false);
    }
  }, [user]);

  const save = async () => {
    if (!user) return;
    if (password.length < MIN_PASSWORD_LENGTH) {
      toast({ title: "Şifre kısa", description: `En az ${MIN_PASSWORD_LENGTH} karakter olmalı.`, variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await authService.resetUserPassword(user.id, password);
      setDone(true);
      onDone();
    } catch (error) {
      toast({ title: "Şifre verilemedi", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(`Giriş adresi: ${SITE_URL}\nE-posta: ${user?.email ?? ""}\nGeçici şifre: ${password}\nİlk girişte kendi şifrenizi belirleyeceksiniz.`);
    toast({ title: "Kopyalandı", description: "Giriş bilgilerini kişinin kendisine gönderin." });
  };

  return (
    <Dialog open={!!user} onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Geçici Şifre Ver</DialogTitle>
          <DialogDescription>
            {done
              ? "Geçici şifre hazır. Bu pencere kapanınca şifre bir daha gösterilmez."
              : `${user?.full_name || user?.email} için eski şifre geçersiz olur; kişi geçici şifreyle girip kendi şifresini belirler.`}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="temp-password">Geçici Şifre</Label>
          <div className="flex gap-2">
            <Input id="temp-password" value={password} readOnly={done} onChange={(e) => setPassword(e.target.value)} />
            {!done && (
              <Button type="button" variant="outline" size="icon" aria-label="Yeni şifre üret" onClick={() => setPassword(generatePassword())}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose} disabled={saving}>{done ? "Kapat" : "İptal"}</Button>
          {done ? (
            <Button onClick={copy} className="bg-emerald-600 hover:bg-emerald-700">
              <Copy className="mr-2 h-4 w-4" />
              Giriş Bilgilerini Kopyala
            </Button>
          ) : (
            <Button onClick={save} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Geçici Şifreyi Kaydet
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
