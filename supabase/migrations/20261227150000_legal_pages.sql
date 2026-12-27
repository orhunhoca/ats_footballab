-- Sözleşme ve politika sayfaları için ek şirket alanları.
--   business_name        : işletme / marka adı (ör. okulun adı)
--   show_tax_info        : vergi dairesi/no herkese açık sözleşmelerde görünsün mü? (varsayılan HAYIR; şahıs işletmesinde no = TCKN olabilir)
--   refund_extra_terms   : okula özel ek iptal/iade koşulları (serbest metin)
--   legal_texts_reviewed : metinleri hukukçu inceledi (sayfalardaki "taslak" uyarısı kalkar)
ALTER TABLE public.company_settings
  ADD COLUMN IF NOT EXISTS business_name text,
  ADD COLUMN IF NOT EXISTS show_tax_info boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS refund_extra_terms text,
  ADD COLUMN IF NOT EXISTS legal_texts_reviewed boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.get_public_company_info()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT jsonb_build_object(
       'legal_name', legal_name,
       'business_name', business_name,
       'mersis_no', mersis_no,
       'address', address,
       'phone', phone,
       'email', email,
       'kep_address', kep_address,
       'website', website,
       'kvkk_contact_email', kvkk_contact_email,
       'verbis_number', verbis_number,
       'tax_office', CASE WHEN show_tax_info THEN tax_office END,
       'tax_number', CASE WHEN show_tax_info THEN tax_number END,
       'refund_extra_terms', refund_extra_terms,
       'legal_texts_reviewed', legal_texts_reviewed
     ) FROM public.company_settings LIMIT 1),
    '{}'::jsonb)
$$;
REVOKE ALL ON FUNCTION public.get_public_company_info() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_company_info() TO anon, authenticated, service_role;
