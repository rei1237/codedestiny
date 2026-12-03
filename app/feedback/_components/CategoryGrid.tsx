"use client";

import { Bug, Check, CreditCard, Gauge, Languages, Layout, Lightbulb, MessageSquare, Smartphone, Sparkles, SpellCheck } from "lucide-react";

import { buildFeedbackCategories, type FeedbackCategoryId } from "../_lib/categories";
import { useFeedbackCopy } from "../_lib/copy";
import { INK, INK_MUTED } from "../_lib/styles";

interface CategoryGridProps {
  selected: FeedbackCategoryId | null;
  onSelect: (id: FeedbackCategoryId) => void;
}

const categoryIcons = {
  bug: Bug,
  feature: Lightbulb,
  ui: Layout,
  typo: SpellCheck,
  "ai-quality": Sparkles,
  payment: CreditCard,
  translation: Languages,
  performance: Gauge,
  mobile: Smartphone,
  etc: MessageSquare,
};

export default function CategoryGrid({ selected, onSelect }: CategoryGridProps) {
  const copy = useFeedbackCopy();
  return (
    <fieldset className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      <legend className="sr-only">{copy.categoryGroupAriaLabel}</legend>
      {buildFeedbackCategories(copy).map((category) => {
        const isSelected = selected === category.id;
        const Icon = categoryIcons[category.id];
        return (
          <div key={category.id} className="relative min-w-0">
            <input
              id={`cd-feedback-type-${category.id}`}
              type="radio"
              name="cd-feedback-type"
              value={category.id}
              checked={isSelected}
              onChange={() => onSelect(category.id)}
              aria-labelledby={`cd-feedback-label-${category.id}`}
              aria-describedby={`cd-feedback-hint-${category.id}`}
              className="peer sr-only"
            />
            <label
              htmlFor={`cd-feedback-type-${category.id}`}
              className={`flex h-full min-h-[58px] min-w-0 cursor-pointer items-start gap-2 rounded-xl border px-2.5 py-2.5 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--cd-focus-ring)] ${
                isSelected
                  ? "border-[var(--cd-accent)] bg-[var(--cd-surface-quiet)]"
                  : "border-[var(--cd-line-strong)] bg-[var(--cd-surface)] hover:border-[var(--cd-accent)]"
              }`}
            >
              <Icon aria-hidden="true" className="mt-0.5 h-[17px] w-[17px] shrink-0 text-[var(--cd-accent)]" />
              <span className="min-w-0 flex-1 break-words">
                <span id={`cd-feedback-label-${category.id}`} className={`block text-sm font-bold leading-tight ${INK}`}>{category.label}</span>
                <span id={`cd-feedback-hint-${category.id}`} className={`mt-1 block text-xs leading-snug ${INK_MUTED}`}>{category.hint}</span>
              </span>
              {isSelected && <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--cd-accent)]" />}
            </label>
          </div>
        );
      })}
    </fieldset>
  );
}
