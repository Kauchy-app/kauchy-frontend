"use client";
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { AuthWall } from '@/context/AuthGateContext';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Image as ImageIcon, X, Reply, Check, CheckCheck, ArrowLeft } from 'lucide-react';
import { getWsBase } from '@/lib/ws';
import { Skeleton } from '@/components/ui/motion';
import { RefreshCw, WifiOff } from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { formatNaira } from '@/utils/formatCurrency';
import PriceTag from '@/components/PriceTag';

const VoiceRecorder = dynamic(() => import('@/components/VoiceRecorder'), { ssr: false });

interface ReplyDetails {
    id: number;
    text: string | null;
    file: string | null;
    sender_name: string;
    sender_id: number;
}

interface Message {
    id?: number;
    text: string;
    timestamp: string;
    sender: number;
    conversation_id: number;
    is_read?: boolean;
    file?: string | null;
    reply_to_details?: ReplyDetails | null;
}

interface Conversation {
    id: number;
    unread_count?: number;
    last_message?: {
        text: string;
        timestamp: string;
        sender: number;
        is_read: boolean;
        file?: string | null;
    };
    other_user: {
        id: number;
        username: string;
        profile_picture: string;
        status: boolean; // Online status
        last_seen: string;
    };
    [key: string]: any;
}

const productCache: Record<string, any> = {};

