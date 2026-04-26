import React from "react";

export const InputContainer: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  return (
    <div className="flex flex-col rounded-[28px] border border-white/10 bg-white/4 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.22)] backdrop-blur">
      {children}
    </div>
  );
};
