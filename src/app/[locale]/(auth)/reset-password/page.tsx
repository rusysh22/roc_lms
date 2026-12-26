import { ResetForm } from "@/components/auth-form";
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  return <ResetForm token={(await searchParams).token ?? ""} />;
}
