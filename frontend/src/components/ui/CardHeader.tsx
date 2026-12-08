import React from "react";

interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {}

export const CardHeader: React.FC<CardHeaderProps> = ({ children, className, ...props }) => {
  return (
    <div className={`mb-2 ${className}`} {...props}>
      {children}
    </div>
  );
};