const ProductLinkPreview = ({ url }: { url: string }) => {
    const [product, setProduct] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    let productId: string | null = null;
    try {
        const parsedUrl = new URL(url);
        // Support old format: ?productId=X
        productId = parsedUrl.searchParams.get("productId");
        // Support new feed format: /feed?type=product&id=X
        if (!productId && parsedUrl.pathname.includes('/feed') && parsedUrl.searchParams.get("type") === 'product') {
            productId = parsedUrl.searchParams.get("id");
        }
    } catch {
        // Malformed URL
    }

    useEffect(() => {
        if (!productId) {
            setLoading(false);
            setError(true);
            return;
        }

        if (productCache[productId]) {
            setProduct(productCache[productId]);
            setLoading(false);
            return;
        }

        let cancelled = false;
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/${productId}`)
            .then(res => {
                if (!res.ok) throw new Error('Not found');
                return res.json();
            })
            .then(data => {
                if (!cancelled) {
                    productCache[productId!] = data;
                    setProduct(data);
                    setLoading(false);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setError(true);
                    setLoading(false);
                }
            });

        return () => { cancelled = true; };
    }, [productId]);

    if (loading) {
        return (
            <div className="mt-2 bg-white/80 dark:bg-white/[0.06] backdrop-blur-sm rounded-xl border border-black/5 dark:border-white/[0.08] max-w-[260px] overflow-hidden animate-pulse">
                <div className="h-[100px] bg-black/[0.04] dark:bg-white/[0.04]" />
                <div className="p-2.5 space-y-2">
                    <div className="h-3 bg-black/[0.06] dark:bg-white/[0.06] rounded w-3/4" />
                    <div className="h-2.5 bg-black/[0.04] dark:bg-white/[0.04] rounded w-1/2" />
                </div>
            </div>
        );
    }

    if (error || !product || !product.product_name) {
        return <a href={url} target="_blank" rel="noopener noreferrer" className="underline opacity-90 hover:opacity-100 break-all">{url}</a>;
    }

    return (
        <div className="mt-2 text-zinc-900 dark:text-zinc-100 bg-white/80 dark:bg-white/[0.06] backdrop-blur-sm rounded-xl border border-black/[0.04] dark:border-white/[0.04] cursor-pointer max-w-[260px] overflow-hidden transition-all hover:shadow-md" onClick={() => window.open(url, '_blank')}>
            <div className="h-[120px] bg-black/[0.02] dark:bg-white/[0.03] overflow-hidden relative">
               <Image src={(product.image_url && product.image_url[0]) || '/placeholder.svg'} fill sizes="260px" className="object-cover" alt="Product" />
               <div className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] font-bold px-2 py-1 rounded backdrop-blur-sm">
                   <PriceTag item={product} />
               </div>
            </div>
            <div className="p-2.5 flex flex-col">
               <span className="font-semibold text-sm truncate leading-tight text-zinc-900 dark:text-zinc-100">{product.product_name}</span>
               <span className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2 mt-1 leading-snug">{product.description || 'No description available'}</span>
            </div>
        </div>
    );
};

const MessageContent = ({ text, file, onImageClick }: { text?: string | null; file?: string | null; onImageClick?: (url: string) => void }) => {
    const urlSplitRegex = /(https?:\/\/[^\s]+)/g;
    const urlTestRegex = /^https?:\/\/[^\s]+$/;
    
    const isAudio = file && (/\.(mp3|m4a|aac|wav|oga|opus)(\?.*)?$/i.test(file) || /voice-\d+\.(webm|ogg|m4a)/i.test(file));
    const isVideo = !isAudio && file && (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(file) || file.includes('/video/upload/'));
    const isImage = file && (/\.(jpg|jpeg|png|gif|webp|svg|avif|heic)(\?.*)?$/i.test(file) || file.includes('/image/upload/'));

    return (
        <div style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }} className="flex flex-col gap-2 relative z-10">
            {file && (
                isAudio ? (
                    <div className="min-w-[200px] sm:min-w-[180px] mt-1">
                        <audio src={file} controls className="w-full h-10" />
                    </div>
                ) : (
                <div className="w-full max-w-[240px] sm:max-w-[200px] overflow-hidden rounded-lg mt-1">
                    {isVideo ? (
                        <video src={file} controls className="w-full h-auto rounded-lg" />
                    ) : isImage ? (
                        <div
                            onClick={() => onImageClick && onImageClick(file)}
                            className="block cursor-pointer hover:opacity-90 transition-opacity"
                            title="Click to view full image"
                        >
                            <img src={file} alt="attachment" className="w-full h-auto object-cover rounded-lg" />
                        </div>
                    ) : (
                        <a href={file} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 underline break-all bg-black/10 p-3 rounded block text-center text-sm font-medium">
                            View File
                        </a>
                    )}
                </div>
                )
            )}
            {text && (
                <div className="text-[15px] sm:text-[14px]">
                    {text.split(urlSplitRegex).map((part, i) => {
                        if (urlTestRegex.test(part)) {
                            const isProductLink = part.includes("productId=") || 
                                (part.includes("/feed") && part.includes("type=product") && part.includes("id="));
                            if (isProductLink) {
                                return <ProductLinkPreview key={i} url={part} />;
                            } else {
                                return <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="underline font-medium hover:opacity-80 break-all transition-opacity">{part}</a>;
                            }
                        }
                        if (!part) return null;
                        return <span key={i}>{part}</span>;
                    })}
                </div>
            )}
        </div>
    );
};

export default function ChatPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [messageText, setMessageText] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [socket, setSocket] = useState<WebSocket | null>(null);
    const [loading, setLoading] = useState(true); // true until the conversation list arrives
    const [connState, setConnState] = useState<'connecting' | 'open' | 'reconnecting' | 'failed'>('connecting');
    const [retryKey, setRetryKey] = useState(0);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [viewingImage, setViewingImage] = useState<string | null>(null);
    
    // Reply State
    const [replyingTo, setReplyingTo] = useState<Message | null>(null);

    // UI Refs
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const sidebarRef = useRef<HTMLDivElement>(null);
    const chatContainerRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const activeConversationIdRef = useRef<number | null>(null);
    const statusTransitionTimerRef = useRef<NodeJS.Timeout | null>(null);

    const vendorIdParamRef = useRef<string | null>(null);
    const textParamRef = useRef<string | null>(null);

    const [headerStatus, setHeaderStatus] = useState<string>("Online");

    // Connect to WebSocket (with a connect timeout and automatic reconnects)
    useEffect(() => {
        if (!user?.access) return;

        let ws: WebSocket | null = null;
        let cancelled = false;
        let attempts = 0;
        let everOpened = false;
        let connectTimer: ReturnType<typeof setTimeout> | null = null;
        let retryTimer: ReturnType<typeof setTimeout> | null = null;
        const MAX_ATTEMPTS = 5;

        const scheduleRetry = () => {
            if (cancelled) return;
            attempts += 1;
            if (attempts >= MAX_ATTEMPTS) {
                setConnState('failed');
                setLoading(false);
                return;
            }
            setConnState(everOpened ? 'reconnecting' : 'connecting');
            const delay = Math.min(1000 * 2 ** (attempts - 1), 8000);
            retryTimer = setTimeout(connect, delay);
        };

        const connect = () => {
            if (cancelled) return;
            try {
                ws = new WebSocket(`${getWsBase()}/ws/chat/?token=${user.access}`);
            } catch (e) {
                console.error('WS init failed', e);
                scheduleRetry();
                return;
            }
            const socketRef = ws;

            // If the handshake hangs, give up on this attempt after 10s.
            connectTimer = setTimeout(() => {
                if (socketRef.readyState !== WebSocket.OPEN) socketRef.close();
            }, 10000);

            socketRef.onopen = () => {
                if (connectTimer) clearTimeout(connectTimer);
                if (cancelled) return;
                attempts = 0;
                everOpened = true;
                setConnState('open');
                setSocket(socketRef);
                // Re-open the active conversation after a reconnect.
                const activeId = activeConversationIdRef.current;
                if (activeId) socketRef.send(JSON.stringify({ action: 'get_message', conversation_id: activeId }));
            };

            socketRef.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (!cancelled) handleWebSocketMessage(data, socketRef);
                } catch (e) {
                    console.error("WS Message Error", e);
                }
            };

            socketRef.onclose = () => {
                if (connectTimer) clearTimeout(connectTimer);
                if (cancelled) return;
                setSocket(null);
                scheduleRetry();
            };
        };

        const initializeChat = async () => {
            if (typeof window !== 'undefined') {
                const params = new URLSearchParams(window.location.search);
                vendorIdParamRef.current = vendorIdParamRef.current || params.get('vendorId');
                textParamRef.current = textParamRef.current || params.get('text');
                
                if (params.get('vendorId') || params.get('text')) {
                    window.history.replaceState({}, document.title, window.location.pathname);
                }
            }

            if (vendorIdParamRef.current) {
                try {
                    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/chat/create/${vendorIdParamRef.current}`, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${user.access}`,
                            'Content-Type': 'application/json'
                        }
                    });
                } catch (error) {
                    console.error("Error creating chat:", error);
                }
            }

            setConnState('connecting');
            setLoading(true);
            connect();
        };

        initializeChat();

        return () => {
            cancelled = true;
            if (connectTimer) clearTimeout(connectTimer);
            if (retryTimer) clearTimeout(retryTimer);
            if (ws) ws.close();
        };
    }, [user?.access, retryKey]);

    const handleWebSocketMessage = (data: any, ws: WebSocket) => {
        const currentActiveConvId = activeConversationIdRef.current;
        switch (data.type) {
            case 'conversation_list':
                setConversations(data.conversations || []);
                setLoading(false);
                
                if (vendorIdParamRef.current) {
                    const conv = data.conversations?.find((c: any) => c.other_user.id.toString() === vendorIdParamRef.current);
                    if (conv && !activeConversationIdRef.current) {
                        selectConversation(conv, ws);
                        if (textParamRef.current) {
                            setMessageText(textParamRef.current);
                        }
                        vendorIdParamRef.current = null;
                        textParamRef.current = null;
                    }
                }
                break;
            case 'my_messages':
                setMessages(data.messages || []);
                scrollToBottom(false);
                break;
            case 'new_message':
                const newMsg: Message = {
                    id: data.id,
                    text: data.message || "",
                    file: data.file,
                    timestamp: data.timestamp,
                    sender: data.sender,
                    conversation_id: data.conversation_id,
                    is_read: false,
                    reply_to_details: data.reply_to_details
                };

                if (currentActiveConvId === data.conversation_id) {
                    setMessages(prev => [...prev, newMsg]);
                    scrollToBottom(true);
                    if (data.sender !== user.user.id && ws.readyState === WebSocket.OPEN) {
                        ws.send(JSON.stringify({ action: "mark_as_read", conversation_id: data.conversation_id }));
                    }
                }

                setConversations(prev => {
                    const updatedConvs = prev.map(c => {
                        if (c.id === data.conversation_id) {
                            return {
                                ...c,
                                last_message: {
                                    text: data.message || "",
                                    file: data.file,
                                    timestamp: data.timestamp,
                                    sender: data.sender,
                                    is_read: false
                                },
                                unread_count: (data.sender !== user.user.id && currentActiveConvId !== data.conversation_id)
                                    ? (c.unread_count || 0) + 1 : 0
                            };
                        }
                        return c;
                    });
                    
                    return updatedConvs.sort((a, b) => {
                        const timeA = a.last_message?.timestamp ? new Date(a.last_message.timestamp).getTime() : 0;
                        const timeB = b.last_message?.timestamp ? new Date(b.last_message.timestamp).getTime() : 0;
                        return timeB - timeA;
                    });
                });
                break;
            case 'mark_chat':
                if (data.conversation_id === currentActiveConvId) {
                    if (data.sender !== user.user.id) {
                        setMessages(prev => prev.map(m => m.sender === user.user.id ? { ...m, is_read: true } : m));
                    }
                }
                if (data.sender !== user.user.id) {
                    setConversations(prev => prev.map(c => {
                        if (c.id === data.conversation_id && c.last_message && c.last_message.sender === user.user.id) {
                            return { ...c, last_message: { ...c.last_message, is_read: true } };
                        }
                        return c;
                    }));
                }
                break;
        }
    };

    const selectConversation = (conv: Conversation, activeWs: WebSocket | null = socket) => {
        setActiveConversationId(conv.id);
        activeConversationIdRef.current = conv.id;
        setReplyingTo(null);

        if (window.innerWidth <= 768) setIsSidebarOpen(false);

        if (activeWs && activeWs.readyState === WebSocket.OPEN) {
            activeWs.send(JSON.stringify({ action: "get_message", conversation_id: conv.id }));
            activeWs.send(JSON.stringify({ action: "mark_as_read", conversation_id: conv.id }));
        }

        setConversations(prev => prev.map(c => c.id === conv.id ? { ...c, unread_count: 0 } : c));

        if (statusTransitionTimerRef.current) {
            clearTimeout(statusTransitionTimerRef.current);
            statusTransitionTimerRef.current = null;
        }

        if (conv.other_user.status) {
            setHeaderStatus("Online");
        } else {
            const lastSeenDate = new Date(conv.other_user.last_seen);
            setHeaderStatus(lastSeenDate.toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }));

            statusTransitionTimerRef.current = setTimeout(() => {
                setHeaderStatus(lastSeenDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
            }, 3000);
        }
    };

    const resetTextareaHeight = () => {
        if (textareaRef.current) textareaRef.current.style.height = 'auto';
    };

    const uploadFile = async (file: File) => {
        if (!file || !activeConversationId || !user) return;

        setIsUploading(true);
        const formData = new FormData();
        formData.append("conversation_id", activeConversationId.toString());
        formData.append("file", file);

        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/chat/upload/`, {
                method: "POST",
                headers: { 'Authorization': `Bearer ${user.access}` },
                body: formData
            });
            if (!res.ok) console.error("Upload failed");
        } catch (err) {
            console.error("Upload error", err);
        } finally {
            setIsUploading(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) await uploadFile(file);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const sendMessage = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        
        const text = messageText.trim();
        if (!text && !replyingTo) {
            setMessageText("");
            resetTextareaHeight();
            return;
        }
        
        if (!activeConversationId || !socket) return;

        socket.send(JSON.stringify({
            action: "send_message",
            conversation_id: activeConversationId,
            message: text,
            reply_to_id: replyingTo?.id || null
        }));

        setMessageText("");
        setReplyingTo(null);
        resetTextareaHeight();
    };

    const scrollToBottom = (smooth = false) => {
        setTimeout(() => {
            const list = document.getElementById("messagesList");
            if (list) {
                list.scrollTo({
                    top: list.scrollHeight,
                    behavior: smooth ? 'smooth' : 'auto'
                });
            }
        }, 100);
    };

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (isSidebarOpen && sidebarRef.current && !sidebarRef.current.contains(e.target as Node) && !(e.target as Element).closest('#sidebarToggleBtn') && !(e.target as Element).closest('#sidebarToggleBtnDetail')) {
                setIsSidebarOpen(false);
            }
        };
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [isSidebarOpen]);

    if (!user) return <AuthWall reason="open your messages" loading={authLoading} />;

    const activeConv = conversations.find(c => c.id === activeConversationId);

    return (
        <div className="flex h-full overflow-hidden relative md:grid md:grid-cols-[300px_1fr] chat-bg" ref={chatContainerRef}>
            


            {/* Sidebar */}
            <div 
                className={`${activeConversationId ? 'hidden md:flex' : 'flex'} flex-col w-full h-full bg-white/70 dark:bg-white/[0.03] backdrop-blur-xl border-r border-black/5 dark:border-white/10 z-10 md:relative md:w-full md:z-0`}
                ref={sidebarRef}
            >
                <div className="p-4 border-b border-black/5 dark:border-white/10 bg-white/40 dark:bg-white/[0.02] backdrop-blur-xl shrink-0 sticky top-0 z-50 md:static">
                    <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Messages</h2>
                </div>
                <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar" id="conversationsList">
                    {connState === 'reconnecting' && (
                        <div className="mx-3 mt-3 flex items-center gap-2 rounded-xl bg-amber-100 dark:bg-amber-300/10 text-amber-900 dark:text-amber-200 px-3 py-2 text-xs font-medium">
                            <RefreshCw size={14} className="animate-spin" /> Reconnecting…
                        </div>
                    )}

                    {connState === 'failed' && conversations.length === 0 && (
                        <div className="m-4 flex flex-col items-center text-center gap-3 rounded-2xl border border-black/5 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] p-6">
                            <span className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-500/10 text-red-500 flex items-center justify-center"><WifiOff size={22} /></span>
                            <div>
                                <p className="font-semibold text-zinc-900 dark:text-white">Couldn’t connect to messages</p>
                                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Check your internet connection and try again.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setRetryKey(k => k + 1)}
                                className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
                            >
                                <RefreshCw size={16} /> Try again
                            </button>
                        </div>
                    )}

                    {loading && connState !== 'failed' && (
                        <div aria-busy="true" aria-label="Loading conversations">
                            {Array.from({ length: 7 }).map((_, i) => (
                                <div key={i} className="flex items-center gap-3 p-3 border-b border-black/5 dark:border-white/[0.06]">
                                    <Skeleton className="w-12 h-12 shrink-0" style={{ borderRadius: 9999 }} />
                                    <div className="flex-1 min-w-0 space-y-2">
                                        <Skeleton className="h-3.5 rounded-full" style={{ width: `${45 + ((i * 17) % 35)}%` }} />
                                        <Skeleton className="h-3 rounded-full" style={{ width: `${60 + ((i * 23) % 30)}%` }} />
                                    </div>
                                    <Skeleton className="h-3 w-8 rounded-full" />
                                </div>
                            ))}
                        </div>
                    )}

                    {conversations.length === 0 && !loading && connState !== 'failed' && (
                        <div className="p-5 text-center text-zinc-500 dark:text-zinc-400/80 text-sm">
                            No conversations yet. Discover products to start chatting!
                        </div>
                    )}

                    {conversations.map(conv => {
                        const isSent = conv.last_message?.sender === user.user.id;
                        let readStatus = '';
                        if (isSent && conv.last_message) {
                            readStatus = conv.last_message.is_read ? "Seen" : "Delivered";
                        }

                        return (
                            <div
                                key={conv.id}
                                className={`relative flex items-center gap-3 p-3 cursor-pointer border-b border-black/5 dark:border-white/[0.06] transition-colors duration-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] ${activeConversationId === conv.id ? 'bg-blue-500/10 dark:bg-blue-400/10 border-l-[3px] border-l-blue-500 dark:border-l-blue-400' : ''}`}
                                onClick={() => selectConversation(conv)}
                            >
                                <div className="relative">
                                    <Image src={conv.other_user.profile_picture || '/placeholder.svg'} alt={conv.other_user.username} width={48} height={48} className="w-12 h-12 rounded-full object-cover shrink-0" />
                                    {conv.other_user.status && (
                                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border border-white rounded-full shadow-sm" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                        <div className="text-sm font-semibold text-zinc-900 dark:text-white truncate">{conv.other_user.username}</div>
                                        {(conv.unread_count || 0) > 0 && <span className="bg-amber-300 text-[#14112b] rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider ml-2 inline-block">{conv.unread_count}</span>}
                                    </div>
                                    <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                                        <span className="flex-1 min-w-0 truncate">
                                            {!conv.last_message ? "No messages yet" : (
                                                <>
                                                    {isSent && <span className="mr-1">You:</span>}
                                                    {conv.last_message.text ? conv.last_message.text : (conv.last_message.file ? "📷 Media" : "")}
                                                </>
                                            )}
                                        </span>
                                        <span className={`shrink-0 whitespace-nowrap opacity-95 ${conv.last_message?.is_read ? 'text-blue-600 dark:text-blue-400 font-semibold' : ''}`}>{readStatus}</span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Main Chat */}
            <div className={`${activeConversationId ? 'flex' : 'hidden md:flex'} flex-col bg-white/40 dark:bg-white/[0.02] backdrop-blur-xl h-full overflow-hidden relative w-full`}>
                {!activeConversationId ? (
                    <div className="flex flex-col items-center justify-center h-full text-zinc-500 dark:text-zinc-400/80" id="chatEmpty">
                        <div className="flex items-center p-3 bg-white/30 dark:bg-white/[0.03] backdrop-blur-xl border-b border-black/5 dark:border-white/10 min-h-[56px] absolute top-0 left-0 w-full z-10 md:hidden">
                            {/* Removed sidebar toggle button */}
                        </div>
                        <div className="text-6xl mb-4">💬</div>
                        <p className="text-lg font-medium">Select a conversation to start chatting</p>
                    </div>
                ) : (
                    <div className="flex flex-col h-full overflow-hidden" id="chatView">
                        {/* Header */}
                        <div className="flex items-center justify-between p-4 border-b border-black/5 dark:border-white/10 bg-white/40 dark:bg-white/[0.04] backdrop-blur-xl shrink-0 min-h-[56px] md:justify-between sm:p-3">
                            <div className="flex items-center flex-1 min-w-0">
                                <button className="flex md:hidden items-center justify-center p-2 mr-2 cursor-pointer text-zinc-900 dark:text-white hover:text-blue-500 dark:hover:text-blue-400 transition-colors shrink-0" onClick={() => setActiveConversationId(null)}>
                                    <ArrowLeft size={20} />
                                </button>
                                <div className="flex items-center gap-3 cursor-pointer flex-1 min-w-0 hover:opacity-90 transition-opacity" onClick={() => router.push(`/vendor-profile?vendorId=${activeConv?.other_user.id}`)}>
                                    <div className="relative">
                                        <Image src={activeConv?.other_user.profile_picture || '/placeholder.svg'} alt="User" width={40} height={40} className="w-10 h-10 rounded-full object-cover shrink-0 sm:w-9 sm:h-9" />
                                        {activeConv?.other_user.status && (
                                            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border border-white dark:border-zinc-900 rounded-full" />
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm font-bold text-blue-600 dark:text-blue-400 truncate">{activeConv?.other_user.username}</div>
                                        <div className={`text-xs truncate ${headerStatus === 'Online' ? 'text-emerald-500 font-semibold' : 'text-zinc-500 dark:text-zinc-400'}`}>{headerStatus}</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Messages List */}
                        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 flex flex-col gap-3 pb-4 sm:p-3 sm:gap-2 custom-scrollbar scroll-smooth relative" id="messagesList">
                            {messages.map((msg, idx) => {
                                const isSent = msg.sender === user.user.id;
                                const lastSentIdx = messages.map(m => m.sender).lastIndexOf(user.user.id);
                                const isLastSentMessage = isSent && idx === lastSentIdx;
                                
                                let statusText = "";
                                if (isLastSentMessage) {
                                    statusText = msg.is_read ? " • Seen" : " • Delivered";
                                }
                                
                                const nextMsg = messages[idx + 1];
                                let showTimestamp = true;
                                if (nextMsg && nextMsg.sender === msg.sender) {
                                    const currDate = new Date(msg.timestamp);
                                    const nextDate = new Date(nextMsg.timestamp);
                                    if (currDate.getHours() === nextDate.getHours() && currDate.getMinutes() === nextDate.getMinutes()) {
                                        showTimestamp = false;
                                    }
                                }
                                if (statusText) showTimestamp = true;

                                return (
                                    <motion.div 
                                        key={msg.id || idx} 
                                        initial={{ opacity: 0, y: 10, scale: 0.98 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        transition={{ type: "spring", stiffness: 400, damping: 25 }}
                                        className={`flex flex-col max-w-full relative group ${isSent ? "items-end" : "items-start"} ${!showTimestamp ? '-mb-1.5 sm:-mb-1' : ''}`}
                                    >
                                        <div className={`flex items-center gap-2 max-w-[85%] sm:max-w-[85%]`}>
                                            
                                            {/* Reply Button (Left Side for Sent) */}
                                            {isSent && (
                                                <button 
                                                    onClick={() => setReplyingTo(msg)}
                                                    className="opacity-0 group-hover:opacity-100 p-2 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/[0.08] text-zinc-500 dark:text-zinc-400 transition-all focus:opacity-100 outline-none"
                                                    title="Reply"
                                                >
                                                    <Reply size={16} />
                                                </button>
                                            )}

                                            {/* Swipeable Message Bubble */}
                                            <motion.div 
                                                drag="x"
                                                dragConstraints={{ left: 0, right: 0 }}
                                                dragElastic={0.1}
                                                onDragEnd={(e, info) => {
                                                    if ((isSent && info.offset.x < -40) || (!isSent && info.offset.x > 40)) {
                                                        setReplyingTo(msg);
                                                    }
                                                }}
                                                className={`py-2.5 px-3.5 text-[15px] sm:text-sm leading-relaxed relative overflow-hidden cursor-grab active:cursor-grabbing ${
                                                    isSent
                                                        ? `bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-[0_4px_14px_rgba(52,18,217,0.25)] rounded-[1.25rem] ${showTimestamp ? 'rounded-br-md' : ''}`
                                                        : `bg-white dark:bg-white/[0.08] text-zinc-900 dark:text-zinc-100 shadow-legacy-card rounded-[1.25rem] ${showTimestamp ? 'rounded-bl-md' : ''}`
                                                }`}
                                            >
                                                {msg.reply_to_details && (
                                                    <div 
                                                        className={`mb-2 p-2 rounded-lg text-xs border-l-4 cursor-pointer hover:brightness-95 transition-all ${
                                                            isSent ? "bg-black/10 border-white/50 text-white" : "bg-black/[0.03] dark:bg-white/[0.06] border-black/10 dark:border-white/20 text-zinc-900 dark:text-zinc-100"
                                                        }`}
                                                    >
                                                        <div className="font-bold mb-0.5 text-[10px] uppercase tracking-wider text-inherit opacity-80">
                                                            {msg.reply_to_details.sender_id === user.user.id ? 'You' : msg.reply_to_details.sender_name}
                                                        </div>
                                                        <div className="line-clamp-2 opacity-90 leading-snug">
                                                            {msg.reply_to_details.file ? "📷 Attachment" : msg.reply_to_details.text}
                                                        </div>
                                                    </div>
                                                )}

                                                <MessageContent text={msg.text} file={msg.file} onImageClick={setViewingImage} />
                                            </motion.div>

                                            {/* Reply Button (Right Side for Received) */}
                                            {!isSent && (
                                                <button 
                                                    onClick={() => setReplyingTo(msg)}
                                                    className="opacity-0 group-hover:opacity-100 p-2 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/[0.08] text-zinc-500 dark:text-zinc-400 transition-all focus:opacity-100 outline-none"
                                                    title="Reply"
                                                >
                                                    <Reply size={16} className="-scale-x-100" />
                                                </button>
                                            )}

                                        </div>

                                        {showTimestamp && (
                                            <div className="flex items-center gap-1 text-[11px] text-zinc-400 dark:text-zinc-500 mt-1 px-1 sm:text-[10px]">
                                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                                {statusText}
                                            </div>
                                        )}
                                    </motion.div>
                                );
                            })}
                            <div ref={messagesEndRef} className="h-2" />
                        </div>

                        {/* Input Area */}
                        <div className="flex flex-col bg-white/60 dark:bg-white/[0.03] backdrop-blur-xl border-t border-black/5 dark:border-white/10 relative z-20">

                            {/* Replying To Indicator */}
                            <AnimatePresence>
                                {replyingTo && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        className="bg-black/[0.02] dark:bg-white/[0.04] backdrop-blur-xl border-b border-black/5 dark:border-white/10 px-4 py-2 flex items-start justify-between"
                                    >
                                        <div className="flex-1 min-w-0 pr-4">
                                            <div className="text-xs font-bold text-blue-600 dark:text-blue-400 mb-0.5 flex items-center gap-1.5">
                                                <Reply size={12} className="-scale-x-100" />
                                                Replying to {replyingTo.sender === user.user.id ? 'yourself' : (activeConv?.other_user.username || 'User')}
                                            </div>
                                            <div className="text-[13px] text-zinc-500 dark:text-zinc-400 line-clamp-1 italic">
                                                {replyingTo.file ? "📷 Attachment" : replyingTo.text}
                                            </div>
                                        </div>
                                        <button 
                                            onClick={() => setReplyingTo(null)}
                                            className="p-1 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 transition-colors"
                                        >
                                            <X size={16} />
                                        </button>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <div className="flex gap-2 p-4 sm:p-2.5 sm:gap-1.5 items-end">
                                <input type="file" ref={fileInputRef} hidden onChange={handleFileUpload} accept="video/*,image/*" />
                                <button
                                    className={`bg-black/[0.03] dark:bg-white/[0.06] text-zinc-500 dark:text-zinc-400 w-[44px] h-[44px] rounded-full flex items-center justify-center text-xl transition-colors duration-200 border-none sm:w-10 sm:h-10 shrink-0 ${isUploading ? 'opacity-50 cursor-not-allowed animate-pulse' : 'hover:bg-black/[0.06] dark:hover:bg-white/[0.10] cursor-pointer'}`}
                                    onClick={() => !isUploading && fileInputRef.current?.click()}
                                    title="Send Attachment"
                                    disabled={isUploading}
                                >
                                    {isUploading ? '...' : <ImageIcon size={20} />}
                                </button>
                                <VoiceRecorder
                                    onRecorded={uploadFile}
                                    disabled={isUploading}
                                    className="bg-black/[0.03] dark:bg-white/[0.06] text-zinc-500 dark:text-zinc-400 w-[44px] h-[44px] sm:w-10 sm:h-10 shrink-0 hover:bg-black/[0.06] dark:hover:bg-white/[0.10]"
                                />
                                <textarea
                                    ref={textareaRef}
                                    value={messageText}
                                    onChange={(e) => {
                                        setMessageText(e.target.value);
                                        e.target.style.height = 'auto';
                                        e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            sendMessage();
                                        }
                                    }}
                                    rows={1}
                                    placeholder="Type a message..."
                                    className="flex-1 bg-white dark:bg-white/[0.05] border border-black/10 dark:border-white/[0.08] rounded-[1.4rem] py-[10px] px-4 text-sm text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-blue-500/60 dark:focus:border-blue-400/60 focus:ring-1 focus:ring-blue-500/20 dark:focus:ring-blue-400/20 sm:text-[13px] sm:py-2 resize-none overflow-y-auto max-h-[120px] transition-all custom-scrollbar"
                                    style={{ minHeight: '44px' }}
                                />
                                <button
                                    className={`w-[44px] h-[44px] rounded-full flex items-center justify-center text-lg transition-all duration-300 border-none sm:w-10 sm:h-10 sm:text-base shrink-0 shadow-sm ${
                                        messageText.trim() || replyingTo
                                            ? 'brand-gradient text-white hover:scale-105 active:scale-90 cursor-pointer shadow-glow'
                                            : 'bg-white/60 dark:bg-white/[0.06] backdrop-blur-sm text-zinc-400 dark:text-zinc-500 cursor-not-allowed border border-black/10 dark:border-white/[0.08]'
                                    }`} 
                                    onClick={() => sendMessage()}
                                    disabled={!messageText.trim() && replyingTo === null}
                                >
                                    <Send size={16} className={`${messageText.trim() || replyingTo ? 'ml-0.5' : ''}`} />
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* View Image Modal */}
            <AnimatePresence>
                {viewingImage && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[1000] bg-black/90 flex items-center justify-center p-4" 
                        onClick={() => setViewingImage(null)}
                    >
                        <button 
                            className="absolute top-4 right-4 md:top-6 md:right-6 text-white w-10 h-10 flex items-center justify-center bg-black/50 rounded-full hover:bg-black/70 transition-all z-50 hover:scale-105"
                            onClick={(e) => { e.stopPropagation(); setViewingImage(null); }}
                        >
                            <X size={24} />
                        </button>
                        <motion.img 
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                            src={viewingImage} 
                            alt="Attachment" 
                            className="w-auto h-auto max-w-full max-h-full object-contain select-none shadow-xl rounded-lg"
                        />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
