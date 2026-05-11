"use client";

import dynamic from "next/dynamic";

const DynamicLocationPicker = dynamic(() => import("./LocationPicker"), {
  ssr: false,
  loading: () => (
    <div className="h-64 w-full rounded-xl bg-zinc-50 dark:bg-zinc-900 animate-pulse flex items-center justify-center">
      <p className="text-xs text-zinc-400 font-medium uppercase tracking-widest">Loading Map...</p>
    </div>
  ),
});

interface LocationPickerWrapperProps {
  initialLat?: number;
  initialLng?: number;
  onLocationSelect: (lat: number, lng: number) => void;
}

export default function LocationPickerWrapper(props: LocationPickerWrapperProps) {
  return <DynamicLocationPicker {...props} />;
}
