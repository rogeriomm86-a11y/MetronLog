export type ExpenseCategoryKey =
  | "caminhao"
  | "manutencao"
  | "borracharia"
  | "lavagem"
  | "mercado"
  | "caixinha"
  | "chapa"
  | "pedagio_extra"
  | "combustivel_extra"
  | "multas"
  | "seguro"
  | "outros";

export type ExpenseCategory = {
  key: ExpenseCategoryKey;
  label: string;
};

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  { key: "caminhao", label: "Caminhão" },
  { key: "manutencao", label: "Manutenção" },
  { key: "borracharia", label: "Borracharia" },
  { key: "lavagem", label: "Lavagem do caminhão" },
  { key: "mercado", label: "Mercado / alimentação" },
  { key: "caixinha", label: "Caixinha" },
  { key: "chapa", label: "Chapa / ajudante" },
  { key: "pedagio_extra", label: "Pedágio extra" },
  { key: "combustivel_extra", label: "Combustível extra" },
  { key: "multas", label: "Multas" },
  { key: "seguro", label: "Seguro" },
  { key: "outros", label: "Outros" },
];

export const getCategoryLabel = (key: ExpenseCategoryKey): string =>
  EXPENSE_CATEGORIES.find((category) => category.key === key)?.label ?? "Outros";
