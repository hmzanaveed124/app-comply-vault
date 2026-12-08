import { HomeSkeleton } from "~/components/home/home-skeletons";

export default function DashboardLoading(): React.JSX.Element {
  return (
    <div className="min-h-0 bg-surface-page px-4 py-6 sm:px-6 lg:py-8">
      <HomeSkeleton />
    </div>
  );
}
