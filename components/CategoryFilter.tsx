type CategoryFilterProps = {
  categories: string[];
  activeCategory: string;
  onCategoryChange: (category: string) => void;
};

export function CategoryFilter({
  categories,
  activeCategory,
  onCategoryChange,
}: CategoryFilterProps) {
  return (
    <div
      className="hide-scrollbar flex gap-5 overflow-x-auto px-3 sm:gap-7 sm:px-6 lg:px-8"
      role="group"
      aria-label="Filter by category"
    >
      {categories.map((category) => (
        <button
          type="button"
          key={category}
          aria-pressed={activeCategory === category}
          className={`shrink-0 border-b-2 px-0.5 py-3 text-sm font-semibold transition ${
            activeCategory === category
              ? "border-foreground text-foreground"
              : "border-transparent text-muted hover:text-foreground"
          }`}
          onClick={() => onCategoryChange(category)}
        >
          {category}
        </button>
      ))}
    </div>
  );
}
