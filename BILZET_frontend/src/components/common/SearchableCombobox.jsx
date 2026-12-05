import SearchableSelect from "./SearchableSelect";

/**
 * SearchableCombobox
 * Searchable select with inline option creation ("Add new ...") when permitted.
 * Used as the standard control for Choose Category, Customer, Supplier, etc.
 */
export default function SearchableCombobox({
  canCreate = false,
  onCreateOption,
  createLabel = "Add",
  ...props
}) {
  return (
    <SearchableSelect
      allowCreate={Boolean(canCreate && onCreateOption)}
      onCreateOption={onCreateOption}
      createLabel={createLabel}
      {...props}
    />
  );
}
