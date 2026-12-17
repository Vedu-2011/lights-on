import { PlainPage } from "@/components/PlainPage";

export default function Page(_props: { params: Promise<{ fips: string }> }) {
  return <PlainPage title="County">Homes in this county.</PlainPage>;
}
