import { Suspense } from "react";
import { redirect } from "next/navigation";

async function RedirectInner({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  const { shareId } = await params;
  redirect(`/report/${encodeURIComponent(shareId)}`);
  return null;
}

export default function LegacyReportsRedirect({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <RedirectInner params={params} />
    </Suspense>
  );
}
