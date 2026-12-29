ALTER POLICY "Staff or recipient read package photos" ON storage.objects
TO authenticated
USING (
  bucket_id = 'package-photos'
  AND (
    EXISTS (
      SELECT 1
      FROM public.property_memberships AS membership
      JOIN public.user_roles AS staff_role ON staff_role.user_id = membership.user_id
      WHERE membership.user_id = (SELECT auth.uid())
        AND membership.status = 'approved'
        AND staff_role.role IN ('admin', 'petugas')
        AND membership.property_id::text = (storage.foldername(storage.objects.name))[1]
    )
    OR EXISTS (
      SELECT 1
      FROM public.package_photos AS photo
      JOIN public.packages AS package ON package.id = photo.package_id
      WHERE photo.storage_path = storage.objects.name
        AND package.recipient_id = (SELECT auth.uid())
    )
  )
);