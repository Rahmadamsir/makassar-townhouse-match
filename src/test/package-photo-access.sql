-- Regression cases for the deployed package photo SELECT policy.
-- Run through the Lovable Cloud read-query tool. Every passed value must be true.
-- The predicate below is pg_policies.qual, with auth.uid() replaced by
-- objects.caller_id so multiple callers can be checked without real accounts.
WITH property_memberships(user_id, property_id, status) AS (
  VALUES ('staff', 'property-a', 'approved'::public.membership_status),
         ('admin', 'property-a', 'approved'::public.membership_status),
         ('pending', 'property-a', 'pending'::public.membership_status),
         ('resident', 'property-a', 'approved'::public.membership_status)
), user_roles(user_id, role) AS (
  VALUES ('staff', 'petugas'::public.app_role),
         ('admin', 'admin'::public.app_role),
         ('pending', 'petugas'::public.app_role),
         ('resident', 'penghuni'::public.app_role)
), packages(id, recipient_id) AS (
  VALUES (1, 'resident'), (2, 'other-resident')
), package_photos(package_id, storage_path) AS (
  VALUES (1, 'property-a/own.jpg'), (2, 'property-a/other.jpg')
), objects(case_name, bucket_id, name, caller_id, expected) AS (
  VALUES
    ('resident reads own photo', 'package-photos', 'property-a/own.jpg', 'resident', true),
    ('resident cannot read another photo', 'package-photos', 'property-a/other.jpg', 'resident', false),
    ('resident cannot read unlinked upload', 'package-photos', 'property-a/new.jpg', 'resident', false),
    ('staff reads property photo', 'package-photos', 'property-a/other.jpg', 'staff', true),
    ('staff reads unlinked upload', 'package-photos', 'property-a/new.jpg', 'staff', true),
    ('admin reads property photo', 'package-photos', 'property-a/other.jpg', 'admin', true),
    ('staff cannot read another property', 'package-photos', 'property-b/new.jpg', 'staff', false),
    ('pending staff cannot read photos', 'package-photos', 'property-a/other.jpg', 'pending', false),
    ('unrelated user cannot read photos', 'package-photos', 'property-a/own.jpg', 'stranger', false),
    ('signed-out caller cannot read photos', 'package-photos', 'property-a/own.jpg', NULL, false),
    ('another bucket is denied', 'other-bucket', 'property-a/own.jpg', 'resident', false)
), decisions AS (
  SELECT case_name, expected,
    ((bucket_id = 'package-photos'::text) AND ((EXISTS ( SELECT 1
      FROM (property_memberships membership
        JOIN user_roles staff_role ON ((staff_role.user_id = membership.user_id)))
      WHERE ((membership.user_id = ( SELECT objects.caller_id AS uid))
        AND (membership.status = 'approved'::public.membership_status)
        AND (staff_role.role = ANY (ARRAY['admin'::public.app_role, 'petugas'::public.app_role]))
        AND ((membership.property_id)::text = (storage.foldername(objects.name))[1]))))
      OR (EXISTS ( SELECT 1
        FROM (package_photos photo JOIN packages package ON ((package.id = photo.package_id)))
        WHERE ((photo.storage_path = objects.name)
          AND (package.recipient_id = ( SELECT objects.caller_id AS uid))))))) AS allowed
  FROM objects
)
SELECT case_name, allowed, expected, allowed IS NOT DISTINCT FROM expected AS passed
FROM decisions ORDER BY case_name;