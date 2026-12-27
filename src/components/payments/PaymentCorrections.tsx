import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { localDate } from "@/lib/date";
import { formatIban } from "@/lib/iban";
import { chargeTypeLabel } from "@/services/chargeService";
import type { BankAccount } from "@/services/companyService";
import { paymentService, type PaymentHistory } from "@/services/paymentService";

type PaymentWithStudent = PaymentHistory & { students?: { name: string } | null };

const TYPES = ["registration", "summer_clothing", "winter_clothing", "other"];
const METHODS = ["Nakit", "Kredi Kartı", "Havale/EFT", "Online Ödeme", "Diğer"];
const NO_ACCOUNT = "none";
const money = (n: number) => `₺${Number(n).toLocaleString("tr-TR", { maximumFractionDigits: 2 })}`;

export function EditPaymentDialog({ payment, bankAccounts, onClose, onDone }: { payment: PaymentWithStudent | null; bankAccounts: BankAccount[]; onClose: () => void; onDone: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ amount: "", type: "registration", method: "Nakit", date: "", account: NO_ACCOUNT, installment: "", notes: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!payment) return;
    setForm({
      amount: String(payment.amount),
      type: payment.payment_type,
      method: payment.payment_method,
      date: localDate(new Date(payment.payment_date)),
      account: payment.bank_account_id ?? NO_ACCOUNT,
      installment: payment.installment_number ? String(payment.installment_number) : "",
      notes: payment.notes ?? "",
    });
  }, [payment]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payment) return;
    const amount = parseFloat(form.amount);
    if (!(amount > 0) || !form.date) {
      toast({ title: "Eksik bilgi", description: "Sıfırdan büyük bir tutar ve tarih girin.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const sameDay = form.date === localDate(new Date(payment.payment_date));
      await paymentService.updatePayment(payment.id, {
        amount,
        paymentType: form.type,
        paymentMethod: form.method,
        // Gün değişmediyse saat de korunur; değiştiyse öğlen yazılır (gün kayması olmasın)
        paymentDate: sameDay ? payment.payment_date : new Date(`${form.date}T12:00:00`).toISOString(),
        bankAccountId: form.method === "Havale/EFT" && form.account !== NO_ACCOUNT ? form.account : null,
        installmentNumber: form.installment ? parseInt(form.installment) : null,
        notes: form.notes.trim() || null,
      });
      toast({ title: "Ödeme düzeltildi", description: "Öğrencinin borcu yeniden hesaplandı." });
      onClose();
      onDone();
    } catch (error) {
      console.error("Payment update failed:", error);
      toast({ title: "Düzeltilemedi", description: "Ödeme düzeltilemedi. Tekrar deneyin.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const accounts = bankAccounts.filter((a) => (a.is_active && (!a.branch_id || a.branch_id === payment?.branch_id)) || a.id === payment?.bank_account_id);

  return (
    <Dialog open={!!payment} onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[500px]">
        <form onSubmit={save} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Ödemeyi Düzelt — {payment?.students?.name}</DialogTitle>
            <DialogDescription>Yanlış öğrenciye girdiyseniz bu ödemeyi silip doğru öğrenciye yeniden girin.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="edit-amount">Tutar (₺) *</Label>
              <Input id="edit-amount" type="number" step="0.01" min="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-date">Ödeme Tarihi *</Label>
              <Input id="edit-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Ödeme Türü *</Label>
              <Select value={form.type} onValueChange={(v) => v && setForm((p) => ({ ...p, type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TYPES.map((t) => <SelectItem key={t} value={t}>{chargeTypeLabel(t)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Ödeme Yöntemi *</Label>
              <Select value={form.method} onValueChange={(v) => v && setForm((p) => ({ ...p, method: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{METHODS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          {form.method === "Havale/EFT" && (
            <div className="space-y-2">
              <Label>Paranın Yattığı Hesap</Label>
              <Select value={form.account} onValueChange={(v) => v && setForm((p) => ({ ...p, account: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_ACCOUNT}>Belirtilmedi</SelectItem>
                  {accounts.map((a) => <SelectItem key={a.id} value={a.id}>{a.bank_name} · {formatIban(a.iban)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="edit-installment">Taksit Numarası</Label>
            <Input id="edit-installment" type="number" min="1" value={form.installment} onChange={(e) => setForm({ ...form, installment: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-notes">Notlar</Label>
            <Textarea id="edit-notes" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Vazgeç</Button>
            <Button type="submit" disabled={saving} className="bg-green-600 hover:bg-green-700">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Düzeltmeyi Kaydet
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeletePaymentDialog({ payment, onClose, onDone }: { payment: PaymentWithStudent | null; onClose: () => void; onDone: () => void }) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const remove = async () => {
    if (!payment) return;
    setSaving(true);
    try {
      await paymentService.deletePayment(payment.id);
      toast({ title: "Ödeme silindi", description: "Tutar öğrencinin borcuna geri eklendi." });
      onClose();
      onDone();
    } catch (error) {
      console.error("Payment delete failed:", error);
      toast({ title: "Silinemedi", description: "Ödeme silinemedi. Tekrar deneyin.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!payment} onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Ödemeyi Sil</DialogTitle>
          <DialogDescription>
            {payment && `${payment.students?.name ?? "Öğrenci"} · ${money(payment.amount)} · ${payment.payment_method} · ${new Date(payment.payment_date).toLocaleDateString("tr-TR")}`}
          </DialogDescription>
        </DialogHeader>
        <p className="text-sm text-gray-700">Bu ödeme alınmamış sayılır ve tutar öğrencinin borcuna geri eklenir. Kimin sildiği Düzeltme Geçmişi'nde görünür.</p>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose} disabled={saving}>Vazgeç</Button>
          <Button variant="destructive" onClick={remove} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Ödemeyi Sil
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type Audit = Awaited<ReturnType<typeof paymentService.getPaymentAudit>>[number];

function describe(row: Audit): string {
  const o = row.old_row as unknown as PaymentHistory;
  const n = row.new_row as unknown as PaymentHistory | null;
  if (!n) return `${money(o.amount)} · ${o.payment_method} · ${chargeTypeLabel(o.payment_type)} · ${new Date(o.payment_date).toLocaleDateString("tr-TR")}`;
  const day = (d: string) => new Date(d).toLocaleDateString("tr-TR");
  const parts: string[] = [];
  if (Number(o.amount) !== Number(n.amount)) parts.push(`Tutar ${money(o.amount)} → ${money(n.amount)}`);
  if (o.payment_method !== n.payment_method) parts.push(`Yöntem ${o.payment_method} → ${n.payment_method}`);
  if (o.payment_type !== n.payment_type) parts.push(`Tür ${chargeTypeLabel(o.payment_type)} → ${chargeTypeLabel(n.payment_type)}`);
  if (day(o.payment_date) !== day(n.payment_date)) parts.push(`Tarih ${day(o.payment_date)} → ${day(n.payment_date)}`);
  return parts.length ? parts.join(" · ") : `${money(o.amount)} · not, hesap ya da taksit bilgisi değişti`;
}

export function PaymentAuditDialog({ open, onOpenChange, branchId }: { open: boolean; onOpenChange: (o: boolean) => void; branchId: string | null }) {
  const [rows, setRows] = useState<Audit[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRows(null);
    setFailed(false);
    paymentService.getPaymentAudit(branchId).then(setRows).catch(() => setFailed(true));
  }, [open, branchId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Düzeltme Geçmişi</DialogTitle>
          <DialogDescription>Düzeltilen ve silinen ödemeler (son 100 kayıt).</DialogDescription>
        </DialogHeader>
        {failed ? (
          <p className="py-6 text-center text-sm text-red-600">Geçmiş yüklenemedi. Pencereyi kapatıp yeniden açın.</p>
        ) : !rows ? (
          <Loader2 className="mx-auto my-6 h-6 w-6 animate-spin text-emerald-600" />
        ) : rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-600">Düzeltilen ya da silinen ödeme yok.</p>
        ) : (
          <div className="divide-y">
            {rows.map((r) => (
              <div key={r.id} className="py-3">
                <p className="font-medium">
                  {r.student_name ?? "Silinmiş öğrenci"} <span className={r.action === "delete" ? "text-red-600" : "text-amber-700"}>· {r.action === "delete" ? "Silindi" : "Düzeltildi"}</span>
                </p>
                <p className="text-sm text-gray-700">{describe(r)}</p>
                <p className="text-xs text-gray-500">{new Date(r.changed_at).toLocaleString("tr-TR")} · {r.changed_by_name ?? "Sistem"}</p>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
