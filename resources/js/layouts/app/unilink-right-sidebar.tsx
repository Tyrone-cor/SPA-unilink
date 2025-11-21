import { Link } from '@inertiajs/react';
import { MessageCircle, Users } from 'lucide-react';

const sampleConversations = [
    {
        id: 1,
        title: 'Student Council',
        preview: 'Meeting agenda updated for Friday.',
        href: '/chats',
    },
    {
        id: 2,
        title: 'CS 4A Study Group',
        preview: 'Quiz reviewer uploaded to shared folder.',
        href: '/chats',
    },
];

const sampleSuggestions = [
    { id: 1, name: 'Ava Montemayor', title: 'Marketing Society Officer' },
    { id: 2, name: 'Khalid Reyes', title: 'IEEE Student Member' },
    { id: 3, name: 'Daphne Ortiz', title: 'Scholarship Committee' },
];

export function UnilinkRightSidebar() {
    return (
        <aside className="hidden md:flex">
            <div className="sidebar-stable sidebar-constrained fixed right-0 top-16 bottom-0 z-40 hidden w-80 flex-col md:flex">
                <div className="flex h-full flex-col theme-transition">
                    <div className="flex max-h-[50%] flex-col px-4 pt-4 pb-2">
                        <div className="flex flex-col rounded-lg">
                            <h3 className="px-0 py-4 text-lg font-bold text-[var(--text-darkest)]">
                                Recent Conversations
                            </h3>
                            <div className="space-y-3 overflow-y-auto pr-2 text-sm">
                                {sampleConversations.map((conversation) => (
                                    <Link
                                        key={conversation.id}
                                        href={conversation.href}
                                        className="flex items-start rounded-lg border border-[var(--border)] px-3 py-2 text-[var(--text-darkest)] transition hover:bg-[var(--secondary)]"
                                    >
                                        <MessageCircle className="mr-3 mt-0.5 h-4 w-4 text-[var(--primary-color)]" />
                                        <div>
                                            <p className="font-semibold">{conversation.title}</p>
                                            <p className="text-xs text-[var(--text-second-darkest)]">
                                                {conversation.preview}
                                            </p>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                            <div className="flex justify-center py-3">
                                <Link
                                    href="/chats"
                                    className="inline-flex items-center text-xs font-medium text-[var(--primary-color)] hover:text-[var(--text-darkest)]"
                                >
                                    Open Chats
                                </Link>
                            </div>
                        </div>
                    </div>

                    <div className="flex min-h-[50%] flex-col px-4 pb-4">
                        <div className="flex flex-col rounded-lg theme-transition">
                            <div className="flex items-center justify-between px-0 py-4">
                                <h3 className="text-lg font-bold text-[var(--text-darkest)]">
                                    Suggested Connections
                                </h3>
                                <Users className="h-5 w-5 text-[var(--primary-color)]" />
                            </div>
                            <div className="space-y-3 overflow-y-auto pr-2">
                                {sampleSuggestions.map((suggestion) => (
                                    <div
                                        key={suggestion.id}
                                        className="flex items-center justify-between rounded-lg border border-[var(--border)] px-3 py-2 text-sm text-[var(--text-darkest)] transition hover:bg-[var(--secondary)]"
                                    >
                                        <div>
                                            <p className="font-semibold">{suggestion.name}</p>
                                            <p className="text-xs text-[var(--text-second-darkest)]">
                                                {suggestion.title}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            className="rounded-full border border-[var(--primary-lightest)] px-3 py-1 text-xs font-semibold text-[var(--primary-color)] transition hover:border-[var(--primary-color)]"
                                        >
                                            Connect
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </aside>
    );
}
