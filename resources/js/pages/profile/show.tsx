import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Camera, Mail, MapPin, MessageCircle, MoreHorizontal, Settings, Users } from 'lucide-react';
import React, { useState, useCallback } from 'react';
import { CommentModal } from '@/components/feed/comment-modal';
import { ReactionType } from '@/components/feed/reactions';
import { toggle as toggleReaction } from '@/actions/App/Http/Controllers/ReactionController';
import { type NormalizedFeedItem, type FeedItem, type FeedItemType, type NormalizedAttachment, type NormalizedTag } from '@/components/feed/types';

// Import PostCard from the dashboard feed component
import { PostCard } from '@/components/feed/unilink-feed';

interface UserProfile {
    id: number;
    name: string;
    email: string;
    avatar: string | null;
    background_photo: string | null;
    bio: string | null;
    student_id: string | null;
    role: string | null;
    created_at: string;
    is_own_profile: boolean;
}

interface Stats {
    posts_count: number;
    connections_count: number;
    connected_with_count: number;
    organizations_count: number;
    created_organizations_count: number;
    total_likes: number;
    total_comments: number;
}

interface Activity extends FeedItem {
    // Activity extends FeedItem structure
}

interface QRCode {
    hasQrCode: boolean;
    url: string | null;
    isProfileComplete: boolean;
    missingFields: string[];
}

interface Props {
    user: UserProfile;
    stats: Stats;
    recentActivity: Activity[];
    qrCode: QRCode;
}

interface ProfileInfoSectionProps {
    title: string;
    icon: string;
    colorClass: string;
    items: Array<{ label: string; value: string; fullWidth?: boolean }>;
}

