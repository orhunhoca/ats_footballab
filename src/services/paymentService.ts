import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { iyzicoService } from "./iyzicoService";
import { whatsappService } from "./whatsappService";
import { SITE_URL } from "@/lib/siteUrl";

export type PaymentHistory = Database["public"]["Tables"]["payment_history"]["Row"];
export type PaymentMethod = "Nakit" | "Kredi Kartı" | "Havale/EFT" | "Online Ödeme" | "Diğer";
export type PaymentStatus = "paid" | "pending" | "overdue" | "cancelled";
export type PaymentType = "registration" | "summer_clothing" | "winter_clothing" | "other";

interface CreatePaymentData {
  studentId: string;
  amount: number;
  paymentMethod: string; // Changed to string to match DB enum or specific type
  paymentType: string;
  installmentNumber?: number;
  notes?: string;
  paymentDate?: string;
  /** Havale/EFT ödemesinin yattığı banka hesabı (isteğe bağlı) */
  bankAccountId?: string | null;
}

export interface PaymentCorrection {
  amount: number;
  paymentMethod: string;
  paymentType: string;
  /** ISO tarih-saat */
  paymentDate: string;
  bankAccountId?: string | null;
  installmentNumber?: number | null;
  notes?: string | null;
}

export const paymentService = {
  /**
   * Create a new payment record
   */
  async createPayment(data: CreatePaymentData) {
    const { data: payment, error } = await supabase
      .from("payment_history")
      .insert({
        student_id: data.studentId,
        amount: data.amount,
        payment_method: data.paymentMethod,
        payment_type: data.paymentType,
        bank_account_id: data.bankAccountId ?? null,
        installment_number: data.installmentNumber,
        notes: data.notes,
        payment_date: data.paymentDate || new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating payment:", error);
      throw error;
    }

    // Öğrencinin ödeme durumu (Ödendi / Kısmi Ödeme / Bekliyor) veritabanı trigger'ıyla güncellenir
    return payment;
  },

  /**
   * Get all payments for a student
   */
  async getStudentPayments(studentId: string) {
    const { data, error } = await supabase
      .from("payment_history")
      .select("*")
      .eq("student_id", studentId)
      .order("payment_date", { ascending: false });

    if (error) {
      console.error("Error fetching student payments:", error);
      throw error;
    }

    return data || [];
  },

  /**
   * Get all payments with student details
   */
  async getAllPayments(branchId?: string | null) {
    let query = supabase
      .from("payment_history")
      .select(`
        *,
        students (
          name
        )
      `)
      .order("payment_date", { ascending: false });
    if (branchId) query = query.eq("branch_id", branchId);
    const { data, error } = await query;

    if (error) {
      console.error("Error fetching payments:", error);
      throw error;
    }

    return data || [];
  },

  /**
   * Get payment statistics
   */
  async getPaymentStats(branchId?: string | null): Promise<{
    totalRevenue: number;
    pendingPayments: number;
    monthlyRevenue: number;
  }> {
    try {
      let allQuery = supabase.from("payment_history").select("amount");
      if (branchId) allQuery = allQuery.eq("branch_id", branchId);
      const { data: all } = await allQuery;

      const totalRevenue = all?.reduce((sum, p) => sum + p.amount, 0) || 0;

      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);

      let monthlyQuery = supabase
        .from("payment_history")
        .select("amount")
        .gte("payment_date", monthStart.toISOString());
      if (branchId) monthlyQuery = monthlyQuery.eq("branch_id", branchId);
      const { data: monthly } = await monthlyQuery;

      const monthlyRevenue = monthly?.reduce((sum, p) => sum + p.amount, 0) || 0;

      // Bekleyen = borç kalemi olan öğrencilerin kalan bakiyeleri toplamı
      let balanceQuery = supabase.from("student_balances").select("balance");
      if (branchId) balanceQuery = balanceQuery.eq("branch_id", branchId);
      const { data: balances } = await balanceQuery;
      const pendingPayments = (balances || []).reduce((sum, b) => sum + Math.max(0, Number(b.balance) || 0), 0);

      return {
        totalRevenue,
        pendingPayments,
        monthlyRevenue,
      };
    } catch (error) {
      console.error("Error getting payment stats:", error);
      return {
        totalRevenue: 0,
        pendingPayments: 0,
        monthlyRevenue: 0,
      };
    }
  },

  /** Yanlış girilen ödemeyi düzeltir (öğrenci değiştirilemez). Eski hâli payment_audit'e yazılır. */
  async updatePayment(paymentId: string, data: PaymentCorrection) {
    const { data: rows, error } = await supabase
      .from("payment_history")
      .update({
        amount: data.amount,
        payment_method: data.paymentMethod,
        payment_type: data.paymentType,
        payment_date: data.paymentDate,
        bank_account_id: data.bankAccountId ?? null,
        installment_number: data.installmentNumber ?? null,
        notes: data.notes ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", paymentId)
      .select("id");
    if (error) throw error;
    if (!rows?.length) throw new Error("Ödeme bulunamadı ya da düzeltme yetkiniz yok.");
  },

  /** Yanlış girilen ödemeyi siler; silinen kayıt payment_audit'te kalır. Borç ve durum kendiliğinden güncellenir. */
  async deletePayment(paymentId: string) {
    const { data: rows, error } = await supabase
      .from("payment_history")
      .delete()
      .eq("id", paymentId)
      .select("student_id, payment_type");
    if (error) throw error;
    if (!rows?.length) throw new Error("Ödeme bulunamadı ya da silme yetkiniz yok.");

    // Silinen, öğrencinin tek kıyafet ödemesiyse karttaki "kıyafet ödendi" işareti de kalkar
    const { student_id, payment_type } = rows[0];
    if (payment_type === "summer_clothing" || payment_type === "winter_clothing") {
      const { count, error: countError } = await supabase
        .from("payment_history")
        .select("id", { count: "exact", head: true })
        .eq("student_id", student_id)
        .eq("payment_type", payment_type);
      if (!countError && count === 0) {
        await supabase
          .from("students")
          .update(payment_type === "summer_clothing" ? { summer_clothing_paid: false, clothing_payment_status: "Ödenmedi" } : { winter_clothing_paid: false, clothing_payment_status: "Ödenmedi" })
          .eq("id", student_id);
      }
    }
  },

  /** Son düzeltme/silme kayıtları (yalnız yönetim) */
  async getPaymentAudit(branchId?: string | null) {
    let query = supabase.from("payment_audit").select("*").order("changed_at", { ascending: false }).limit(100);
    if (branchId) query = query.eq("branch_id", branchId);
    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  },

  /** iyzico ile alınmış ödemeler (elle değiştirilemez) ve bekleyen online bağlantı sayısı */
  async getOnlinePaymentInfo(): Promise<{ lockedIds: Set<string>; activeLinks: number }> {
    const { data, error } = await supabase.from("online_payments").select("payment_history_id, status, expires_at");
    if (error) throw error;
    const now = new Date().toISOString();
    return {
      lockedIds: new Set((data ?? []).map((r) => r.payment_history_id).filter((v): v is string => !!v)),
      activeLinks: (data ?? []).filter((r) => r.status === "pending" && r.expires_at > now).length,
    };
  },

  // Create online payment link
  async createOnlinePayment(params: {
    studentId: string;
    amount: number;
    paymentType: string;
    description?: string;
    sendViaWhatsApp?: boolean;
  }): Promise<{
    success: boolean;
    paymentLink?: string;
    error?: string;
    /** Link oluşturuldu ama WhatsApp mesajı gönderilemediyse nedeni */
    whatsappError?: string;
  }> {
    try {
      // Get student info
      const { data: student, error: studentError } = await supabase
        .from("students")
        .select("name, father_phone, mother_phone, father_name, mother_name")
        .eq("id", params.studentId)
        .single();

      if (studentError) throw studentError;

      // Create payment link via iyzico
      const result = await iyzicoService.createPaymentLink({
        studentId: params.studentId,
        studentName: student.name,
        amount: params.amount,
        paymentType: params.paymentType,
        description: params.description,
        parentPhone: student.father_phone || student.mother_phone || undefined
      });

      if (!result.success) {
        return result;
      }

      // Send via WhatsApp if requested
      if (params.sendViaWhatsApp && result.paymentLink) {
        const parentPhone = student.father_phone || student.mother_phone;
        
        if (parentPhone) {
          try {
            await whatsappService.sendCustomMessage(
              parentPhone,
            `🔐 FOOTBALLAB ONLINE ÖDEME\n\n` +
            `Öğrenci: ${student.name}\n` +
            `Tutar: ${params.amount.toLocaleString("tr-TR")} TL\n` +
            `Açıklama: ${params.description || params.paymentType}\n\n` +
            `Güvenli ödeme linki:\n${result.paymentLink}\n\n` +
            `Ödemeden önce okuyunuz:\nÖn bilgilendirme: ${SITE_URL}/on-bilgilendirme\nSözleşme: ${SITE_URL}/mesafeli-satis-sozlesmesi\nİptal ve iade: ${SITE_URL}/iptal-iade\n\n` +
            `⏰ Link 24 saat geçerlidir.\n` +
            `✅ Ödemeniz onaylandığında otomatik bildirim alacaksınız.`
            );
          } catch (error) {
            console.error("Payment link WhatsApp send failed:", error);
            return {
              ...result,
              whatsappError: error instanceof Error ? error.message : "WhatsApp gönderimi başarısız",
            };
          }
        }
      }

      return result;
    } catch (error) {
      console.error("Error creating online payment:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Online ödeme oluşturulamadı"
      };
    }
  },
};