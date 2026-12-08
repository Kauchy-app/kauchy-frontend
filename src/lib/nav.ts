import { Home, Store, Search, ListTodo, MessageSquare, PlusSquare, ShoppingCart, Package, Wallet, Bookmark, Bell, Boxes, User } from 'lucide-react';

export type NavItem = {
    href: string;
    label: string;
    icon: typeof Home;
    vendorOnly?: boolean;
    authOnly?: boolean;
};

/** Primary destinations. Same list drives the desktop rail and mobile bars. */
export const PRIMARY_NAV: NavItem[] = [
    { href: '/', label: 'Feed', icon: Home },
    { href: '/marketplace', label: 'Market', icon: Store },
    { href: '/search', label: 'Search', icon: Search },
    { href: '/requests', label: 'Requests', icon: ListTodo },
    { href: '/chat', label: 'Messages', icon: MessageSquare },
    { href: '/kauch/create', label: 'Create', icon: PlusSquare, vendorOnly: true },
];

/** Everything that lives in the "Me" hub. */
export const ME_LINKS: (NavItem & { sub: string })[] = [
    { href: '/orders', label: 'Orders', sub: 'Track purchases, scan QR, raise disputes', icon: Package, authOnly: true },
    { href: '/wallet', label: 'Wallet', sub: 'Top up and view transactions', icon: Wallet, authOnly: true },
    { href: '/cart', label: 'Cart', sub: 'Items waiting for checkout', icon: ShoppingCart, authOnly: true },
    { href: '/bookmarks', label: 'Saved', sub: 'Kauchs you bookmarked', icon: Bookmark, authOnly: true },
    { href: '/notifications', label: 'Notifications', sub: 'Order and chat updates', icon: Bell, authOnly: true },
    { href: '/inventory', label: 'Inventory', sub: 'Products, stock and content', icon: Boxes, vendorOnly: true },
    { href: '/kauch/create', label: 'Kauch Studio', sub: 'Post a new Kauch', icon: PlusSquare, vendorOnly: true },
    { href: '/requests', label: 'Product requests', sub: 'What students are looking for', icon: ListTodo },
    { href: '/profile', label: 'Edit profile', sub: 'Name, bio, photo, university', icon: User, authOnly: true },
];

export function isActive(pathname: string, href: string) {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(href + '/');
}

export function getRole(user: any): string {
    return (user?.user?.role || user?.role || '').toLowerCase();
}
