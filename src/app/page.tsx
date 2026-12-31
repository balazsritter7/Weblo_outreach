import { Suspense } from "react";
import { connection } from "next/server";
import { DashboardApp } from "@/components/DashboardApp";
import { getDashboardData } from "@/lib/dashboard";

async function DashboardLoader() {
  await connection();
  const data = await getDashboardData(false);
  return <DashboardApp initialData={data} />;
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto grid min-h-screen w-full max-w-7xl gap-3 px-4 py-8 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 7 }).map((_, index) => (
            <div key={index} className="card h-32 animate-pulse" />
          ))}
        </div>
      }
    >
      <DashboardLoader />
    </Suspense>
  );
}
