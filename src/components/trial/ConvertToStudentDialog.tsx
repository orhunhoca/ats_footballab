import Link from "next/link";
import { localDate, localDatePlusDays } from "@/lib/date";
import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trialStudentService } from "@/services/trialStudentService";
import { useGroupDirectory } from "@/hooks/useGroupDirectory";
import { GroupRecommendations } from "@/components/groups/GroupRecommendations";
import { recommendGroups } from "@/lib/groupRecommendation";
import { capacityErrorMessage, isFull, remaining } from "@/lib/groupRules";
import { settingsService, type PaymentPlan } from "@/services/settingsService";
import { chargeService } from "@/services/chargeService";
import { paymentService, type PaymentMethod } from "@/services/paymentService";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import type { Tables } from "@/integrations/supabase/types";

const MANUAL_PLANS = ["Bireysel", "Atletik Performans"];
const CLOTHING_SIZES = ["110", "128", "140", "152", "164", "XS", "S", "M", "L", "XL"];

interface ConvertToStudentDialogProps {
  trialStudent: Tables<"trial_students">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function ConvertToStudentDialog({ trialStudent, open, onOpenChange, onSuccess }: ConvertToStudentDialogProps) {
  const [formData, setFormData] = useState({
    mother_name: trialStudent.parent_name,
    mother_phone: trialStudent.parent_phone,
    father_name: "",
    father_phone: "",
    address: "",
    height_cm: "",
    weight_kg: "",
    school: "",
    jersey_size: "S",
    health_report: "Yok",
    registration_type: "Yeni Kayıt",
    payment_plan: "",
    payment_amount: "",
    payment_status: "Bekliyor",
    payment_method: "Nakit" as PaymentMethod,
    summer_clothing: false,
    winter_clothing: false,
    summer_clothing_price: "3000",
    winter_clothing_price: "3000",
    clothing_paid: false,
    registration_start_date: localDate(),
    registration_end_date: localDate(new Date(new Date().setFullYear(new Date().getFullYear() + 1))),
    group_id: trialStudent.assigned_group_id || ""
  });
  const { groups, occupancy, sessions, fields } = useGroupDirectory();
  // Deneme öğrencisi kendi seansında zaten yer tutuyor: kayıtta o yer ikinci kez sayılmasın
  const occ = useMemo(() => {
    const id = trialStudent.assigned_group_id;
    const cur = id ? occupancy[id] : undefined;
    return id && cur ? { ...occupancy, [id]: { ...cur, trial_pending: Math.max(0, cur.trial_pending - 1) } } : occupancy;
  }, [occupancy, trialStudent.assigned_group_id]);
  const assignedGroup = groups.find((g) => g.id === trialStudent.assigned_group_id);
  const [schools, setSchools] = useState<string[]>([]);
  const [plans, setPlans] = useState<PaymentPlan[]>([]);
  const [kvkkConfirmed, setKvkkConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadSchools();
    settingsService
      .getPaymentPlans()
      .then(setPlans)
      .catch(() => toast({ title: "Ödeme planları yüklenemedi", description: "Pencereyi kapatıp yeniden açın.", variant: "destructive" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedPlan = plans.find((p) => p.name === formData.payment_plan) ?? null;
  const secondInstallment = selectedPlan && (selectedPlan.installments ?? 1) > 1 ? selectedPlan.installment_price ?? 0 : 0;

  const choosePlan = (value: string) => {
    if (!value) return;
    const plan = plans.find((p) => p.name === value);
    setFormData((prev) => ({ ...prev, payment_plan: value, payment_amount: plan ? String(plan.price) : "" }));
  };

  /** Borçları ve alınan parayı yazar. Hata olursa öğrenci kaydı durur; kullanıcı uyarılır. */
  const saveFinance = async (studentId: string) => {
    const start = formData.registration_start_date;
    const amount = parseFloat(formData.payment_amount) || 0;
    const clothing = [
      { on: formData.summer_clothing, type: "summer_clothing" as const, price: parseFloat(formData.summer_clothing_price) || 0, note: "Yazlık Kıyafet Ödemesi" },
      { on: formData.winter_clothing, type: "winter_clothing" as const, price: parseFloat(formData.winter_clothing_price) || 0, note: "Kışlık Kıyafet Ödemesi" },
    ].filter((c) => c.on && c.price > 0);

    await chargeService.ensureCharges(studentId, [
      { chargeType: "registration", amount, dueDate: start, installmentNo: secondInstallment > 0 ? 1 : null, description: formData.payment_plan },
      ...(secondInstallment > 0
        ? [{ chargeType: "registration" as const, amount: secondInstallment, dueDate: localDatePlusDays(45), installmentNo: 2, description: formData.payment_plan }]
        : []),
      ...clothing.map((c) => ({ chargeType: c.type, amount: c.price, dueDate: start })),
    ]);
    if (formData.payment_status === "Ödendi" && amount > 0) {
      await paymentService.createPayment({
        studentId,
        amount,
        paymentMethod: formData.payment_method,
        paymentType: "registration",
        installmentNumber: 1,
        notes: `${formData.payment_plan} - Kayıt Ödemesi`,
      });
    }
    if (formData.clothing_paid) {
      for (const c of clothing) {
        await paymentService.createPayment({ studentId, amount: c.price, paymentMethod: formData.payment_method, paymentType: c.type, notes: c.note });
      }
    }
  };

  // Deneme seansı yoksa doğum yılına göre en uygun grup önerilir
  useEffect(() => {
    if (formData.group_id || groups.length === 0) return;
    const top = recommendGroups(trialStudent.birth_date, trialStudent.branch_id, groups, occ).available[0];
    if (top) setFormData((prev) => (prev.group_id ? prev : { ...prev, group_id: top.id }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups, occ]);

  const loadSchools = async () => {
    try {
      const data = await settingsService.getSchools();
      setSchools(data.map(s => s.name));
    } catch (error) {
      console.error("Error loading schools:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.group_id) {
      toast({ title: "Grup seçin", description: "Öğrencinin kaydedileceği grubu seçin.", variant: "destructive" });
      return;
    }
    if (!formData.payment_plan || !(parseFloat(formData.payment_amount) > 0)) {
      toast({ title: "Ödeme planı seçin", description: "Borcun oluşması için plan ve sıfırdan büyük bir tutar gerekir.", variant: "destructive" });
      return;
    }
    if (!kvkkConfirmed) {
      toast({ title: "KVKK bilgilendirmesi gerekli", description: "Velinin KVKK Aydınlatma Metni ile bilgilendirildiğini işaretlemeden kayıt yapılamaz.", variant: "destructive" });
      return;
    }
    setLoading(true);

    try {
      // Save new school if entered manually
      if (formData.school && !schools.includes(formData.school)) {
        await settingsService.addSchool(formData.school);
      }

      const student = await trialStudentService.convertToFullStudent(trialStudent.id, {
        ...formData,
        clothing_payment_status: (formData.summer_clothing || formData.winter_clothing) && formData.clothing_paid ? "Ödendi" : "Ödenmedi",
        second_installment_amount: secondInstallment || null,
        installment_date: secondInstallment ? localDatePlusDays(45) : null,
      });

      try {
        await saveFinance(student.id);
        toast({ title: "Kayıt tamamlandı", description: `${trialStudent.name} öğrenci olarak kaydedildi, borçları oluşturuldu.` });
      } catch (financeError) {
        console.error("Kayıt borcu/ödemesi yazılamadı:", financeError);
        toast({
          title: "Öğrenci kaydedildi, ödeme bilgisi eksik kaldı",
          description: "Öğrenciler → ⋯ → Hesap Özeti / Borçlar'dan borcu, Ödemeler'den alınan parayı kontrol edip tamamlayın.",
          variant: "destructive",
        });
      }

      onSuccess();
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Hata",
        description: capacityErrorMessage(error) || "Kayıt yapılamadı. Bilgileri kontrol edip tekrar deneyin.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Öğrenciyi Kaydet: {trialStudent.name}</DialogTitle>
          <DialogDescription>
            Tam kayıt için ek bilgileri doldurun
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Student Info Section */}
          <div className="border-t pt-4">
            <h3 className="font-semibold text-lg mb-3">Öğrenci Bilgileri</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="height_cm">Boy (cm)</Label>
                <Input
                  id="height_cm"
                  type="number"
                  placeholder="Örn: 145"
                  value={formData.height_cm}
                  onChange={(e) => setFormData({ ...formData, height_cm: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="weight_kg">Kilo (kg)</Label>
                <Input
                  id="weight_kg"
                  type="number"
                  step="0.1"
                  placeholder="Örn: 38.5"
                  value={formData.weight_kg}
                  onChange={(e) => setFormData({ ...formData, weight_kg: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="school">Okul</Label>
                <Input
                  id="school"
                  list="schools-list"
                  placeholder="Okul adını yazın veya seçin"
                  value={formData.school}
                  onChange={(e) => setFormData({ ...formData, school: e.target.value })}
                />
                <datalist id="schools-list">
                  {schools.map((school) => (
                    <option key={school} value={school} />
                  ))}
                </datalist>
              </div>
              <div className="space-y-2">
                <Label htmlFor="jersey_size">Kıyafet Bedeni</Label>
                <Select
                  value={formData.jersey_size}
                  onValueChange={(value) => setFormData({ ...formData, jersey_size: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CLOTHING_SIZES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Parent Information */}
          <div className="border-t pt-4">
            <h3 className="font-semibold text-lg mb-3">Veli Bilgileri</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="mother_name">Anne Adı</Label>
                <Input
                  id="mother_name"
                  value={formData.mother_name}
                  onChange={(e) => setFormData({ ...formData, mother_name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mother_phone">Anne Telefonu</Label>
                <Input
                  id="mother_phone"
                  value={formData.mother_phone}
                  onChange={(e) => setFormData({ ...formData, mother_phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="father_name">Baba Adı</Label>
                <Input
                  id="father_name"
                  value={formData.father_name}
                  onChange={(e) => setFormData({ ...formData, father_name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="father_phone">Baba Telefonu</Label>
                <Input
                  id="father_phone"
                  value={formData.father_phone}
                  onChange={(e) => setFormData({ ...formData, father_phone: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Address */}
          <div className="space-y-2">
            <Label htmlFor="address">Adres</Label>
            <Textarea
              id="address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              rows={2}
            />
          </div>

          {/* Group Assignment */}
          {assignedGroup && (
            <p className="rounded-md bg-emerald-50 p-2 text-sm text-emerald-800">
              Deneme antrenmanı <strong>{assignedGroup.name}</strong> grubunda yapıldı; kayıt, aynı gruba/seansa yapılır. İsterseniz aşağıdan başka bir grup seçebilirsiniz.
            </p>
          )}
          <GroupRecommendations
            birthDate={trialStudent.birth_date}
            branchId={trialStudent.branch_id ?? ""}
            groups={groups}
            occupancy={occ}
            sessions={sessions}
            fields={fields}
            selectedId={formData.group_id}
            onSelect={(id) => setFormData((prev) => ({ ...prev, group_id: id }))}
          />
          <div className="space-y-2">
            <Label htmlFor="group_id">Grup</Label>
            <Select
              value={formData.group_id}
              onValueChange={(value) => setFormData({ ...formData, group_id: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Grup seçin" />
              </SelectTrigger>
              <SelectContent>
                {groups
                  .filter((g) => !trialStudent.branch_id || g.branch_id === trialStudent.branch_id)
                  .map((group) => (
                  <SelectItem key={group.id} value={group.id}>
                    {group.name}
                    {isFull(occ[group.id]) ? " — DOLU" : remaining(occ[group.id]) != null ? ` — ${remaining(occ[group.id])} yer kaldı` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Health Report */}
          <div className="space-y-2">
            <Label htmlFor="health_report">Sağlık Raporu</Label>
            <Select
              value={formData.health_report}
              onValueChange={(value) => setFormData({ ...formData, health_report: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Yok">Yok</SelectItem>
                <SelectItem value="Var">Var</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Payment Information */}
          <div className="border-t pt-4">
            <h3 className="font-semibold text-lg mb-3">Ödeme Bilgileri</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Ödeme Planı *</Label>
                <Select value={formData.payment_plan} onValueChange={choosePlan}>
                  <SelectTrigger id="payment_plan">
                    <SelectValue placeholder="Plan seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    {plans.map((p) => (
                      <SelectItem key={p.id} value={p.name}>
                        {p.name} ({p.price.toLocaleString("tr-TR")} TL)
                      </SelectItem>
                    ))}
                    {MANUAL_PLANS.map((p) => <SelectItem key={p} value={p}>{p} (Manuel)</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="payment_amount">{secondInstallment > 0 ? "1. Taksit Tutarı (TL)" : "Ödeme Tutarı (TL)"}</Label>
                <Input
                  id="payment_amount"
                  type="number"
                  min="0"
                  value={formData.payment_amount}
                  readOnly={!MANUAL_PLANS.includes(formData.payment_plan)}
                  className={!MANUAL_PLANS.includes(formData.payment_plan) ? "bg-gray-100" : ""}
                  onChange={(e) => setFormData({ ...formData, payment_amount: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Ödeme Durumu</Label>
                <Select value={formData.payment_status} onValueChange={(v) => v && setFormData((prev) => ({ ...prev, payment_status: v }))}>
                  <SelectTrigger id="payment_status"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Bekliyor">Bekliyor (para alınmadı)</SelectItem>
                    <SelectItem value="Ödendi">Ödendi (para alındı)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Ödeme Yöntemi</Label>
                <Select value={formData.payment_method} onValueChange={(v) => v && setFormData((prev) => ({ ...prev, payment_method: v as PaymentMethod }))}>
                  <SelectTrigger id="payment_method"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Nakit">Nakit</SelectItem>
                    <SelectItem value="Kredi Kartı">Kredi Kartı (POS)</SelectItem>
                    <SelectItem value="Havale/EFT">Havale/EFT</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {secondInstallment > 0 && (
              <p className="mt-3 rounded-md bg-blue-50 p-3 text-sm text-blue-800">
                2. taksit ({secondInstallment.toLocaleString("tr-TR")} TL) 45 gün sonrası için borç olarak eklenir.
              </p>
            )}
            <div className="mt-4 space-y-3">
              {([
                ["summer_clothing", "summer_clothing_price", "Yazlık kıyafet alacak"],
                ["winter_clothing", "winter_clothing_price", "Kışlık kıyafet alacak"],
              ] as const).map(([key, priceKey, label]) => (
                <div key={key} className="flex flex-wrap items-center gap-3">
                  <Checkbox id={key} checked={formData[key]} onCheckedChange={(v) => setFormData((prev) => ({ ...prev, [key]: v === true }))} />
                  <Label htmlFor={key} className="cursor-pointer">{label}</Label>
                  {formData[key] && (
                    <Input
                      type="number"
                      min="0"
                      aria-label={`${label} tutarı (TL)`}
                      className="h-9 w-32"
                      value={formData[priceKey]}
                      onChange={(e) => setFormData((prev) => ({ ...prev, [priceKey]: e.target.value }))}
                    />
                  )}
                </div>
              ))}
              {(formData.summer_clothing || formData.winter_clothing) && (
                <div className="flex items-center gap-3">
                  <Checkbox id="clothing_paid" checked={formData.clothing_paid} onCheckedChange={(v) => setFormData((prev) => ({ ...prev, clothing_paid: v === true }))} />
                  <Label htmlFor="clothing_paid" className="cursor-pointer">Kıyafet ücreti alındı</Label>
                </div>
              )}
            </div>
          </div>

          {/* Registration Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="registration_start_date">Kayıt Başlangıç</Label>
              <Input
                id="registration_start_date"
                type="date"
                value={formData.registration_start_date}
                onChange={(e) => setFormData({ ...formData, registration_start_date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="registration_end_date">Kayıt Bitiş</Label>
              <Input
                id="registration_end_date"
                type="date"
                value={formData.registration_end_date}
                onChange={(e) => setFormData({ ...formData, registration_end_date: e.target.value })}
              />
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-md border-2 border-emerald-200 bg-emerald-50 p-3">
            <Checkbox id="convert_kvkk" checked={kvkkConfirmed} onCheckedChange={(v) => setKvkkConfirmed(v === true)} className="mt-1" />
            <Label htmlFor="convert_kvkk" className="cursor-pointer text-sm leading-relaxed">
              Velinin{" "}
              <Link href="/kvkk" target="_blank" className="font-medium text-emerald-700 underline">KVKK Aydınlatma Metni</Link>
              'ni okuyup bilgilendirildiğini teyit ediyorum. <span className="font-semibold">(Zorunlu)</span>
              <span className="mt-1 block text-xs font-normal text-gray-600">
                <Link href="/acik-riza" target="_blank" className="text-emerald-700 underline">Açık Rıza Metni</Link> ayrıca ve isteğe bağlı
                imzalatılır; kaydın şartı değildir. Kayıt sözleşmesi:{" "}
                <Link href="/mesafeli-satis-sozlesmesi" target="_blank" className="text-emerald-700 underline">yazdır</Link>
              </span>
            </Label>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              İptal
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Kaydediliyor..." : "Kaydet"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}