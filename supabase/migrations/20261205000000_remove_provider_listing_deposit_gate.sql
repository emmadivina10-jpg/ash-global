-- Retire any legacy provider-wide listing/subscription gate without changing
-- subscription payment history or any other marketplace payment records.
-- The provider_profiles trigger (enforce_provider_live) already applies this
-- policy to new and updated profiles; this backfill also unlocks existing
-- providers with a business name, including profiles with pending subscriptions.
UPDATE public.provider_profiles AS provider
SET billing_mode = 'COMMISSION',
    is_live = coalesce(nullif(btrim(provider.business_name), ''), NULL) IS NOT NULL,
    updated_at = now()
WHERE provider.billing_mode IS DISTINCT FROM 'COMMISSION'
   OR provider.is_live IS DISTINCT FROM
      (coalesce(nullif(btrim(provider.business_name), ''), NULL) IS NOT NULL);
