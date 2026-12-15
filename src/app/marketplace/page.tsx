"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import Footer from '@/components/Footer';
import { useFestive } from '@/components/festive/useFestive';
import { FESTIVE_CATEGORY } from '@/lib/season';
import SpotlightTitle from '@/components/festive/SpotlightTitle';
import HeroBanner from '@/components/HeroBanner';
import CategoryNav from '@/components/CategoryNav';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Search, PackageSearch, ChevronLeft, ChevronRight } from 'lucide-react';
import { FadeIn, Skeleton, EmptyState, staggerItem } from '@/components/ui/motion';

export default function Home(): JSX.Element {
  const { user } = useAuth();
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentCategory, setCurrentCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 40;

  const festive = useFestive();
  const categories = [
    { id: 'all', label: 'All' },
    ...(festive ? [{ id: FESTIVE_CATEGORY.id, label: 'Christmas' }] : []),
    { id: 'electronics', label: 'Electronics' },
    { id: 'books', label: 'Books' },
    { id: 'furniture', label: 'Furniture' },
    { id: 'clothing', label: 'Clothing' },
    { id: 'sports', label: 'Sports' },
    { id: 'food', label: 'Food' },
  ];

  useEffect(() => {
    fetchProducts();

    // Auto-open product modal if productId is in URL (now navigates to feed)
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const productId = params.get('productId');
      if (productId) {
        handleProductClick({ id: productId });
        // Optionally clean up URL so it doesn't reopen on refresh
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, [user]);

  async function fetchProducts() {
    setLoading(true);
    try {
      const headers: any = { "Content-Type": "application/json" };
      if (user) {
        headers["Authorization"] = `Bearer ${user.access}`;
      }

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/`, { headers });
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
        setFilteredProducts(data);
      } else {
        console.error("Failed to fetch products");
      }
    } catch (error) {
      console.error("Error fetching products", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let result = products;

    if (currentCategory !== 'all') {
      result = result.filter((p: any) => p.category?.toLowerCase() === currentCategory.toLowerCase());
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      result = result.filter((p: any) =>
        p.product_name?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q)
      );
    }

    setFilteredProducts(result);
    setCurrentPage(1);
  }, [currentCategory, products, searchQuery]);

  // The hero's "Shop Christmas" button selects the Christmas category.
  useEffect(() => {
    const onSelect = (e: Event) => setCurrentCategory((e as CustomEvent<string>).detail);
    window.addEventListener('kauchy:select-category', onSelect);
    return () => window.removeEventListener('kauchy:select-category', onSelect);
  }, []);

  // During the festive window, the Spotlight row shows vendors' Christmas items if there are any.
  const christmasItems = festive ? products.filter((p: any) => p.category?.toLowerCase() === FESTIVE_CATEGORY.id) : [];
  const showChristmasRow = christmasItems.length > 0;
  const spotlightItems = (showChristmasRow ? christmasItems : products).slice(0, 8);

  const handleProductClick = (product: any) => {
      const productId = product._id || product.id;
      if (productId) {
          router.push(`/feed?type=product&id=${productId}`);
      }
  };


  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredProducts.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  return (
    <>
    <div className="w-full max-w-[1500px] mx-auto px-2.5 py-5 sm:px-6 sm:py-8 overflow-x-hidden">
      <HeroBanner />

      {/* Sticky search + categories */}
      <div className="sticky top-[70px] md:top-0 z-30 -mx-2.5 px-2.5 sm:-mx-6 sm:px-6 py-3 glass border-b border-black/5 dark:border-white/10 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative lg:w-[360px] shrink-0">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search the market"
              className="w-full h-11 pl-11 pr-4 rounded-full border border-black/5 dark:border-white/10 bg-white dark:bg-white/5 text-zinc-900 dark:text-white placeholder-zinc-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>
          <div className="min-w-0 flex-1">
            <CategoryNav categories={categories} currentCategory={currentCategory} onSelectCategory={setCurrentCategory} />
          </div>
        </div>
      </div>

      {/* Spotlight row */}
      {products.length > 0 && currentCategory === 'all' && !searchQuery.trim() && (
        <section className="mb-10">
          <div className="flex items-end justify-between mb-4">
            <SpotlightTitle festive={showChristmasRow} />
            <a
              href="#products"
              onClick={() => { if (showChristmasRow) setCurrentCategory(FESTIVE_CATEGORY.id); }}
              className="text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline"
            >See all</a>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-4 -mx-2.5 px-2.5 sm:-mx-6 sm:px-6 scroll-px-2.5 sm:scroll-px-6 snap-x snap-mandatory scrollbar-hide">
            {spotlightItems.map((product, i) => (
              <FadeIn key={`spot-${product.id}`} delay={i * 0.04} className="w-[200px] sm:w-[230px] flex-shrink-0 snap-start">
                <ProductCard product={product} onClick={handleProductClick} />
              </FadeIn>
            ))}
          </div>
        </section>
      )}

      <section id="products" className="mb-16 scroll-mt-40">
        <div className="flex items-end justify-between mb-4">
          <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-white">
            {searchQuery.trim()
              ? `Results for “${searchQuery.trim()}”`
              : currentCategory === 'all' ? 'Just for you' : categories.find(c => c.id === currentCategory)?.label || 'Products'}
          </h2>
          {!loading && <span className="text-sm text-zinc-500 dark:text-zinc-400">{filteredProducts.length} items</span>}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3 sm:gap-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="rounded-[1.25rem] overflow-hidden bg-white dark:bg-white/[0.04] border border-black/5 dark:border-white/10">
                <Skeleton className="aspect-[4/3.4] rounded-none" />
                <div className="p-3.5 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <EmptyState
            icon={<PackageSearch size={28} />}
            title="Nothing here yet"
            body={searchQuery.trim() ? 'Try a different search, or ask vendors for it with a request.' : 'No products in this category yet. Ask vendors for what you need.'}
            action={<Link href="/requests" className="inline-flex h-11 items-center px-5 rounded-full bg-blue-600 text-white text-sm font-bold shadow-glow">Post a request</Link>}
          />
        ) : (
          <motion.div
            key={`${currentCategory}-${currentPage}-${searchQuery}`}
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.03 } } }}
            className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3 sm:gap-5"
          >
            {currentItems.map(product => (
              <motion.div key={product.id} variants={staggerItem}>
                <ProductCard product={product} onClick={handleProductClick} />
              </motion.div>
            ))}
          </motion.div>
        )}

        {filteredProducts.length > itemsPerPage && (
          <nav className="flex items-center justify-center gap-2 mt-10" aria-label="Pages">
            <button
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white dark:bg-white/5 border border-black/5 dark:border-white/10 disabled:opacity-40"
              disabled={currentPage === 1}
              onClick={() => { paginate(currentPage - 1); document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }); }}
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(number => (
              <button
                key={number}
                className={`relative min-w-10 h-10 px-3 rounded-full text-sm font-semibold ${currentPage === number ? 'text-white' : 'text-zinc-700 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/5'}`}
                onClick={() => { paginate(number); document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }); }}
              >
                {currentPage === number && <motion.span layoutId="page-pill" className="absolute inset-0 rounded-full bg-blue-600" />}
                <span className="relative">{number}</span>
              </button>
            ))}
            <button
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white dark:bg-white/5 border border-black/5 dark:border-white/10 disabled:opacity-40"
              disabled={currentPage === totalPages}
              onClick={() => { paginate(currentPage + 1); document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }); }}
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </nav>
        )}
      </section>
    </div>
    <Footer />
    </>
  );
}
