import { Topbar } from "@/components/shell/topbar";
import { ComingSoon } from "@/components/dashboard/coming-soon";

export default function PlaceholderPage() {
  return (
    <>
      <Topbar title="MCA Compliance" subtitle="Portfolio-wide view, coming in a later build phase" />
      <ComingSoon title="MCA Compliance" />
    </>
  );
}
