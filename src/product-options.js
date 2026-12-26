import { local } from "./i18n";
const defaults = [
  { id: "size", label: "Size" },
  { id: "colour", label: "Colour" },
];
export const fieldsFor = (product) => product.optionFields ?? defaults;
export const optionValue = (variant, id) =>
  variant.options?.find((option) => option.fieldId === id)?.value ??
  variant[id] ??
  "";
export function variantText(product, variant) {
  const fields = fieldsFor(product);
  return fields
    .map(
      (field) =>
        local(product, field.label) +
        ": " +
        local(product, optionValue(variant, field.id)),
    )
    .join(" · ");
}
export function snapshotText(row) {
  return row.optionDetails
    ? row.optionDetails
        .map((option) => option.label + ": " + option.value)
        .join(" · ")
    : [row.size, row.colour].filter(Boolean).join(" · ");
}
