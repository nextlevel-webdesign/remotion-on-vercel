import React, { useMemo } from "react";

export const ProgressBar: React.FC<{
  progress: number;
}> = ({ progress }) => {
  const fill: React.CSSProperties = useMemo(() => {
    return {
      width: `${progress * 100}%`,
    };
  }, [progress]);

  return (
    <div>
      <div className="mt-2.5 mb-6 h-2.5 w-full appearance-none overflow-hidden rounded-full bg-white/10">
        <div className="h-2.5 bg-[#f00036]" style={fill}></div>
      </div>
    </div>
  );
};
