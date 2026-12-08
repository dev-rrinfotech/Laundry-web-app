import React from "react";

interface CardContentProps extends React.HTMLAttributes<HTMLDivElement> {}

export const CardContent: React.FC<CardContentProps> = ({ children, className, ...props }) => {
  return (
    <div className={`pt-2 ${className}`} {...props}>
      {children}
    </div>
  );
};
