import { redirect } from "next/navigation";

/** Legacy route — canonical path is /review-playbook. */
export default async function ComplianceCockpitRedirectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<never> {
  const params = await searchParams;
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") qs.set(key, value);
    else if (Array.isArray(value)) {
      for (const v of value) qs.append(key, v);
    }
  }
  const suffix = qs.toString();
  redirect(suffix ? `/review-playbook?${suffix}` : "/review-playbook");
}
