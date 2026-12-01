import React, { Suspense, lazy } from 'react';
import { Landmark } from 'lucide-react';

const Spline = lazy(() => import('@splinetool/react-spline'));

interface SplineSceneProps {
  scene: string;
  className?: string;
}

class SplineErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#23321e] via-[#1c2818] to-[#131b10] p-6 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#88a66e]/30 bg-[#627e4a]/20 text-[#c1deee]">
            <Landmark className="h-8 w-8" aria-hidden="true" />
          </div>
          <p className="text-xs font-medium text-[#dcecf5]">
            GraminArtha Financial Studio
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

export function SplineScene({ scene, className }: SplineSceneProps) {
  return (
    <SplineErrorBoundary>
      <Suspense
        fallback={
          <div className="flex h-full w-full items-center justify-center">
            <span className="loader" aria-label="Loading 3D preview" />
          </div>
        }
      >
        <Spline scene={scene} className={className} />
      </Suspense>
    </SplineErrorBoundary>
  );
}
