"use client";
import React from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { MapPin } from 'lucide-react';
import { formatNaira } from '@/utils/formatCurrency';
import PriceTag from '@/components/PriceTag';

interface Product {
    _id?: string;
    id?: string | number;
    product_name: string;
    price: number;
    vendor_username?: string;
    institute?: string;
    image_url?: string[];
    [key: string]: any;
}

interface ProductCardProps {
    product: Product;
    onClick: (product: Product) => void;
}

export default function ProductCard({ product, onClick }: ProductCardProps) {
    const img = product.image_url && product.image_url.length > 0 ? product.image_url[0] : '/placeholder.svg';
    return (
        <motion.button
            type="button"
            onClick={() => onClick(product)}
            whileHover={{ y: -6 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 26 }}
            className="group text-left w-full bg-white dark:bg-white/[0.04] rounded-[1.25rem] overflow-hidden border border-black/5 dark:border-white/10 shadow-legacy-card hover:shadow-legacy-hover transition-shadow"
        >
            <div className="relative w-full aspect-[4/3.4] bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                <Image
                    src={img}
                    alt={product.product_name}
                    fill
                    sizes="(max-width: 768px) 50vw, 260px"
                    className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
                />
                <span className="absolute left-2.5 bottom-2.5 px-2.5 py-1 rounded-full bg-white/90 dark:bg-black/70 backdrop-blur text-[13px] font-extrabold text-blue-700 dark:text-amber-300 shadow-sm">
                    <PriceTag item={product} />
                </span>
            </div>
            <div className="p-3.5">
                <p className="text-sm font-semibold text-zinc-900 dark:text-white leading-snug line-clamp-2 min-h-[2.5em]">{product.product_name}</p>
                <div className="mt-2 flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="truncate font-medium">@{product.vendor_username || 'vendor'}</span>
                    {product.institute && (
                        <span className="flex items-center gap-0.5 truncate max-w-[55%]"><MapPin size={12} className="shrink-0" />{product.institute}</span>
                    )}
                </div>
            </div>
        </motion.button>
    );
}
