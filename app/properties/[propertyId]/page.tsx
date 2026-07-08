import { redirect } from "next/navigation";

export default function PropertyPage({
  params,
}: {
  params: { propertyId: string };
}) {
  redirect(`/properties/${params.propertyId}/mortgage`);
}
