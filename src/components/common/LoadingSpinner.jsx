import { cn } from "@/lib/utils";

const LoadingSpinner = ({ className, size = "md" }) => {
  const sizes = { sm: "w-4 h-4", md: "w-8 h-8", lg: "w-12 h-12" };

  return (
    <div className="flex items-center justify-center p-8">
      <div
        className={cn(
          "border-2 border-gray-200 border-t-blue-600 rounded-full animate-spin",
          sizes[size],
          className
        )}
      />
    </div>
  );
};

export default LoadingSpinner;