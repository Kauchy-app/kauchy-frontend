"use client";
import { EmptyState, Skeleton, Stagger, StaggerItem } from '@/components/ui/motion';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Bookmark, Play, ArrowLeft } from 'lucide-react';
import Image from 'next/image';

interface BookmarkedPost {
    id: number;
    description: string;
    media_type: string;
    media_url: string | null;
    media_urls: string[];
    kauch: { id: number; name: string; avatar_url: string | null };
    likes_count: number;
    comments_count: number;
    bookmarks_count: number;
    is_bookmarked_by_user: boolean;
    created_at: string;
}

export default function BookmarksPage() {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const [posts, setPosts] = useState<BookmarkedPost[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (authLoading) return;
        if (!user) { router.push('/signup'); return; }
        fetchBookmarks();
    }, [user, authLoading]);

    const fetchBookmarks = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/kauch/bookmarks/`, {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${(user as any)?.access}`,
                },
            });
            if (res.ok) {
                const data = await res.json();
                setPosts(Array.isArray(data) ? data : []);
            }
        } catch (e) {
            console.error('Error fetching bookmarks', e);
        } finally {
            setLoading(false);
        }
    };

    const getThumbnail = (post: BookmarkedPost): string => {
        if (post.media_urls?.length > 0) return post.media_urls[0];
        if (post.media_url) return post.media_url;
        return '';
    };

    if (authLoading || loading) {
        return (
            <div className="max-w-3xl w-full mx-auto px-4 py-6">
                <Skeleton className="h-8 w-48 mb-8" />
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[3/4] rounded-2xl" />)}
                </div>
            </div>
        );
    }

    return (
        <div className="w-full">
            <div className="max-w-3xl mx-auto px-4 py-6">
                {/* Header */}
                <div className="flex items-center gap-3 mb-8">
                    <button
                        onClick={() => router.back()}
                        className="hidden md:flex p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 transition-colors"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h1 className="text-3xl font-extrabold text-zinc-900 dark:text-white flex items-center gap-2">
                            <Bookmark size={24} className="text-amber-400" fill="currentColor" />
                            Saved
                        </h1>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">{posts.length} bookmarked post{posts.length !== 1 ? 's' : ''}</p>
                    </div>
                </div>

                {posts.length === 0 ? (
                    <EmptyState
                        icon={<Bookmark size={28} />}
                        title="Nothing saved yet"
                        body="Tap the bookmark on a Kauch, or long-press it, to save it here."
                        action={<button onClick={() => router.push('/')} className="h-11 px-5 rounded-full bg-blue-600 text-white text-sm font-bold shadow-glow">Open the feed</button>}
                    />
                ) : (
                    <Stagger className="grid grid-cols-2 sm:grid-cols-3 gap-3" gap={0.04}>
                        {posts.map(post => {
                            const thumb = getThumbnail(post);
                            return (
                                <StaggerItem key={post.id}>
                                <div
                                    onClick={() => router.push(`/kauch/post/${post.id}`)}
                                    className="relative bg-zinc-100 dark:bg-zinc-900 rounded-2xl overflow-hidden cursor-pointer group transition-all duration-300 hover:-translate-y-1 hover:shadow-legacy-hover aspect-[3/4]"
                                >
                                    {thumb ? (
                                        <Image src={thumb} alt="" fill sizes="(max-width: 768px) 50vw, 240px" className="object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-zinc-200 dark:bg-zinc-800 text-zinc-400">
                                            <Bookmark size={32} />
                                        </div>
                                    )}
                                    {post.media_type === 'video' && (
                                        <div className="absolute top-3 right-3 bg-black/60 rounded-full p-1.5">
                                            <Play size={14} className="text-white" fill="white" />
                                        </div>
                                    )}
                                    {/* Overlay on hover */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-3 pb-8">
                                        <div className="text-white text-xs font-bold truncate w-full">
                                            {post.kauch?.name || 'Kauch'}
                                        </div>
                                    </div>
                                    {/* Stats */}
                                    <div className="absolute bottom-2 left-2 flex items-center gap-3 text-white text-xs drop-shadow">
                                        <span>♥ {post.likes_count}</span>
                                        <span className="text-amber-300">🔖 {post.bookmarks_count}</span>
                                    </div>
                                </div>
                                </StaggerItem>
                            );
                        })}
                    </Stagger>
                )}
            </div>
        </div>
    );
}
