import * as React from "react";
import * as DrawerPrimitive from "@radix-ui/react-dialog";
import { cn } from "../../lib/utils";

export const Drawer = DrawerPrimitive.Root;
export const DrawerTrigger = DrawerPrimitive.Trigger;

export function DrawerContent({
  className,
  children,
  ...props
}: DrawerPrimitive.DialogContentProps) {
  return (
    <DrawerPrimitive.Portal>
      <DrawerPrimitive.Overlay className="fixed inset-0 bg-black/30" />
      <div className="fixed bottom-0 left-0 right-0 z-50">
        <DrawerPrimitive.Content
          className={cn(
            "bg-white dark:bg-gray-900 rounded-t-xl shadow-lg p-4",
            className
          )}
          {...props}
        >
          {children}
        </DrawerPrimitive.Content>
      </div>
    </DrawerPrimitive.Portal>
  );
}

export const DrawerHeader = ({ children }: { children: React.ReactNode }) => (
  <div className="mb-4">{children}</div>
);

export const DrawerTitle = DrawerPrimitive.Title;
