import { redirect } from "next/navigation";

/** An application opens on its preparation screen (maquette 10). */
export default async function ApplicationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/candidatures/${encodeURIComponent(id)}/preparer`);
}