function ProfileInfoSection({ title, icon, colorClass, items }: ProfileInfoSectionProps) {
    const [isExpanded, setIsExpanded] = useState(true);

    if (items.length === 0) return null;

    const colors = {
        blue: 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400',
        purple: 'bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-400',
        indigo: 'bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-400',
        green: 'bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400',
    };

    return (
        <div className="bg-[var(--card)] sm:rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 sm:p-6 border-b border">
                <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="w-full flex items-center justify-between text-left"
                >
                    <h2 className="text-lg font-semibold text-[var(--text-darkest)]">{title}</h2>
                    <svg
                        className={`w-5 h-5 text-[var(--text-third-darkest)] transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </button>
            </div>
            {isExpanded && (
                <div className="p-4 sm:p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {items.map((item, index) => (
                            <div
                                key={index}
                                className={`flex items-start space-x-3 ${item.fullWidth ? 'md:col-span-2' : ''}`}
                            >
                                <div className={`flex-shrink-0 w-8 h-8 ${colors[colorClass as keyof typeof colors] || colors.blue} rounded-lg flex items-center justify-center`}>
                                    <div className="w-4 h-4" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm text-[var(--text-second-darkest)]">{item.label}</p>
                                    <p className="text-sm font-medium text-[var(--text-darkest)] break-words">
                                        {item.value}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function ProfileShow({ user, stats, recentActivity, qrCode }: Props) {
    const [activeTab, setActiveTab] = useState<'posts' | 'profile' | 'qrcode'>('posts');
    const [backgroundPhotoInput, setBackgroundPhotoInput] = useState<HTMLInputElement | null>(null);
    const [commentModalOpen, setCommentModalOpen] = useState(false);
    const [selectedPost, setSelectedPost] = useState<NormalizedFeedItem | null>(null);
    const [feedItems, setFeedItems] = useState(recentActivity);

    const handleReaction = useCallback(async (postId: string, type: ReactionType, kind: FeedItemType) => {
        // Extract numeric ID from "post_15" format if needed
        const numericId = postId.replace(/^(post|share)_/, '');
        
        // Optimistic update
        setFeedItems((prev) => {
            return prev.map((item) => {
                const itemId = String(item.id);
                if (itemId !== postId) {
                    return item;
                }

                // Handle pre-formatted activity data
                const isPreformatted = !item.data;
                if (isPreformatted) {
                    const updated = { ...item } as any;
                    const currentReaction = updated.current_user_reaction as ReactionType | null;
                    const counts = { ...(updated.reaction_counts || {}) } as Record<ReactionType, number>;
                    const stats = { ...updated.stats };

                    if (currentReaction === type) {
                        // Toggle off
                        updated.current_user_reaction = null;
                        counts[type] = Math.max(0, (counts[type] ?? 0) - 1);
                        stats.reactions = Math.max(0, stats.reactions - 1);
                    } else {
                        // Toggle on or switch
                        if (currentReaction) {
                            counts[currentReaction] = Math.max(0, (counts[currentReaction] ?? 0) - 1);
                        } else {
                            stats.reactions++;
                        }
                        updated.current_user_reaction = type;
                        counts[type] = (counts[type] ?? 0) + 1;
                    }

                    updated.reaction_counts = counts;
                    updated.stats = stats;
                    return updated;
                }

                // Handle standard feed data
                const data = { ...item.data };
                const currentReaction = data.current_user_reaction as ReactionType | null;
                const counts = { ...(data.reaction_counts as Record<ReactionType, number> ?? {}) };
                let totalReactions = Number(data.reactions_count ?? 0);

                if (currentReaction === type) {
                    // Toggle off
                    data.current_user_reaction = null;
                    counts[type] = Math.max(0, (counts[type] ?? 0) - 1);
                    totalReactions = Math.max(0, totalReactions - 1);
                } else {
                    // Toggle on or switch
                    if (currentReaction) {
                        counts[currentReaction] = Math.max(0, (counts[currentReaction] ?? 0) - 1);
                    } else {
                        totalReactions++;
                    }
                    data.current_user_reaction = type;
                    counts[type] = (counts[type] ?? 0) + 1;
                }

                data.reaction_counts = counts;
                data.reactions_count = totalReactions;

                return { ...item, data };
            });
        });

        try {
            const url = toggleReaction.url();
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
                body: JSON.stringify({
                    reactable_id: numericId,
                    reactable_type: kind === 'share' ? 'share' : 'post',
                    type,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to toggle reaction');
            }

            const result = await response.json();
            
            // Update with server data to ensure consistency
            setFeedItems((prev) => {
                return prev.map((item) => {
                    const itemId = String(item.id);
                    if (itemId !== postId) {
                        return item;
                    }
                    
                    // Handle pre-formatted activity data
                    const isPreformatted = !item.data;
                    if (isPreformatted) {
                        const updated = { ...item } as any;
                        updated.reaction_counts = result.counts;
                        updated.current_user_reaction = result.current_reaction;
                        updated.stats = {
                            ...updated.stats,
                            reactions: Object.values(result.counts as Record<string, number>).reduce((a, b) => a + b, 0),
                        };
                        return updated;
                    }
                    
                    // Handle standard feed data
                    const data = { ...item.data };
                    data.reaction_counts = result.counts;
                    data.current_user_reaction = result.current_reaction;
                    data.reactions_count = Object.values(result.counts as Record<string, number>).reduce((a, b) => a + b, 0);
                    
                    return { ...item, data };
                });
            });

        } catch (error) {
            console.error('Reaction error:', error);
        }
    }, []);

    const handleBackgroundPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const formData = new FormData();
            formData.append('background_photo', file);
            formData.append('_method', 'PATCH');

            router.post('/profile/background-photo', formData, {
                forceFormData: true,
            });
        }
    };

    const handleDeleteBackgroundPhoto = () => {
        if (confirm('Are you sure you want to remove your background photo?')) {
            router.delete('/profile/background-photo');
        }
    };

    return (
        <AppLayout>
            <Head title={`${user.name}'s Profile`} />

            <div className="space-y-3">
                {/* Profile Header */}
                <div className="bg-[var(--card)] sm:rounded-xl shadow-sm overflow-hidden">
                    {/* Cover Photo */}
                    <div className="relative h-48 sm:h-64">
                        {user.background_photo ? (
                            <img
                                src={user.background_photo}
                                alt="Cover"
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600" />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-br from-black/10 to-black/30" />

                        {/* Cover photo management buttons */}
                        {user.is_own_profile && (
                            <div className="absolute bottom-4 right-4 flex space-x-2">
                                <input
                                    type="file"
                                    ref={setBackgroundPhotoInput}
                                    onChange={handleBackgroundPhotoChange}
                                    accept="image/*"
                                    className="hidden"
                                />
                                <button
                                    onClick={() => backgroundPhotoInput?.click()}
                                    className="bg-green-500/90 hover:bg-green-600 text-white px-3 py-2 rounded-lg text-sm font-medium transition-all shadow-sm hover:shadow-md flex items-center"
                                >
                                    <Camera className="w-4 h-4 mr-2" />
                                    <span className="hidden sm:inline">
                                        {user.background_photo ? 'Edit Cover' : 'Add Cover'}
                                    </span>
                                </button>

                                {user.background_photo && (
                                    <button
                                        onClick={handleDeleteBackgroundPhoto}
                                        className="bg-red-500/90 hover:bg-red-600 text-white px-3 py-2 rounded-lg text-sm font-medium transition-all shadow-sm hover:shadow-md"
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Profile Info */}
                    <div className="px-3 sm:px-6 pb-5 sm:pb-6">
                        <div className="flex flex-col sm:flex-row sm:items-end sm:space-x-6">
                            {/* Profile Picture */}
                            <div className="relative -mt-12 sm:-mt-16 mb-4 sm:mb-0 flex-shrink-0">
                                <img
                                    className="w-24 h-24 sm:w-32 sm:h-32 rounded-full object-cover border-4 shadow-lg"
                                    src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&color=7BC74D&background=EEEEEE`}
                                    alt={user.name}
                                />
                                {user.is_own_profile && (
                                    <button className="absolute bottom-1 right-1 sm:bottom-2 sm:right-2 bg-[var(--secondary)] hover:bg-[var(--secondary-hover)] rounded-full p-1.5 sm:p-2 shadow-lg transition-all">
                                        <Camera className="w-3 h-3 sm:w-4 sm:h-4 text-[var(--text-second-darkest)]" />
                                    </button>
                                )}
                            </div>

                            {/* User Info */}
                            <div className="flex-1 min-w-0">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex-1 min-w-0">
                                        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-darkest)] truncate">
                                            {user.name}
                                        </h1>
                                        {user.bio && (
                                            <p className="text-[var(--text-second-darkest)] mt-1 text-sm sm:text-base line-clamp-2">
                                                {user.bio}
                                            </p>
                                        )}
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs sm:text-sm text-[var(--text-second-darkest)]">
                                            {user.student_id && (
                                                <span className="flex items-center">
                                                    <MapPin className="w-4 h-4 mr-1" />
                                                    ID: {user.student_id}
                                                </span>
                                            )}
                                            {user.role && (
                                                <span className="flex items-center">
                                                    <Users className="w-4 h-4 mr-1" />
                                                    {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                                                </span>
                                            )}
                                            <span>Joined {user.created_at}</span>
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex space-x-2 mt-4 sm:mt-0 sm:ml-4">
                                        {!user.is_own_profile ? (
                                            <>
                                                <button className="bg-custom-green text-white px-4 py-2 rounded-lg hover:bg-opacity-90 transition-all font-medium text-sm shadow-sm hover:shadow-md inline-flex items-center">
                                                    <MessageCircle className="w-4 h-4 mr-1" />
                                                    Message
                                                </button>
                                                <button className="bg-[var(--secondary)] text-[var(--text-second-darkest)] px-4 py-2 rounded-lg hover:bg-[var(--secondary-hover)] transition-all font-medium text-sm">
                                                    Connect
                                                </button>
                                            </>
                                        ) : (
                                            <Link
                                                href="/settings/profile"
                                                className="bg-[var(--secondary)] text-[var(--text-second-darkest)] px-4 py-2 rounded-lg hover:bg-[var(--secondary-hover)] transition-all font-medium text-sm inline-flex items-center"
                                            >
                                                <Settings className="w-4 h-4 mr-1" />
                                                Edit Profile
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-4 sm:grid-cols-7 gap-3 sm:gap-4 mt-6 pt-6 border-t text-center">
                            <StatCard label="Posts" value={stats.posts_count} color="indigo" />
                            <StatCard label="Connections" value={stats.connections_count} color="blue" />
                            <StatCard label="Connected" value={stats.connected_with_count} color="green" />
                            <StatCard label="Organizations" value={stats.organizations_count} color="purple" />
                            <StatCard label="Created" value={stats.created_organizations_count} color="yellow" />
                            <StatCard label="Likes" value={stats.total_likes} color="red" />
                            <StatCard label="Comments" value={stats.total_comments} color="teal" />
                        </div>
                    </div>
                </div>

                {/* Tab Navigation */}
                <div className="bg-[var(--card)] sm:rounded-xl shadow-sm sticky top-0 z-10">
                    <div className="px-4 py-3 sm:px-6 sm:py-4">
                        <nav className="flex space-x-8 overflow-x-auto" aria-label="Profile Tabs">
                            <button
                                onClick={() => setActiveTab('posts')}
                                className={`whitespace-nowrap py-2 px-4 border-b-2 font-medium text-sm transition-all rounded-t-lg ${
                                    activeTab === 'posts'
                                        ? 'border-custom-green text-custom-green bg-custom-green/5'
                                        : 'border-transparent text-[var(--text-second-darkest)] hover:text-[var(--text-darkest)]'
                                }`}
                            >
                                Recent Posts
                            </button>
                            <button
                                onClick={() => setActiveTab('profile')}
                                className={`whitespace-nowrap py-2 px-4 border-b-2 font-medium text-sm transition-all rounded-t-lg ${
                                    activeTab === 'profile'
                                        ? 'border-custom-green text-custom-green bg-custom-green/5'
                                        : 'border-transparent text-[var(--text-second-darkest)] hover:text-[var(--text-darkest)]'
                                }`}
                            >
                                Profile Info
                            </button>
                            {user.is_own_profile && (
                                <button
                                    onClick={() => setActiveTab('qrcode')}
                                    className={`whitespace-nowrap py-2 px-4 border-b-2 font-medium text-sm transition-all rounded-t-lg flex items-center ${
                                        activeTab === 'qrcode'
                                            ? 'border-custom-green text-custom-green bg-custom-green/5'
                                            : 'border-transparent text-[var(--text-second-darkest)] hover:text-[var(--text-darkest)]'
                                    }`}
                                >
                                    QR Code
                                    {!qrCode.isProfileComplete && (
                                        <span className="ml-2 px-2 py-0.5 bg-yellow-500 text-white text-xs rounded-full">!</span>
                                    )}
                                </button>
                            )}
                        </nav>
                    </div>
                </div>

                {/* Tab Content */}
                <div className="space-y-3">
                    {activeTab === 'posts' && (
                        <div className="space-y-3">
                            {feedItems.length > 0 ? (
                                feedItems.map((activity) => {
                                    const normalizedPost = normalizeFeedItem(activity);
                                    return (
                                        <PostCard 
                                            key={normalizedPost.id} 
                                            post={normalizedPost}
                                            onReact={(type) => handleReaction(normalizedPost.id, type, normalizedPost.kind)}
                                            onCommentClick={() => {
                                                setSelectedPost(normalizedPost);
                                                setCommentModalOpen(true);
                                            }}
                                        />
                                    );
                                })
                            ) : (
                                <div className="bg-[var(--secondary)] sm:rounded-xl shadow-sm p-12 text-center">
                                    <h3 className="text-lg font-medium text-[var(--text-darkest)] mb-2">
                                        No posts yet
                                    </h3>
                                    <p className="text-[var(--text-second-darkest)]">
                                        {user.is_own_profile
                                            ? "You haven't created any posts yet."
                                            : `${user.name} hasn't shared any posts yet.`}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'profile' && (
                        <div className="space-y-3">
                            <ProfileInfoSection
                                title="📘 Academic Information"
                                icon="academic"
                                colorClass="blue"
                                items={[
                                    user.student_id && { label: 'Student ID', value: user.student_id },
                                    // Add more academic fields here when available
                                ].filter(Boolean) as Array<{ label: string; value: string }>}
                            />
                            
                            <ProfileInfoSection
                                title="🧍 Personal Information"
                                icon="personal"
                                colorClass="purple"
                                items={[
                                    user.bio && { label: 'Bio', value: user.bio, fullWidth: true },
                                    // Add more personal fields here when available
                                ].filter(Boolean) as Array<{ label: string; value: string; fullWidth?: boolean }>}
                            />

                            {user.is_own_profile && (
                                <div className="p-6 text-center">
                                    <p className="text-[var(--text-second-darkest)]">
                                        Complete your profile information in{' '}
                                        <Link href="/settings/profile" className="text-custom-green hover:underline font-medium">
                                            settings
                                        </Link>
                                        {' '}to showcase more details.
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'qrcode' && user.is_own_profile && (
                        <div className="space-y-3">
                            {!qrCode.isProfileComplete ? (
                                <div className="bg-[var(--card)] sm:rounded-xl shadow-sm overflow-hidden">
                                    <div className="bg-gradient-to-r from-yellow-500 to-orange-500 p-6 text-white">
                                        <div className="flex items-center space-x-4">
                                            <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                            </svg>
                                            <div>
                                                <h2 className="text-2xl font-bold">Complete Your Profile</h2>
                                                <p className="text-yellow-100">QR code requires all profile fields</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-8">
                                        <div className="text-center mb-6">
                                            <p className="text-[var(--text-second-darkest)] text-lg mb-4">
                                                You need to complete your profile before generating a QR code.
                                            </p>
                                        </div>

                                        {qrCode.missingFields.length > 0 && (
                                            <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-6 border border-red-200 dark:border-red-800 mb-6">
                                                <h3 className="text-lg font-semibold text-red-900 dark:text-red-200 mb-4 flex items-center">
                                                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                                    </svg>
                                                    Missing Required Fields:
                                                </h3>
                                                <ul className="space-y-2">
                                                    {qrCode.missingFields.map((field, index) => (
                                                        <li key={index} className="text-red-800 dark:text-red-300 flex items-center">
                                                            <span className="mr-2">✗</span>
                                                            {field}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}

                                        <div className="text-center">
                                            <Link
                                                href="/settings/profile"
                                                className="inline-flex items-center justify-center px-8 py-4 bg-gradient-to-r from-custom-green to-green-600 hover:from-green-600 hover:to-custom-green text-white font-bold rounded-xl transition-all transform hover:scale-105 shadow-lg hover:shadow-xl text-lg"
                                            >
                                                <Settings className="w-6 h-6 mr-2" />
                                                Complete Profile Now
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-[var(--card)] sm:rounded-xl shadow-sm overflow-hidden">
                                    <div className="bg-gradient-to-r from-custom-green to-green-600 p-6 text-white">
                                        <div className="flex items-center space-x-4">
                                            <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                                            </svg>
                                            <div>
                                                <h2 className="text-2xl font-bold">Your QR Code</h2>
                                                <p className="text-green-100">Share your profile instantly</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-8 text-center">
                                        {qrCode.hasQrCode && qrCode.url ? (
                                            <div>
                                                <div className="inline-block p-4 bg-[var(--secondary)] rounded-2xl shadow-xl">
                                                    <img
                                                        src={qrCode.url}
                                                        alt="QR Code"
                                                        className="w-64 h-64 mx-auto rounded-lg"
                                                    />
                                                </div>
                                                <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-4">
                                                    <a
                                                        href="/profile/qr-code/download"
                                                        className="inline-flex items-center px-6 py-3 bg-custom-green hover:bg-opacity-90 text-white font-medium rounded-lg transition-all shadow-md hover:shadow-lg"
                                                    >
                                                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                                        </svg>
                                                        Download QR Code
                                                    </a>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="space-y-6">
                                                <p className="text-[var(--text-second-darkest)]">
                                                    Generate a QR code to share your profile
                                                </p>
                                                <form method="POST" action="/profile/qr-code/generate">
                                                    <input type="hidden" name="_token" value={document.querySelector('meta[name=\"csrf-token\"]')?.getAttribute('content') || ''} />
                                                    <button
                                                        type="submit"
                                                        className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-custom-green to-green-600 hover:from-green-600 hover:to-custom-green text-white font-bold rounded-xl transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
                                                    >
                                                        <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                                        </svg>
                                                        Generate QR Code
                                                    </button>
                                                </form>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Comment Modal */}
                {selectedPost && (
                    <CommentModal
                        open={commentModalOpen}
                        onOpenChange={setCommentModalOpen}
                        post={selectedPost}
                        onReact={(type) => handleReaction(selectedPost.id, type, selectedPost.kind)}
                    />
                )}
            </div>
        </AppLayout>
    );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
    const colorClasses = {
        indigo: 'text-indigo-600 dark:text-indigo-400',
        blue: 'text-blue-600 dark:text-blue-400',
        green: 'text-green-600 dark:text-green-400',
        purple: 'text-purple-600 dark:text-purple-400',
        yellow: 'text-yellow-600 dark:text-yellow-400',
        red: 'text-red-600 dark:text-red-400',
        teal: 'text-teal-600 dark:text-teal-400',
    };

    return (
        <div className="hover:bg-[var(--secondary-hover)] rounded-lg p-2 sm:p-4 transition-all cursor-pointer">
            {/* NEW: consistent alignment */}
            <div className="flex flex-col items-center justify-center">
                <div className={`text-xl sm:text-2xl font-bold ${colorClasses[color as keyof typeof colorClasses]}`}>
                    {value}
                </div>

                <div className="text-xs sm:text-sm text-[var(--text-second-darkest)]">
                    {label}
                </div>
            </div>
        </div>
    );
}


// Normalization helper functions
function normalizeFeedItem(item: any): NormalizedFeedItem {
    // Check if this is pre-formatted activity data (from profile) or raw feed data (from dashboard)
    const isPreformatted = !item.data && item.user;
    
    if (isPreformatted) {
        // Handle pre-formatted activity data from profile endpoint
        const imageAttachments = (item.imageAttachments || []).map((img: any) => ({
            id: img.id || String(Math.random()),
            type: 'image' as const,
            url: img.url,
            previewUrl: img.url,
        }));
        
        const fileAttachments = (item.fileAttachments || []).map((file: any) => ({
            id: file.id || String(Math.random()),
            type: 'file' as const,
            url: file.url,
            name: file.name,
        }));
        
        const tags = (item.tags || []).map((tag: any) => ({
            id: String(tag.id || Math.random()),
            label: tag.label,
            color: tag.color,
        }));
        
        const stats = item.stats || { reactions: 0, comments: 0, shares: 0 };
        
        const VISIBILITY_META: Record<string, { label: string; tone: string }> = {
            public: { label: 'Public', tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-200' },
            connections_only: { label: 'Connections', tone: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-200' },
            same_school_only: { label: 'Same school', tone: 'bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-200' },
            same_campus_only: { label: 'Same campus', tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-200' },
            organization_only: { label: 'Organization', tone: 'bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-200' },
            group_members_only: { label: 'Group members', tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-200' },
            officers_only: { label: 'Officers', tone: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-200' },
            private: { label: 'Private', tone: 'bg-[var(--secondary)] text-[var(--text-second-darkest)]' },
        };
        
        const visibility = item.visibility || 'public';
        const visibilityMeta = VISIBILITY_META[visibility] ?? VISIBILITY_META.public;
        
        return {
            id: String(item.id),
            kind: item.type,
            origin: 'user',
            primaryActor: {
                name: item.user?.name || 'User',
                avatar: item.user?.avatar,
            },
            visibility,
            visibilityLabel: visibilityMeta.label,
            visibilityTone: visibilityMeta.tone,
            publishedAt: item.timestamp,
            publishedAtLabel: item.published_at,
            title: item.title || undefined,
            methodLabel: item.methodLabel,
            body: item.body || '',
            tags,
            attachments: [...imageAttachments, ...fileAttachments],
            imageAttachments,
            fileAttachments,
            linkAttachments: [],
            stats,
            hasImages: imageAttachments.length > 0,
            isPinned: Boolean(item.is_pinned),
            currentUserReaction: item.current_user_reaction || null,
            reactionCounts: item.reaction_counts || { like: 0, love: 0, haha: 0, wow: 0, sad: 0, angry: 0 },
        };
    }
    
    // Handle standard feed data format
    const data = item.data ?? {};
    const getNested = (key: string) => data[key] as Record<string, unknown> | undefined;
    const user = (data.user || data.author) as Record<string, unknown> | undefined;
    const organization = getNested('organization');
    const group = getNested('group');
    const visibility = String(data.visibility ?? 'public');
    const body = (data.body as string) || (data.content as string) || '';

    const attachments = normalizeAttachments(data);
    const imageAttachments = attachments.filter((attachment) => attachment.type === 'image');
    const fileAttachments = attachments.filter((attachment) => attachment.type === 'file');
    const linkAttachments = attachments.filter((attachment) => attachment.type === 'link');
    
    const stats = {
        reactions: Number(data.reactions_count ?? 0),
        comments: Number(data.comments_count ?? 0),
        shares: Number(data.shares_count ?? 0),
    };

    const origin = group ? 'group' : organization ? 'organization' : 'user';
    const publishedAt = (data.published_at as string) || (data.created_at as string) || item.created_at || undefined;
    const rawTags = Array.isArray(data.tags) ? data.tags : [];
    const tags = normalizeTags(rawTags);

    const VISIBILITY_META: Record<string, { label: string; tone: string }> = {
        public: { label: 'Public', tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-200' },
        connections_only: { label: 'Connections', tone: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-200' },
        same_school_only: { label: 'Same school', tone: 'bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-200' },
        same_campus_only: { label: 'Same campus', tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-200' },
        organization_only: { label: 'Organization', tone: 'bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-200' },
        group_members_only: { label: 'Group members', tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-200' },
        officers_only: { label: 'Officers', tone: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-200' },
        private: { label: 'Private', tone: 'bg-[var(--secondary)] text-[var(--text-second-darkest)]' },
    };

    const visibilityMeta = VISIBILITY_META[visibility] ?? VISIBILITY_META.public;

    return {
        id: String(item.id ?? data.id ?? Math.random().toString(36).slice(2)),
        kind: item.type,
        origin,
        primaryActor: { name: String(user?.name ?? 'User'), avatar: (user?.avatar as string) ?? undefined },
        visibility,
        visibilityLabel: visibilityMeta.label,
        visibilityTone: visibilityMeta.tone,
        publishedAt,
        publishedAtLabel: publishedAt ? formatRelativeTime(publishedAt) : undefined,
        title: (data.title as string) ?? undefined,
        methodLabel: (data.post_method as Record<string, unknown> | undefined)?.name as string | undefined,
        body,
        tags,
        attachments,
        imageAttachments,
        fileAttachments,
        linkAttachments,
        stats,
        hasImages: imageAttachments.length > 0,
        isPinned: Boolean(data.is_pinned),
        currentUserReaction: (data.current_user_reaction as string) || null,
        reactionCounts: (data.reaction_counts as Record<string, number>) || { like: 0, love: 0, haha: 0, wow: 0, sad: 0, angry: 0 },
    };
}

function normalizeAttachments(data: Record<string, unknown>): NormalizedAttachment[] {
    const attachments: NormalizedAttachment[] = [];

    if (Array.isArray(data.images)) {
        for (const [index, raw] of data.images.entries()) {
            if (!raw) continue;
            if (typeof raw === 'string') {
                attachments.push({ id: `img-${index}`, type: 'image', url: raw });
                continue;
            }
            const imageRecord = raw as Record<string, unknown>;
            attachments.push({
                id: String(imageRecord.id ?? `img-${index}`),
                type: 'image',
                url: String(imageRecord.url ?? imageRecord.path ?? ''),
                previewUrl: String(imageRecord.preview_url ?? imageRecord.url ?? ''),
            });
        }
    }

    if (Array.isArray(data.files)) {
        for (const [index, raw] of data.files.entries()) {
            if (!raw) continue;
            const fileRecord = raw as Record<string, unknown>;
            attachments.push({
                id: String(fileRecord.id ?? `file-${index}`),
                type: 'file',
                url: String(fileRecord.url ?? ''),
                name: (fileRecord.name as string) ?? 'Attachment',
            });
        }
    }

    return attachments;
}

function normalizeTags(raw: unknown): NormalizedTag[] {
    if (!Array.isArray(raw)) return [];
    
    return raw.map((entry, index) => {
        if (typeof entry === 'string') {
            const label = entry.replace(/^#/, '').trim();
            return { id: `tag-${index}-${label}`, label };
        }
        const record = entry as Record<string, unknown>;
        return {
            id: String(record.id ?? `tag-${index}`),
            label: String(record.name ?? record.label ?? ''),
            color: record.color as string | undefined,
        };
    }).filter(tag => tag.label);
}

function formatRelativeTime(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return undefined;

    const diff = Date.now() - date.getTime();
    const intervals: [number, Intl.RelativeTimeFormatUnit][] = [
        [1000 * 60 * 60 * 24 * 365, 'year'],
        [1000 * 60 * 60 * 24 * 30, 'month'],
        [1000 * 60 * 60 * 24 * 7, 'week'],
        [1000 * 60 * 60 * 24, 'day'],
        [1000 * 60 * 60, 'hour'],
        [1000 * 60, 'minute'],
    ];

    const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
    for (const [interval, unit] of intervals) {
        if (Math.abs(diff) >= interval) {
            return rtf.format(-Math.round(diff / interval), unit);
        }
    }
    return 'just now';
}
