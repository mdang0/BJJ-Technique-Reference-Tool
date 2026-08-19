import { categoryStyles, type Category } from "@/lib/categories";

export function CategoryBadge({
  category,
  className = "",
}: {
  category: Category;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${categoryStyles[category].badge} ${className}`}
    >
      {category}
    </span>
  );
}
