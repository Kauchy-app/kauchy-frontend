/**
 * Sale-price helpers. The backend sends `price` (normal price) and an optional
 * `sale_price`. A sale only counts when it is above 0 and below `price`;
 * this mirrors Product.on_sale / current_price on the backend.
 */
export type Priced = { price?: number | string | null; sale_price?: number | string | null };

export function getPricing(p: Priced | null | undefined) {
    const price = Number(p?.price) || 0;
    const sale = p?.sale_price === null || p?.sale_price === undefined || p?.sale_price === '' ? NaN : Number(p.sale_price);
    const onSale = Number.isFinite(sale) && sale > 0 && sale < price;
    return {
        now: onSale ? sale : price,
        was: onSale ? price : null,
        percentOff: onSale ? Math.round((1 - sale / price) * 100) : 0,
    };
}
