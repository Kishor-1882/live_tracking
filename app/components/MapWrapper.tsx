"use client";

import dynamic from "next/dynamic";

const DynamicMap = dynamic(() => import("./LiveMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-zinc-100 dark:bg-zinc-900">
      <p className="text-sm text-zinc-500">Initializing live map...</p>
    </div>
  ),
});

interface Vehicle {
  id: string | number;
  name: string;
  avatar: string;
  position: [number, number];
  status: string;
}

interface MapWrapperProps {
  center?: [number, number];
  vehicles?: Vehicle[];
  route?: [number, number][];
  startPos?: [number, number];
  endPos?: [number, number];
}

export default function MapWrapper({ center, vehicles, route, startPos, endPos }: MapWrapperProps) {
  return <DynamicMap center={center} vehicles={vehicles} route={route} startPos={startPos} endPos={endPos} />;
}
