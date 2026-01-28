import { type PaginatedFeed } from '@/components/feed/types';
import { UnilinkFeed } from '@/components/feed/unilink-feed';
import AppLayout from '@/layouts/app-layout';
import { Head, InfiniteScroll, Link, router } from '@inertiajs/react';
import {
    Camera,
    Loader2,
    MapPin,
    MessageCircle,
    Settings,
    Users,
} from 'lucide-react';
import React, { useState } from 'react';

interface UserProfile {
    id: number;
    name: string;
    username: string;
    email: string;
    avatar: string | null;
    background_photo: string | null;
    bio: string | null;
    student_id: string | null;
    role: string | null;
    created_at: string;
    is_own_profile: boolean;
    is_connected: boolean;
    is_following: boolean;
    // Academic information
    school_id: number | null;
    school: { id: number; name: string; code: string } | null;
    campus_id: number | null;
    campus: { id: number; name: string; code: string } | null;
    course_program: string | null;
    year_level: string | null;
    section: string | null;
    enrollment_status: string | null;
    college_department: string | null;
    faculty_id: string | null;
    // Personal information
    contact_number: string | null;
    address: string | null;
    birthdate: string | null;
    phone: string | null;
    // Platform-specific info
    skills_interests: string[];
    social_links: Array<{ platform: string; url: string }>;
    achievements: string[];
    profile_visibility: Record<string, boolean>;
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

interface QRCode {
    hasQrCode: boolean;
    url: string | null;
    isProfileComplete: boolean;
    missingFields: string[];
}

interface Props {
    user: UserProfile;
    stats: Stats;
    recentActivity: PaginatedFeed;
    qrCode: QRCode;
}

interface ProfileInfoSectionProps {
    title: string;
    icon: string;
    colorClass: string;
    items: Array<{
        label: string;
        value: string;
        fullWidth?: boolean;
        isLink?: boolean;
    }>;
}

function ProfileInfoSection({
    title,
    icon,
    colorClass,
    items,
}: ProfileInfoSectionProps) {
    const [isExpanded, setIsExpanded] = useState(true);

    if (items.length === 0) return null;

    const colors = {
        blue: 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400',
        purple: 'bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-400',
        indigo: 'bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-400',
        green: 'bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400',
        yellow: 'bg-yellow-100 dark:bg-yellow-900 text-yellow-600 dark:text-yellow-400',
        cyan: 'bg-cyan-100 dark:bg-cyan-900 text-cyan-600 dark:text-cyan-400',
    };

    return (
        <div className="overflow-hidden bg-card shadow-sm sm:rounded-xl">
            <div className="border border-b p-4 sm:p-6">
                <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="flex w-full cursor-pointer items-center justify-between text-left"
                >
                    <h2 className="text-lg font-semibold text-darkest">
                        {title}
                    </h2>
                    <svg
                        className={`h-5 w-5 text-third-darkest transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                        />
                    </svg>
                </button>
            </div>
            {isExpanded && (
                <div className="p-4 sm:p-6">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {items.map((item, index) => {
                            // Determine icon based on label
                            const getIcon = (label: string) => {
                                const lowerLabel = label.toLowerCase();

                                // Academic icons
                                if (
                                    lowerLabel.includes('student id') ||
                                    lowerLabel.includes('faculty id')
                                ) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2"
                                            />
                                        </svg>
                                    );
                                }
                                if (lowerLabel.includes('school')) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                                            />
                                        </svg>
                                    );
                                }
                                if (lowerLabel.includes('campus')) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                            />
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                            />
                                        </svg>
                                    );
                                }
                                if (
                                    lowerLabel.includes('course') ||
                                    lowerLabel.includes('program')
                                ) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                                            />
                                        </svg>
                                    );
                                }
                                if (lowerLabel.includes('year level')) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                                            />
                                        </svg>
                                    );
                                }
                                if (lowerLabel.includes('section')) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                                            />
                                        </svg>
                                    );
                                }
                                if (
                                    lowerLabel.includes('enrollment') ||
                                    lowerLabel.includes('status')
                                ) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                                            />
                                        </svg>
                                    );
                                }
                                if (
                                    lowerLabel.includes('college') ||
                                    lowerLabel.includes('department')
                                ) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                                            />
                                        </svg>
                                    );
                                }

                                // Personal icons
                                if (lowerLabel.includes('bio')) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                                            />
                                        </svg>
                                    );
                                }
                                if (
                                    lowerLabel.includes('contact') ||
                                    lowerLabel.includes('phone')
                                ) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                                            />
                                        </svg>
                                    );
                                }
                                if (
                                    lowerLabel.includes('birthdate') ||
                                    lowerLabel.includes('birth')
                                ) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                                            />
                                        </svg>
                                    );
                                }
                                if (lowerLabel.includes('address')) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                                            />
                                        </svg>
                                    );
                                }

                                // Skills icons
                                if (
                                    lowerLabel.includes('skill') ||
                                    lowerLabel.includes('interest')
                                ) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                                            />
                                        </svg>
                                    );
                                }

                                // Achievement icons
                                if (lowerLabel.includes('achievement')) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
                                            />
                                        </svg>
                                    );
                                }

                                // Social media icons
                                if (lowerLabel.includes('github')) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                                        </svg>
                                    );
                                }
                                if (lowerLabel.includes('linkedin')) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                                        </svg>
                                    );
                                }
                                if (lowerLabel.includes('facebook')) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                                        </svg>
                                    );
                                }
                                if (lowerLabel.includes('twitter')) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
                                        </svg>
                                    );
                                }
                                if (lowerLabel.includes('instagram')) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z" />
                                        </svg>
                                    );
                                }
                                if (
                                    lowerLabel.includes('portfolio') ||
                                    lowerLabel.includes('website')
                                ) {
                                    return (
                                        <svg
                                            className="h-6 w-6"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
                                            />
                                        </svg>
                                    );
                                }

                                // Default icon
                                return (
                                    <svg
                                        className="h-6 w-6"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                        />
                                    </svg>
                                );
                            };

                            return (
                                <div
                                    key={index}
                                    className={`flex items-start space-x-3 ${item.fullWidth ? 'md:col-span-2' : ''}`}
                                >
                                    <div
                                        className={`h-8 w-8 flex-shrink-0 ${colors[colorClass as keyof typeof colors] || colors.blue} flex items-center justify-center rounded-lg`}
                                    >
                                        {getIcon(item.label)}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm text-second-darkest">
                                            {item.label}
                                        </p>
                                        {item.isLink ? (
                                            <a
                                                href={item.value}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="cursor-pointer text-sm font-medium break-all text-primary hover:underline"
                                            >
                                                {item.value}
                                            </a>
                                        ) : (
                                            <p className="text-sm font-medium break-words text-darkest">
                                                {item.value}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function ProfileShow({
    user,
    stats,
    recentActivity,
    qrCode,
}: Props) {
    const [activeTab, setActiveTab] = useState<'posts' | 'profile' | 'qrcode'>(
        'posts',
    );
    const [backgroundPhotoInput, setBackgroundPhotoInput] =
        useState<HTMLInputElement | null>(null);
    const [isConnected, setIsConnected] = useState(user.is_connected);
    const [isLoadingConnection, setIsLoadingConnection] = useState(false);

    const handleBackgroundPhotoChange = (
        e: React.ChangeEvent<HTMLInputElement>,
    ) => {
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

    const handleMessage = async () => {
        try {
            const token = document.querySelector(
                'meta[name="csrf-token"]',
            ) as HTMLMetaElement;

            const response = await fetch(
                `/messages/conversations/private`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-Token': token?.content || '',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        user_id: user.id,
                    }),
                },
            );

            if (!response.ok) {
                throw new Error('Failed to start conversation');
            }

            const data = await response.json();
            if (data.conversation) {
                router.visit(
                    `/messages/${data.conversation.uuid}`,
                );
            }
        } catch (error) {
            console.error('Message error:', error);
        }
    };

    const handleConnect = async () => {
        setIsLoadingConnection(true);
        try {
            const token = document.querySelector(
                'meta[name="csrf-token"]',
            ) as HTMLMetaElement;

            const response = await fetch(
                `/users/${user.id}/toggle-follow`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-Token': token?.content || '',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    credentials: 'include',
                    body: JSON.stringify({}),
                },
            );

            if (!response.ok) {
                throw new Error('Failed to update connection status');
            }

            const data = await response.json();
            if (data.success) {
                setIsConnected(data.is_connected);
            }
        } catch (error) {
            console.error('Connection error:', error);
        } finally {
            setIsLoadingConnection(false);
        }
    };

    return (
        <AppLayout>
            <Head title={`${user.name}'s Profile`} />

            <div className="space-y-1 sm:mt-3 sm:space-y-3">
                {/* Profile Header */}
                <div className="overflow-hidden bg-card shadow-sm sm:rounded-xl">
                    {/* Cover Photo */}
                    <div className="relative h-48 sm:h-64">
                        {user.background_photo ? (
                            <img
                                src={user.background_photo}
                                alt="Cover"
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <div className="h-full w-full bg-gradient-to-br from-blue-500 to-purple-600" />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-br from-black/10 to-black/30" />

                        {/* Cover photo management buttons */}
                        {user.is_own_profile && (
                            <div className="absolute right-4 bottom-4 flex space-x-2">
                                <input
                                    type="file"
                                    ref={setBackgroundPhotoInput}
                                    onChange={handleBackgroundPhotoChange}
                                    accept="image/*"
                                    className="hidden"
                                />
                                <button
                                    onClick={() =>
                                        backgroundPhotoInput?.click()
                                    }
                                    className="flex cursor-pointer items-center rounded-lg bg-green-500/90 px-3 py-2 text-sm font-medium text-white shadow-sm transition-all hover:bg-green-600 hover:shadow-md"
                                >
                                    <Camera className="mr-2 h-4 w-4" />
                                    <span className="hidden sm:inline">
                                        {user.background_photo
                                            ? 'Edit Cover'
                                            : 'Add Cover'}
                                    </span>
                                </button>

                                {user.background_photo && (
                                    <button
                                        onClick={handleDeleteBackgroundPhoto}
                                        className="cursor-pointer rounded-lg bg-red-500/90 px-3 py-2 text-sm font-medium text-white shadow-sm transition-all hover:bg-red-600 hover:shadow-md"
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Profile Info */}
                    <div className="px-3 pb-5 sm:px-6 sm:pb-6">
                        <div className="flex flex-col sm:flex-row sm:items-end sm:space-x-6">
                            {/* Profile Picture */}
                            <div className="relative -mt-12 mb-4 flex-shrink-0 sm:-mt-16 sm:mb-0">
                                <img
                                    className="h-24 w-24 rounded-full border-4 object-cover shadow-lg sm:h-32 sm:w-32"
                                    src={user.avatar || '/default-avatar.svg'}
                                    alt={user.name}
                                />
                                {user.is_own_profile && (
                                    <button className="absolute right-1 bottom-1 cursor-pointer rounded-full bg-secondary p-1.5 shadow-lg transition-all hover:bg-secondary-hover sm:right-2 sm:bottom-2 sm:p-2">
                                        <Camera className="h-3 w-3 text-second-darkest sm:h-4 sm:w-4" />
                                    </button>
                                )}
                            </div>

                            {/* User Info */}
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                                    <div className="min-w-0 flex-1">
                                        <h1 className="truncate text-2xl font-bold text-darkest sm:text-3xl">
                                            {user.name}
                                        </h1>
                                        {user.bio && (
                                            <p className="mt-1 line-clamp-2 text-sm text-second-darkest sm:text-base">
                                                {user.bio}
                                            </p>
                                        )}
                                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-second-darkest sm:text-sm">
                                            {user.student_id && (
                                                <span className="flex items-center">
                                                    <MapPin className="mr-1 h-4 w-4" />
                                                    ID: {user.student_id}
                                                </span>
                                            )}
                                            {user.role && (
                                                <span className="flex items-center">
                                                    <Users className="mr-1 h-4 w-4" />
                                                    {user.role
                                                        .charAt(0)
                                                        .toUpperCase() +
                                                        user.role.slice(1)}
                                                </span>
                                            )}
                                            <span>
                                                Joined {user.created_at}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="mt-4 flex space-x-2 sm:mt-0 sm:ml-4">
                                        {!user.is_own_profile ? (
                                            <>
                                                <button
                                                    onClick={handleMessage}
                                                    className="hover:bg-opacity-90 inline-flex cursor-pointer items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:shadow-md"
                                                >
                                                    <MessageCircle className="mr-1 h-4 w-4" />
                                                    Message
                                                </button>
                                                <button
                                                    onClick={handleConnect}
                                                    disabled={isLoadingConnection}
                                                    className="cursor-pointer rounded-lg bg-secondary px-4 py-2 text-sm font-medium text-second-darkest transition-all hover:bg-secondary-hover disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    {isLoadingConnection ? (
                                                        <>
                                                            <Loader2 className="mr-1 inline h-4 w-4 animate-spin" />
                                                            {isConnected
                                                                ? 'Disconnecting...'
                                                                : 'Connecting...'}
                                                        </>
                                                    ) : isConnected ? (
                                                        'Disconnect'
                                                    ) : (
                                                        'Connect'
                                                    )}
                                                </button>
                                            </>
                                        ) : (
                                            <Link
                                                href="/settings/profile"
                                                className="inline-flex cursor-pointer items-center rounded-lg bg-secondary px-4 py-2 text-sm font-medium text-second-darkest transition-all hover:bg-secondary-hover"
                                            >
                                                <Settings className="mr-1 h-4 w-4" />
                                                Edit Profile
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Stats */}
                        <div className="mt-6 grid grid-cols-4 gap-3 border-t pt-6 text-center sm:grid-cols-7 sm:gap-4">
                            <StatCard
                                label="Posts"
                                value={stats.posts_count}
                                color="indigo"
                            />
                            <StatCard
                                label="Connections"
                                value={stats.connections_count}
                                color="blue"
                            />
                            <StatCard
                                label="Connected"
                                value={stats.connected_with_count}
                                color="green"
                            />
                            <StatCard
                                label="Organizations"
                                value={stats.organizations_count}
                                color="purple"
                            />
                            <StatCard
                                label="Created"
                                value={stats.created_organizations_count}
                                color="yellow"
                            />
                            <StatCard
                                label="Likes"
                                value={stats.total_likes}
                                color="red"
                            />
                            <StatCard
                                label="Comments"
                                value={stats.total_comments}
                                color="teal"
                            />
                        </div>
                    </div>
                </div>

                {/* Tab Navigation */}
                <div className="sticky top-0 z-10 bg-card shadow-sm sm:rounded-xl">
                    <div className="px-4 py-3 sm:px-6 sm:py-4">
                        <nav
                            className="flex space-x-8 overflow-x-auto"
                            aria-label="Profile Tabs"
                        >
                            <button
                                onClick={() => setActiveTab('posts')}
                                className={`cursor-pointer rounded-t-lg border-b-2 px-4 py-2 text-sm font-medium whitespace-nowrap transition-all ${
                                    activeTab === 'posts'
                                        ? 'border-primary bg-primary/5 text-primary'
                                        : 'border-transparent text-second-darkest hover:text-darkest'
                                }`}
                            >
                                Recent Posts
                            </button>
                            <button
                                onClick={() => setActiveTab('profile')}
                                className={`cursor-pointer rounded-t-lg border-b-2 px-4 py-2 text-sm font-medium whitespace-nowrap transition-all ${
                                    activeTab === 'profile'
                                        ? 'border-primary bg-primary/5 text-primary'
                                        : 'border-transparent text-second-darkest hover:text-darkest'
                                }`}
                            >
                                Profile Info
                            </button>
                            {user.is_own_profile && (
                                <button
                                    onClick={() => setActiveTab('qrcode')}
                                    className={`flex cursor-pointer items-center rounded-t-lg border-b-2 px-4 py-2 text-sm font-medium whitespace-nowrap transition-all ${
                                        activeTab === 'qrcode'
                                            ? 'border-primary bg-primary/5 text-primary'
                                            : 'border-transparent text-second-darkest hover:text-darkest'
                                    }`}
                                >
                                    QR Code
                                    {!qrCode.isProfileComplete && (
                                        <span className="ml-2 rounded-full bg-yellow-500 px-2 py-0.5 text-xs text-white">
                                            !
                                        </span>
                                    )}
                                </button>
                            )}
                        </nav>
                    </div>
                </div>

                {/* Tab Content */}
                <div className="space-y-1 sm:space-y-3">
                    {activeTab === 'posts' && (
                        <PostsTab recentActivity={recentActivity} user={user} />
                    )}

                    {activeTab === 'profile' && (
                        <div className="space-y-1 sm:space-y-3">
                            <ProfileInfoSection
                                title="📘 Academic Information"
                                icon="academic"
                                colorClass="blue"
                                items={
                                    [
                                        user.student_id && {
                                            label: 'Student ID',
                                            value: user.student_id,
                                        },
                                        user.faculty_id && {
                                            label: 'Faculty ID',
                                            value: user.faculty_id,
                                        },
                                        user.school && {
                                            label: 'School',
                                            value: user.school.name,
                                        },
                                        user.campus && {
                                            label: 'Campus',
                                            value: user.campus.name,
                                        },
                                        user.course_program && {
                                            label: 'Course/Program',
                                            value: user.course_program,
                                        },
                                        user.year_level && {
                                            label: 'Year Level',
                                            value: user.year_level,
                                        },
                                        user.section && {
                                            label: 'Section',
                                            value: user.section,
                                        },
                                        user.enrollment_status && {
                                            label: 'Enrollment Status',
                                            value:
                                                user.enrollment_status
                                                    .charAt(0)
                                                    .toUpperCase() +
                                                user.enrollment_status.slice(1),
                                        },
                                        user.college_department && {
                                            label: 'College/Department',
                                            value: user.college_department,
                                        },
                                    ].filter(Boolean) as Array<{
                                        label: string;
                                        value: string;
                                    }>
                                }
                            />

                            <ProfileInfoSection
                                title="🧍 Personal Information"
                                icon="personal"
                                colorClass="purple"
                                items={
                                    [
                                        user.bio && {
                                            label: 'Bio',
                                            value: user.bio,
                                            fullWidth: true,
                                        },
                                        user.contact_number && {
                                            label: 'Contact Number',
                                            value: user.contact_number,
                                        },
                                        user.birthdate && {
                                            label: 'Birthdate',
                                            value: user.birthdate,
                                        },
                                        user.address && {
                                            label: 'Address',
                                            value: user.address,
                                            fullWidth: true,
                                        },
                                    ].filter(Boolean) as Array<{
                                        label: string;
                                        value: string;
                                        fullWidth?: boolean;
                                    }>
                                }
                            />

                            {user.skills_interests &&
                                user.skills_interests.length > 0 && (
                                    <ProfileInfoSection
                                        title="🧠 Skills & Interests"
                                        icon="skills"
                                        colorClass="indigo"
                                        items={[
                                            {
                                                label: 'Skills & Interests',
                                                value: user.skills_interests.join(
                                                    ', ',
                                                ),
                                                fullWidth: true,
                                            },
                                        ]}
                                    />
                                )}

                            {user.achievements &&
                                user.achievements.length > 0 && (
                                    <ProfileInfoSection
                                        title="🏆 Achievements"
                                        icon="achievements"
                                        colorClass="yellow"
                                        items={[
                                            {
                                                label: 'Achievements',
                                                value: user.achievements.join(
                                                    ', ',
                                                ),
                                                fullWidth: true,
                                            },
                                        ]}
                                    />
                                )}

                            {user.social_links &&
                                user.social_links.length > 0 && (
                                    <ProfileInfoSection
                                        title="🌐 Social Links"
                                        icon="social"
                                        colorClass="cyan"
                                        items={user.social_links.map(
                                            (link) => ({
                                                label: link.platform,
                                                value: link.url,
                                                isLink: true,
                                            }),
                                        )}
                                    />
                                )}

                            {user.is_own_profile && (
                                <div className="p-6 text-center">
                                    <p className="text-second-darkest">
                                        Update your profile information in{' '}
                                        <Link
                                            href="/settings/profile"
                                            className="cursor-pointer font-medium text-primary hover:underline"
                                        >
                                            settings
                                        </Link>
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'qrcode' && user.is_own_profile && (
                        <div className="space-y-1 sm:space-y-3">
                            {!qrCode.isProfileComplete ? (
                                <div className="overflow-hidden bg-card shadow-sm sm:rounded-xl">
                                    <div className="bg-gradient-to-r from-yellow-500 to-orange-500 p-6 text-white">
                                        <div className="flex items-center space-x-4">
                                            <svg
                                                className="h-12 w-12"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                                                />
                                            </svg>
                                            <div>
                                                <h2 className="text-2xl font-bold">
                                                    Complete Your Profile
                                                </h2>
                                                <p className="text-yellow-100">
                                                    QR code requires all profile
                                                    fields
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-8">
                                        <div className="mb-6 text-center">
                                            <p className="mb-4 text-lg text-second-darkest">
                                                You need to complete your
                                                profile before generating a QR
                                                code.
                                            </p>
                                        </div>

                                        {qrCode.missingFields.length > 0 && (
                                            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-6 dark:border-red-800 dark:bg-red-900/20">
                                                <h3 className="mb-4 flex items-center text-lg font-semibold text-red-900 dark:text-red-200">
                                                    <svg
                                                        className="mr-2 h-5 w-5"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth={2}
                                                            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                                                        />
                                                    </svg>
                                                    Missing Required Fields:
                                                </h3>
                                                <ul className="space-y-2">
                                                    {qrCode.missingFields.map(
                                                        (field, index) => (
                                                            <li
                                                                key={index}
                                                                className="flex items-center text-red-800 dark:text-red-300"
                                                            >
                                                                <span className="mr-2">
                                                                    ✗
                                                                </span>
                                                                {field}
                                                            </li>
                                                        ),
                                                    )}
                                                </ul>
                                            </div>
                                        )}

                                        <div className="text-center">
                                            <Link
                                                href="/settings/profile"
                                                className="inline-flex transform cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-primary to-green-600 px-8 py-4 text-lg font-bold text-white shadow-lg transition-all hover:scale-105 hover:from-green-600 hover:to-primary hover:shadow-xl"
                                            >
                                                <Settings className="mr-2 h-6 w-6" />
                                                Complete Profile Now
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="overflow-hidden bg-card shadow-sm sm:rounded-xl">
                                    <div className="bg-gradient-to-r from-primary to-green-600 p-6 text-white">
                                        <div className="flex items-center space-x-4">
                                            <svg
                                                className="h-12 w-12"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
                                                />
                                            </svg>
                                            <div>
                                                <h2 className="text-2xl font-bold">
                                                    Your QR Code
                                                </h2>
                                                <p className="text-green-100">
                                                    Share your profile instantly
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-8 text-center">
                                        {qrCode.hasQrCode && qrCode.url ? (
                                            <div>
                                                <div className="inline-block rounded-2xl bg-secondary p-4 shadow-xl">
                                                    <img
                                                        src={qrCode.url}
                                                        alt="QR Code"
                                                        className="mx-auto h-64 w-64 rounded-lg"
                                                    />
                                                </div>
                                                <div className="mt-6 flex flex-col items-center justify-center gap-4 sm:flex-row">
                                                    <a
                                                        href="/profile/qr-code/download"
                                                        className="hover:bg-opacity-90 inline-flex cursor-pointer items-center rounded-lg bg-primary px-6 py-3 font-medium text-white shadow-md transition-all hover:shadow-lg"
                                                    >
                                                        <svg
                                                            className="mr-2 h-5 w-5"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={2}
                                                                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                                                            />
                                                        </svg>
                                                        Download QR Code
                                                    </a>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="space-y-6">
                                                <p className="text-second-darkest">
                                                    Generate a QR code to share
                                                    your profile
                                                </p>
                                                <form
                                                    method="POST"
                                                    action="/profile/qr-code/generate"
                                                >
                                                    <input
                                                        type="hidden"
                                                        name="_token"
                                                        value={
                                                            document
                                                                .querySelector(
                                                                    'meta[name="csrf-token"]',
                                                                )
                                                                ?.getAttribute(
                                                                    'content',
                                                                ) || ''
                                                        }
                                                    />
                                                    <button
                                                        type="submit"
                                                        className="inline-flex transform cursor-pointer items-center rounded-xl bg-gradient-to-r from-primary to-green-600 px-8 py-4 font-bold text-white shadow-lg transition-all hover:scale-105 hover:from-green-600 hover:to-primary hover:shadow-xl"
                                                    >
                                                        <svg
                                                            className="mr-2 h-6 w-6"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={2}
                                                                d="M12 4v16m8-8H4"
                                                            />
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
            </div>
        </AppLayout>
    );
}

// Posts Tab - using UnilinkFeed like campus.tsx
function PostsTab({
    recentActivity,
    user,
}: {
    recentActivity: PaginatedFeed;
    user: UserProfile;
}) {
    if (recentActivity.data.length === 0) {
        return (
            <div className="p-12 text-center">
                <h3 className="mb-2 text-lg font-medium text-darkest">
                    No posts yet
                </h3>
                <p className="text-second-darkest">
                    {user.is_own_profile
                        ? "You haven't created any posts yet."
                        : `${user.name} hasn't shared any posts yet.`}
                </p>
            </div>
        );
    }

    return (
        <InfiniteScroll
            data="recentActivity"
            endElement="#feed-scroll-trigger"
            loading={
                <div className="flex justify-center p-4">
                    <Loader2 className="!h-6 !w-6 animate-spin text-primary" />
                </div>
            }
        >
            <div className="space-y-1 sm:space-y-3">
                {/* UnilinkFeed displays interactive post cards without composer and filters */}
                <UnilinkFeed
                    items={recentActivity.data}
                    showComposer={false}
                    showFilters={false}
                    hasMorePages={(recentActivity.current_page ?? 1) < (recentActivity.last_page ?? 1)}
                />
            </div>
        </InfiniteScroll>
    );
}

function StatCard({
    label,
    value,
    color,
}: {
    label: string;
    value: number;
    color: string;
}) {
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
        <div className="cursor-pointer rounded-lg p-2 transition-all hover:bg-secondary-hover sm:p-4">
            {/* NEW: consistent alignment */}
            <div className="flex flex-col items-center justify-center">
                <div
                    className={`text-xl font-bold sm:text-2xl ${colorClasses[color as keyof typeof colorClasses]}`}
                >
                    {value}
                </div>

                <div className="text-xs text-second-darkest sm:text-sm">
                    {label}
                </div>
            </div>
        </div>
    );
}
