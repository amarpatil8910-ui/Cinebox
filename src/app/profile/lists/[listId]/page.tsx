import type { Metadata } from "next";
import { CustomListPage } from "@/components/CustomListPage";

export const metadata: Metadata = {
  title: "Custom List | Cinesay",
  description: "View this custom movie list on Cinesay.",
};

export default function CustomListRoutePage() {
  return <CustomListPage />;
}
