import { redirect } from "next/navigation";

/** /map has no page of its own: the national map is on the home page. (/map/<view>.svg images live next door.) */
export default function MapIndex() {
  redirect("/");
}
