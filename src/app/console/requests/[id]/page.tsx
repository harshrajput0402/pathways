import { RequestDetails } from "@/components/RequestDetails";

export default async function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequestDetails requestId={id} />;
}
