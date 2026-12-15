"use client";
import React from 'react';
import { motion } from 'framer-motion';
import { LayoutGrid, Smartphone, BookOpen, Armchair, Shirt, Dumbbell, Utensils, Gift } from 'lucide-react';
import { spring } from './ui/motion';

interface CategoryNavProps {
    categories: { id: string; label: string }[];
    currentCategory: string;
    onSelectCategory: (id: string) => void;
}

const ICONS: Record<string, React.ElementType> = {
    all: LayoutGrid, electronics: Smartphone, books: BookOpen, furniture: Armchair,
    clothing: Shirt, sports: Dumbbell, food: Utensils, christmas: Gift,
};

/** Horizontally scrolling category chips with a sliding active pill. */
export default function CategoryNav({ categories, currentCategory, onSelectCategory }: CategoryNavProps) {
    return (
        <div className="overflow-x-auto scrollbar-hide -mx-2.5 px-2.5 sm:mx-0 sm:px-0" role="tablist" aria-label="Categories">
            <div className="flex gap-2 min-w-max py-1">
                {categories.map(cat => {
                    const Icon = ICONS[cat.id] || LayoutGrid;
                    const active = currentCategory === cat.id;
                    return (
                        <button
                            key={cat.id}
                            role="tab"
                            aria-selected={active}
                            onClick={() => onSelectCategory(cat.id)}
                            className={`relative flex items-center gap-2 h-10 px-4 rounded-full text-sm font-semibold transition-colors ${
                                active ? 'text-white' : 'text-zinc-600 dark:text-zinc-300 bg-white dark:bg-white/5 border border-black/5 dark:border-white/10 hover:text-blue-700 dark:hover:text-white'
                            }`}
                        >
                            {active && <motion.span layoutId="cat-pill" transition={spring} className="absolute inset-0 rounded-full bg-blue-600" />}
                            <Icon size={16} className="relative" />
                            <span className="relative">{cat.label}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
