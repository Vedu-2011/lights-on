import { PlainPage } from "@/components/PlainPage";

export default function Page(_props: { params: Promise<{ ccn: string }> }) {
  return <PlainPage title="Nursing home">What CMS lists for this home.</PlainPage>;
}
