import {
  AlertTriangle,
  CircleDot,
  Droplets,
  Fuel,
  MoreHorizontal,
  Plus,
  Receipt,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Truck,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CurrencyInput } from "@/components/shared/currency-input";
import { EXPENSE_CATEGORIES, type ExpenseCategoryKey } from "@/lib/driver/categories";
import { formatBRL } from "@/lib/freight/format";
import type { DriverCheck } from "@/hooks/use-driver-check";

const CATEGORY_ICONS: Record<ExpenseCategoryKey, LucideIcon> = {
  caminhao: Truck,
  manutencao: Wrench,
  borracharia: CircleDot,
  lavagem: Droplets,
  mercado: ShoppingCart,
  caixinha: Wallet,
  chapa: Users,
  pedagio_extra: Receipt,
  combustivel_extra: Fuel,
  multas: AlertTriangle,
  seguro: ShieldCheck,
  outros: MoreHorizontal,
};

export const AdditionalExpensesCard = ({ check }: { check: DriverCheck }) => {
  const { expenses, updateExpense, removeExpense, addExpense } = check;
  const { additionalCost } = check.result;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <CardTitle>Despesas adicionais</CardTitle>
            <CardDescription>
              Lance o que já gastou ou vai gastar na viagem e categorize cada despesa.
            </CardDescription>
          </div>
          <Badge variant={additionalCost > 0 ? "money" : "secondary"}>
            {formatBRL(additionalCost)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {expenses.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border-strong px-4 py-6 text-center">
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              Nenhuma despesa lançada. Adicione pedágio extra, lavagem, borracharia, mercado,
              caixinha, chapa e o que mais sair do bolso.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="hidden gap-2 px-1 sm:grid sm:grid-cols-[minmax(0,1fr)_200px_130px_44px]">
              <span className="label-caps">Descrição</span>
              <span className="label-caps">Categoria</span>
              <span className="label-caps">Valor</span>
              <span />
            </div>
            {expenses.map((expense, index) => {
              return (
                <div
                  key={expense.id}
                  className="grid gap-2 rounded-lg border border-border bg-muted/30 p-2.5 sm:grid-cols-[minmax(0,1fr)_200px_130px_44px] sm:items-center sm:border-0 sm:bg-transparent sm:p-0"
                >
                  <Input
                    value={expense.description}
                    placeholder="Ex.: troca de óleo, almoço, lavagem"
                    aria-label={`Descrição da despesa ${index + 1}`}
                    onChange={(event) =>
                      updateExpense(expense.id, { description: event.target.value })
                    }
                  />
                  <Select
                    value={expense.category}
                    onValueChange={(value) =>
                      updateExpense(expense.id, { category: value as ExpenseCategoryKey })
                    }
                  >
                    <SelectTrigger aria-label={`Categoria da despesa ${index + 1}`}>
                      <SelectValue className="truncate text-[13px]" />
                    </SelectTrigger>
                    <SelectContent>
                      {EXPENSE_CATEGORIES.map((category) => {
                        const CategoryIcon = CATEGORY_ICONS[category.key];
                        return (
                          <SelectItem key={category.key} value={category.key}>
                            <span className="flex items-center gap-2">
                              <CategoryIcon className="h-3.5 w-3.5 text-muted-foreground" />
                              {category.label}
                            </span>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  <CurrencyInput
                    ariaLabel={`Valor da despesa ${index + 1}`}
                    value={expense.value}
                    onChange={(value) => updateExpense(expense.id, { value: value ?? 0 })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remover despesa ${index + 1}`}
                    className="text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                    onClick={() => removeExpense(expense.id)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              );
            })}
          </div>
        )}

        <Button type="button" variant="outline" size="sm" onClick={addExpense}>
          <Plus />
          Adicionar despesa
        </Button>
      </CardContent>
    </Card>
  );
};
