"use client";
import { Sparkles, TreePine } from 'lucide-react';

/** "Christmas picks" when the row is showing vendors' Christmas items, otherwise the normal Spotlight title. */
export default function SpotlightTitle({ festive }: { festive: boolean }) {
    return (
        <div>
            <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-white flex items-center gap-2">
                {festive
                    ? <><TreePine size={22} className="text-emerald-600 dark:text-emerald-400" /> Christmas picks</>
                    : <><Sparkles size={22} className="text-amber-500" /> Spotlight</>}
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
                {festive ? 'Gifts and Christmas items from vendors' : 'Fresh picks from vendors'}
            </p>
        </div>
    );
}
