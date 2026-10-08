import { Topbar } from "@/components/shell/topbar";
import { ComingSoon } from "@/components/dashboard/coming-soon";

export default function PortfolioOverviewPage() {
  return (
    <>
      <Topbar title="Portfolio Overview" subtitle="Multi-organisation view across all programmes and thematic areas" />
      <ComingSoon title="Portfolio Overview" description="Full dashboard build lands in Phase 3." />
    </>
  );
}
