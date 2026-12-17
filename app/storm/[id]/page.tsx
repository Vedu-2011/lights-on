import { PlainPage } from "@/components/PlainPage";

export default function Page(_props: { params: Promise<{ id: string }> }) {
  return <PlainPage title="Storm">A storm and the homes in its path.</PlainPage>;
}
