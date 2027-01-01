import { LoadingState } from "@/components/LoadingState";

export default function Loading() {
  return <main className="page-loading"><LoadingState message="Loading page…" /></main>;
}
