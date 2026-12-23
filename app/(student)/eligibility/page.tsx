import { redirect } from "next/navigation";

export const metadata = { title: "Eligibility checker" };

export default function EligibilityPage() {
  redirect("/search");
}
