import { formatNaira } from '@/utils/formatCurrency';
import { getPricing, Priced } from '@/lib/price';

/**
 * Shows a product's price. When it is on sale, the normal price is crossed
 * out next to it with a small "-20%" badge. Size and colour of the main price
 * come from the parent element, so it drops into any existing price slot.
 */
export default function PriceTag({ item, badge = true }: { item: Priced | null | undefined; badge?: boolean }) {
    const { now, was, percentOff } = getPricing(item);
    if (was === null) return <>{formatNaira(now)}</>;
    return (
        <span className="inline-flex items-baseline gap-1.5 flex-wrap">
            <span>{formatNaira(now)}</span>
            <s className="text-[0.72em] font-semibold opacity-60">{formatNaira(was)}</s>
            {badge && percentOff > 0 && (
                <span className="self-center text-[10px] leading-none font-extrabold px-1.5 py-1 rounded-full bg-rose-500 text-white">-{percentOff}%</span>
            )}
        </span>
    );
}
