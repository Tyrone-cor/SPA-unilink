import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import { send } from '@/routes/verification';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Transition } from '@headlessui/react';
import { Form, Head, Link, usePage } from '@inertiajs/react';
import { useState, useEffect } from 'react';

import DeleteUser from '@/components/delete-user';
import HeadingSmall from '@/components/heading-small';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { edit } from '@/routes/profile';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Profile settings',
        href: edit().url,
    },
];

interface School {
    id: number;
    name: string;
    code: string;
}

interface Campus {
    id: number;
    school_id: number;
    name: string;
    code: string;
}

interface SocialLink {
    platform: string;
    url: string;
}

interface ProfileVisibility {
    academic_info: boolean;
    personal_info: boolean;
    contact_info: boolean;
    skills_interests: boolean;
    social_links: boolean;
    achievements: boolean;
}

export default function Profile({
    mustVerifyEmail,
    status,
    schools,
    campuses: initialCampuses,
}: {
    mustVerifyEmail: boolean;
    status?: string;
    schools: School[];
    campuses: Campus[];
}) {
    const { auth } = usePage<SharedData>().props;
    const user = auth.user as any;

    const isTeacherOrPending =
        user.role === 'teacher' || user.role === 'pending_teacher';

    const [skills, setSkills] = useState<string[]>(
        user.skills_interests || [],
    );
    const [skillInput, setSkillInput] = useState('');

    const [achievements, setAchievements] = useState<string[]>(
        user.achievements || [],
    );
    const [achievementInput, setAchievementInput] = useState('');

    const [socialLinks, setSocialLinks] = useState<SocialLink[]>(
        user.social_links || [],
    );

    const [profileVisibility, setProfileVisibility] =
        useState<ProfileVisibility>(
            user.profile_visibility || {
                academic_info: true,
                personal_info: false,
                contact_info: false,
                skills_interests: true,
                social_links: true,
                achievements: true,
            },
        );

    const [campuses, setCampuses] = useState<Campus[]>(initialCampuses);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const [backgroundPreview, setBackgroundPreview] = useState<string | null>(
        null,
    );

    const addSkill = () => {
        if (skillInput.trim() && !skills.includes(skillInput.trim())) {
            setSkills([...skills, skillInput.trim()]);
            setSkillInput('');
        }
    };

    const removeSkill = (index: number) => {
        setSkills(skills.filter((_, i) => i !== index));
    };

    const addAchievement = () => {
        if (
            achievementInput.trim() &&
            !achievements.includes(achievementInput.trim())
        ) {
            setAchievements([...achievements, achievementInput.trim()]);
            setAchievementInput('');
        }
    };

    const removeAchievement = (index: number) => {
        setAchievements(achievements.filter((_, i) => i !== index));
    };

    const addSocialLink = () => {
        setSocialLinks([...socialLinks, { platform: '', url: '' }]);
    };

    const updateSocialLink = (
        index: number,
        field: 'platform' | 'url',
        value: string,
    ) => {
        const updated = [...socialLinks];
        updated[index][field] = value;
        setSocialLinks(updated);
    };

    const removeSocialLink = (index: number) => {
        setSocialLinks(socialLinks.filter((_, i) => i !== index));
    };

    const loadCampuses = async (schoolId: string) => {
        if (!schoolId) {
            setCampuses([]);
            return;
        }

        try {
            const response = await fetch(`/api/schools/${schoolId}/campuses`);
            const data = await response.json();
            setCampuses(data);
        } catch (error) {
            console.error('Error loading campuses:', error);
        }
    };

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setAvatarPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleBackgroundChange = (
        e: React.ChangeEvent<HTMLInputElement>,
    ) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setBackgroundPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Profile settings" />

            <SettingsLayout>
                <div className="space-y-6">
                    <HeadingSmall
                        title="Edit Profile"
                        description="Update your profile information and customize what others can see"
                    />

                    <Form
                        {...ProfileController.update.form()}
                        options={{
                            preserveScroll: true,
                        }}
                        className="space-y-6"
                        encType="multipart/form-data"
                    >
                        {({ processing, recentlySuccessful, errors }) => (
                            <>
                                <input
                                    type="hidden"
                                    name="email"
                                    value={user.email}
                                />

                                {skills.map((skill, index) => (
                                    <input
                                        key={`skill-${index}`}
                                        type="hidden"
                                        name={`skills_interests[${index}]`}
                                        value={skill}
                                    />
                                ))}

                                {achievements.map((achievement, index) => (
                                    <input
                                        key={`achievement-${index}`}
                                        type="hidden"
                                        name={`achievements[${index}]`}
                                        value={achievement}
                                    />
                                ))}

                                {socialLinks.map((link, index) => (
                                    <div key={`social-${index}`}>
                                        <input
                                            type="hidden"
                                            name={`social_links[${index}][platform]`}
                                            value={link.platform}
                                        />
                                        <input
                                            type="hidden"
                                            name={`social_links[${index}][url]`}
                                            value={link.url}
                                        />
                                    </div>
                                ))}

                                {Object.entries(profileVisibility).map(
                                    ([key, value]) => (
                                        <input
                                            key={`visibility-${key}`}
                                            type="hidden"
                                            name={`profile_visibility[${key}]`}
                                            value={value ? '1' : '0'}
                                        />
                                    ),
                                )}

                                <div className="rounded-xl border bg-card p-6 shadow-sm">
                                    <div className="mb-4 flex items-center">
                                        <div className="mr-3 flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900">
                                            <svg
                                                className="h-4 w-4 text-blue-600 dark:text-blue-400"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                />
                                            </svg>
                                        </div>
                                        <h3 className="text-lg font-semibold">
                                            Profile Photos
                                        </h3>
                                    </div>

                                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                        <div>
                                            <Label htmlFor="avatar">
                                                Profile Picture{' '}
                                                <span className="text-red-600">
                                                    *
                                                </span>
                                            </Label>
                                            <div className="mt-2 flex items-center space-x-4">
                                                <img
                                                    className="h-16 w-16 rounded-full border-2 object-cover"
                                                    src={
                                                        avatarPreview ||
                                                        (user.avatar
                                                            ? `/storage/${user.avatar}`
                                                            : `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&color=7BC74D&background=EEEEEE&size=64`)
                                                    }
                                                    alt={user.name}
                                                />
                                                <Input
                                                    type="file"
                                                    id="avatar"
                                                    name="avatar"
                                                    accept="image/*"
                                                    onChange={
                                                        handleAvatarChange
                                                    }
                                                    required={!user.avatar}
                                                />
                                            </div>
                                            <InputError
                                                className="mt-2"
                                                message={errors.avatar}
                                            />
                                        </div>

                                        <div>
                                            <Label htmlFor="background_photo">
                                                Background Photo{' '}
                                                <span className="text-red-600">
                                                    *
                                                </span>
                                            </Label>
                                            <div className="mt-2">
                                                {(backgroundPreview ||
                                                    user.background_photo) && (
                                                    <div className="mb-3">
                                                        <img
                                                            className="h-32 w-full rounded-lg border object-cover"
                                                            src={
                                                                backgroundPreview ||
                                                                `/storage/${user.background_photo}`
                                                            }
                                                            alt="Background"
                                                        />
                                                    </div>
                                                )}
                                                <Input
                                                    type="file"
                                                    id="background_photo"
                                                    name="background_photo"
                                                    accept="image/*"
                                                    onChange={
                                                        handleBackgroundChange
                                                    }
                                                    required={
                                                        !user.background_photo
                                                    }
                                                />
                                                <p className="mt-1 text-sm text-muted-foreground">
                                                    Upload a background photo
                                                    for your profile (max 5MB)
                                                </p>
                                            </div>
                                            <InputError
                                                className="mt-2"
                                                message={errors.background_photo}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="rounded-xl border bg-card p-6 shadow-sm">
                                    <div className="mb-4 flex items-center">
                                        <div className="mr-3 flex h-8 w-8 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900">
                                            <svg
                                                className="h-4 w-4 text-green-600 dark:text-green-400"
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
                                        </div>
                                        <h3 className="text-lg font-semibold">
                                            Basic Information
                                        </h3>
                                    </div>

                                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                        <div>
                                            <Label htmlFor="name">Name</Label>
                                            <Input
                                                id="name"
                                                name="name"
                                                className="mt-1"
                                                defaultValue={user.name}
                                                required
                                                autoComplete="name"
                                            />
                                            <InputError
                                                className="mt-2"
                                                message={errors.name}
                                            />
                                        </div>

                                        <div>
                                            <Label htmlFor="username">
                                                Username{' '}
                                                <span className="text-red-600">
                                                    *
                                                </span>
                                            </Label>
                                            <div className="relative">
                                                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                                                    @
                                                </span>
                                                <Input
                                                    id="username"
                                                    name="username"
                                                    className="mt-1 pl-8"
                                                    defaultValue={user.username}
                                                    required
                                                    autoComplete="username"
                                                />
                                            </div>
                                            <InputError
                                                className="mt-2"
                                                message={errors.username}
                                            />
                                        </div>

                                        <div className="md:col-span-2">
                                            <Label htmlFor="bio">Bio</Label>
                                            <Textarea
                                                id="bio"
                                                name="bio"
                                                rows={3}
                                                className="mt-1"
                                                defaultValue={user.bio}
                                                placeholder="Tell us about yourself..."
                                            />
                                            <InputError
                                                className="mt-2"
                                                message={errors.bio}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="rounded-xl border bg-card p-6 shadow-sm">
                                    <div className="mb-4 flex items-center justify-between">
                                        <div className="flex items-center">
                                            <div className="mr-3 flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900">
                                                <svg
                                                    className="h-4 w-4 text-blue-600 dark:text-blue-400"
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
                                            </div>
                                            <h3 className="text-lg font-semibold">
                                                📘 Academic Information
                                            </h3>
                                        </div>
                                        <div className="flex items-center">
                                            <Label className="mr-2 text-sm text-muted-foreground">
                                                Public
                                            </Label>
                                            <Checkbox
                                                checked={
                                                    profileVisibility.academic_info
                                                }
                                                onCheckedChange={(checked) =>
                                                    setProfileVisibility({
                                                        ...profileVisibility,
                                                        academic_info:
                                                            checked as boolean,
                                                    })
                                                }
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                        {!isTeacherOrPending && (
                                            <div>
                                                <Label htmlFor="student_id">
                                                    Student ID{' '}
                                                    <span className="text-red-600">
                                                        *
                                                    </span>
                                                </Label>
                                                <Input
                                                    id="student_id"
                                                    name="student_id"
                                                    className="mt-1"
                                                    defaultValue={
                                                        user.student_id
                                                    }
                                                    required
                                                />
                                                <InputError
                                                    className="mt-2"
                                                    message={errors.student_id}
                                                />
                                            </div>
                                        )}

                                        <div>
                                            <Label htmlFor="school_id">
                                                School{' '}
                                                <span className="text-red-600">
                                                    *
                                                </span>
                                            </Label>
                                            <select
                                                id="school_id"
                                                name="school_id"
                                                className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                                defaultValue={user.school_id}
                                                onChange={(e) =>
                                                    loadCampuses(e.target.value)
                                                }
                                                required
                                            >
                                                <option value="">
                                                    Select School
                                                </option>
                                                {schools.map((school) => (
                                                    <option
                                                        key={school.id}
                                                        value={school.id}
                                                    >
                                                        {school.name}
                                                    </option>
                                                ))}
                                            </select>
                                            <InputError
                                                className="mt-2"
                                                message={errors.school_id}
                                            />
                                        </div>

                                        <div>
                                            <Label htmlFor="campus_id">
                                                Campus{' '}
                                                <span className="text-red-600">
                                                    *
                                                </span>
                                            </Label>
                                            <select
                                                id="campus_id"
                                                name="campus_id"
                                                className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                                defaultValue={user.campus_id}
                                                required
                                            >
                                                <option value="">
                                                    Select Campus
                                                </option>
                                                {campuses.map((campus) => (
                                                    <option
                                                        key={campus.id}
                                                        value={campus.id}
                                                    >
                                                        {campus.name}
                                                    </option>
                                                ))}
                                            </select>
                                            <InputError
                                                className="mt-2"
                                                message={errors.campus_id}
                                            />
                                        </div>

                                        {!isTeacherOrPending && (
                                            <>
                                                <div>
                                                    <Label htmlFor="course_program">
                                                        Course / Program{' '}
                                                        <span className="text-red-600">
                                                            *
                                                        </span>
                                                    </Label>
                                                    <Input
                                                        id="course_program"
                                                        name="course_program"
                                                        className="mt-1"
                                                        defaultValue={
                                                            user.course_program
                                                        }
                                                        placeholder="e.g., Bachelor of Science in Computer Science"
                                                        required
                                                    />
                                                    <InputError
                                                        className="mt-2"
                                                        message={
                                                            errors.course_program
                                                        }
                                                    />
                                                </div>

                                                <div>
                                                    <Label htmlFor="year_level">
                                                        Year Level{' '}
                                                        <span className="text-red-600">
                                                            *
                                                        </span>
                                                    </Label>
                                                    <select
                                                        id="year_level"
                                                        name="year_level"
                                                        className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                                        defaultValue={
                                                            user.year_level
                                                        }
                                                        required
                                                    >
                                                        <option value="">
                                                            Select Year Level
                                                        </option>
                                                        <option value="1st Year">
                                                            1st Year
                                                        </option>
                                                        <option value="2nd Year">
                                                            2nd Year
                                                        </option>
                                                        <option value="3rd Year">
                                                            3rd Year
                                                        </option>
                                                        <option value="4th Year">
                                                            4th Year
                                                        </option>
                                                        <option value="5th Year">
                                                            5th Year
                                                        </option>
                                                        <option value="Graduate">
                                                            Graduate
                                                        </option>
                                                    </select>
                                                    <InputError
                                                        className="mt-2"
                                                        message={
                                                            errors.year_level
                                                        }
                                                    />
                                                </div>

                                                <div>
                                                    <Label htmlFor="section">
                                                        Section{' '}
                                                        <span className="text-red-600">
                                                            *
                                                        </span>
                                                    </Label>
                                                    <Input
                                                        id="section"
                                                        name="section"
                                                        className="mt-1"
                                                        defaultValue={
                                                            user.section
                                                        }
                                                        placeholder="e.g., A, B, 3A, 2B"
                                                        maxLength={10}
                                                        required
                                                    />
                                                    <InputError
                                                        className="mt-2"
                                                        message={errors.section}
                                                    />
                                                </div>

                                                <div>
                                                    <Label htmlFor="enrollment_status">
                                                        Enrollment Status{' '}
                                                        <span className="text-red-600">
                                                            *
                                                        </span>
                                                    </Label>
                                                    <select
                                                        id="enrollment_status"
                                                        name="enrollment_status"
                                                        className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                                        defaultValue={
                                                            user.enrollment_status
                                                        }
                                                        required
                                                    >
                                                        <option value="">
                                                            Select Status
                                                        </option>
                                                        <option value="active">
                                                            Active
                                                        </option>
                                                        <option value="loa">
                                                            Leave of Absence
                                                            (LOA)
                                                        </option>
                                                        <option value="graduated">
                                                            Graduated
                                                        </option>
                                                    </select>
                                                    <InputError
                                                        className="mt-2"
                                                        message={
                                                            errors.enrollment_status
                                                        }
                                                    />
                                                </div>
                                            </>
                                        )}

                                        <div>
                                            <Label htmlFor="college_department">
                                                {isTeacherOrPending
                                                    ? 'Department'
                                                    : 'College / Department'}{' '}
                                                <span className="text-red-600">
                                                    *
                                                </span>
                                            </Label>
                                            <Input
                                                id="college_department"
                                                name="college_department"
                                                className="mt-1"
                                                defaultValue={
                                                    user.college_department
                                                }
                                                placeholder={
                                                    isTeacherOrPending
                                                        ? 'e.g., Computer Science Department'
                                                        : 'e.g., College of Computer Studies'
                                                }
                                                required
                                            />
                                            <InputError
                                                className="mt-2"
                                                message={
                                                    errors.college_department
                                                }
                                            />
                                        </div>

                                        {isTeacherOrPending && (
                                            <div>
                                                <Label htmlFor="faculty_id">
                                                    Faculty / Employee ID{' '}
                                                    <span className="text-red-600">
                                                        *
                                                    </span>
                                                </Label>
                                                <Input
                                                    id="faculty_id"
                                                    name="faculty_id"
                                                    className="mt-1"
                                                    defaultValue={
                                                        user.faculty_id
                                                    }
                                                    placeholder="Enter your faculty or employee ID"
                                                    required
                                                />
                                                <InputError
                                                    className="mt-2"
                                                    message={errors.faculty_id}
                                                />
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Your official
                                                    faculty/employee
                                                    identification number
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="rounded-xl border bg-card p-6 shadow-sm">
                                    <div className="mb-4 flex items-center justify-between">
                                        <div className="flex items-center">
                                            <div className="mr-3 flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900">
                                                <svg
                                                    className="h-4 w-4 text-purple-600 dark:text-purple-400"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                                                    />
                                                </svg>
                                            </div>
                                            <h3 className="text-lg font-semibold">
                                                🧍‍♂️ Personal Information
                                            </h3>
                                        </div>
                                        <div className="flex items-center">
                                            <Label className="mr-2 text-sm text-muted-foreground">
                                                Public
                                            </Label>
                                            <Checkbox
                                                checked={
                                                    profileVisibility.personal_info
                                                }
                                                onCheckedChange={(checked) =>
                                                    setProfileVisibility({
                                                        ...profileVisibility,
                                                        personal_info:
                                                            checked as boolean,
                                                    })
                                                }
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                        <div>
                                            <Label htmlFor="contact_number">
                                                Contact Number
                                            </Label>
                                            <Input
                                                id="contact_number"
                                                name="contact_number"
                                                type="tel"
                                                className="mt-1"
                                                defaultValue={
                                                    user.contact_number
                                                }
                                                placeholder="+63 912 345 6789"
                                            />
                                            <InputError
                                                className="mt-2"
                                                message={errors.contact_number}
                                            />
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Optional - Your contact number
                                                for networking
                                            </p>
                                        </div>

                                        <div>
                                            <Label htmlFor="birthdate">
                                                Birthdate
                                            </Label>
                                            <Input
                                                id="birthdate"
                                                name="birthdate"
                                                type="date"
                                                className="mt-1"
                                                defaultValue={
                                                    user.birthdate
                                                        ? new Date(
                                                              user.birthdate,
                                                          )
                                                              .toISOString()
                                                              .split('T')[0]
                                                        : ''
                                                }
                                            />
                                            <InputError
                                                className="mt-2"
                                                message={errors.birthdate}
                                            />
                                        </div>

                                        <div className="md:col-span-2">
                                            <Label htmlFor="address">
                                                Address
                                            </Label>
                                            <Textarea
                                                id="address"
                                                name="address"
                                                rows={2}
                                                className="mt-1"
                                                defaultValue={user.address}
                                                placeholder="Your address (optional)"
                                            />
                                            <InputError
                                                className="mt-2"
                                                message={errors.address}
                                            />
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Optional - Your current address
                                            </p>
                                        </div>

                                        <div className="md:col-span-2">
                                            <Label htmlFor="phone">
                                                Phone Number (Legacy)
                                            </Label>
                                            <Input
                                                id="phone"
                                                name="phone"
                                                type="tel"
                                                className="mt-1"
                                                defaultValue={user.phone}
                                            />
                                            <InputError
                                                className="mt-2"
                                                message={errors.phone}
                                            />
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                This field will be migrated to
                                                Contact Number above
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="rounded-xl border bg-card p-6 shadow-sm">
                                    <div className="mb-4 flex items-center justify-between">
                                        <div className="flex items-center">
                                            <div className="mr-3 flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-900">
                                                <svg
                                                    className="h-4 w-4 text-indigo-600 dark:text-indigo-400"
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
                                            </div>
                                            <h3 className="text-lg font-semibold">
                                                🧠 Platform-Specific Info
                                            </h3>
                                        </div>
                                        <div className="flex items-center">
                                            <Label className="mr-2 text-sm text-muted-foreground">
                                                Public
                                            </Label>
                                            <Checkbox
                                                checked={
                                                    profileVisibility.skills_interests
                                                }
                                                onCheckedChange={(checked) =>
                                                    setProfileVisibility({
                                                        ...profileVisibility,
                                                        skills_interests:
                                                            checked as boolean,
                                                    })
                                                }
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <Label htmlFor="skillsInput">
                                            Skills / Interests
                                        </Label>
                                        <div className="mt-2">
                                            <div className="mb-3 flex flex-wrap gap-2">
                                                {skills.map((skill, index) => (
                                                    <span
                                                        key={index}
                                                        className="inline-flex items-center rounded-full border border-custom-green/20 bg-custom-green/10 px-3 py-1 text-sm text-custom-green dark:border-custom-green/30 dark:bg-custom-green/20"
                                                    >
                                                        <span>{skill}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                removeSkill(
                                                                    index,
                                                                )
                                                            }
                                                            className="ml-2 text-custom-green hover:text-red-500"
                                                        >
                                                            <svg
                                                                className="h-3 w-3"
                                                                fill="none"
                                                                stroke="currentColor"
                                                                viewBox="0 0 24 24"
                                                            >
                                                                <path
                                                                    strokeLinecap="round"
                                                                    strokeLinejoin="round"
                                                                    strokeWidth={
                                                                        2
                                                                    }
                                                                    d="M6 18L18 6M6 6l12 12"
                                                                />
                                                            </svg>
                                                        </button>
                                                    </span>
                                                ))}
                                            </div>
                                            <div className="flex gap-2">
                                                <Input
                                                    id="skillsInput"
                                                    value={skillInput}
                                                    onChange={(e) =>
                                                        setSkillInput(
                                                            e.target.value,
                                                        )
                                                    }
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            e.preventDefault();
                                                            addSkill();
                                                        }
                                                    }}
                                                    className="flex-1"
                                                    placeholder="Add a skill or interest (e.g., Programming, Photography, Music)"
                                                />
                                                <Button
                                                    type="button"
                                                    onClick={addSkill}
                                                >
                                                    Add
                                                </Button>
                                            </div>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Press Enter or click Add to
                                                include skills and interests
                                            </p>
                                        </div>
                                        <InputError
                                            className="mt-2"
                                            message={errors.skills_interests}
                                        />
                                    </div>
                                </div>

                                <div className="rounded-xl border bg-card p-6 shadow-sm">
                                    <div className="mb-4 flex items-center">
                                        <div className="mr-3 flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-100 dark:bg-cyan-900">
                                            <svg
                                                className="h-4 w-4 text-cyan-600 dark:text-cyan-400"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9v-9m0-9v9"
                                                />
                                            </svg>
                                        </div>
                                        <h3 className="text-lg font-semibold">
                                            🌐 Optional Additions
                                        </h3>
                                    </div>

                                    <div className="mb-6">
                                        <div className="mb-3 flex items-center justify-between">
                                            <Label>Social Links</Label>
                                            <div className="flex items-center">
                                                <Label className="mr-2 text-sm text-muted-foreground">
                                                    Public
                                                </Label>
                                                <Checkbox
                                                    checked={
                                                        profileVisibility.social_links
                                                    }
                                                    onCheckedChange={(
                                                        checked,
                                                    ) =>
                                                        setProfileVisibility({
                                                            ...profileVisibility,
                                                            social_links:
                                                                checked as boolean,
                                                        })
                                                    }
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-3">
                                            {socialLinks.map((link, index) => (
                                                <div
                                                    key={index}
                                                    className="flex items-start gap-3"
                                                >
                                                    <select
                                                        value={link.platform}
                                                        onChange={(e) =>
                                                            updateSocialLink(
                                                                index,
                                                                'platform',
                                                                e.target.value,
                                                            )
                                                        }
                                                        className="w-1/3 rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                                    >
                                                        <option value="">
                                                            Select Platform
                                                        </option>
                                                        <option value="LinkedIn">
                                                            LinkedIn
                                                        </option>
                                                        <option value="Facebook">
                                                            Facebook
                                                        </option>
                                                        <option value="Twitter">
                                                            Twitter
                                                        </option>
                                                        <option value="Instagram">
                                                            Instagram
                                                        </option>
                                                        <option value="GitHub">
                                                            GitHub
                                                        </option>
                                                        <option value="Portfolio">
                                                            Portfolio
                                                        </option>
                                                        <option value="Other">
                                                            Other
                                                        </option>
                                                    </select>
                                                    <Input
                                                        type="url"
                                                        value={link.url}
                                                        onChange={(e) =>
                                                            updateSocialLink(
                                                                index,
                                                                'url',
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder="https://..."
                                                        className="flex-1"
                                                    />
                                                    <Button
                                                        type="button"
                                                        onClick={() =>
                                                            removeSocialLink(
                                                                index,
                                                            )
                                                        }
                                                        variant="ghost"
                                                        className="text-red-600 hover:text-red-800"
                                                    >
                                                        <svg
                                                            className="h-4 w-4"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={2}
                                                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                                            />
                                                        </svg>
                                                    </Button>
                                                </div>
                                            ))}
                                            <button
                                                type="button"
                                                onClick={addSocialLink}
                                                className="w-full rounded-md border-2 border-dashed py-2 text-muted-foreground transition-colors hover:border-custom-green hover:text-custom-green"
                                            >
                                                <svg
                                                    className="mr-2 inline h-4 w-4"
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
                                                Add Social Link
                                            </button>
                                        </div>
                                        <InputError
                                            className="mt-2"
                                            message={errors.social_links}
                                        />
                                    </div>

                                    <div>
                                        <div className="mb-3 flex items-center justify-between">
                                            <Label>Achievements</Label>
                                            <div className="flex items-center">
                                                <Label className="mr-2 text-sm text-muted-foreground">
                                                    Public
                                                </Label>
                                                <Checkbox
                                                    checked={
                                                        profileVisibility.achievements
                                                    }
                                                    onCheckedChange={(
                                                        checked,
                                                    ) =>
                                                        setProfileVisibility({
                                                            ...profileVisibility,
                                                            achievements:
                                                                checked as boolean,
                                                        })
                                                    }
                                                />
                                            </div>
                                        </div>
                                        <div className="mt-2">
                                            <div className="mb-3 flex flex-wrap gap-2">
                                                {achievements.map(
                                                    (achievement, index) => (
                                                        <span
                                                            key={index}
                                                            className="inline-flex items-center rounded-full border border-yellow-200 bg-yellow-100 px-3 py-1 text-sm text-yellow-800 dark:border-yellow-700/50 dark:bg-yellow-900/30 dark:text-yellow-400"
                                                        >
                                                            <span>
                                                                {achievement}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    removeAchievement(
                                                                        index,
                                                                    )
                                                                }
                                                                className="ml-2 text-yellow-600 hover:text-red-500 dark:text-yellow-500"
                                                            >
                                                                <svg
                                                                    className="h-3 w-3"
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    viewBox="0 0 24 24"
                                                                >
                                                                    <path
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                        strokeWidth={
                                                                            2
                                                                        }
                                                                        d="M6 18L18 6M6 6l12 12"
                                                                    />
                                                                </svg>
                                                            </button>
                                                        </span>
                                                    ),
                                                )}
                                            </div>
                                            <div className="flex gap-2">
                                                <Input
                                                    value={achievementInput}
                                                    onChange={(e) =>
                                                        setAchievementInput(
                                                            e.target.value,
                                                        )
                                                    }
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            e.preventDefault();
                                                            addAchievement();
                                                        }
                                                    }}
                                                    className="flex-1"
                                                    placeholder="Add an achievement (e.g., Dean's List, Contest Winner, Certification)"
                                                />
                                                <Button
                                                    type="button"
                                                    onClick={addAchievement}
                                                    className="bg-yellow-500 hover:bg-yellow-600 dark:bg-yellow-600 dark:hover:bg-yellow-700"
                                                >
                                                    Add
                                                </Button>
                                            </div>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Press Enter or click Add to
                                                include achievements and
                                                certifications
                                            </p>
                                        </div>
                                        <InputError
                                            className="mt-2"
                                            message={errors.achievements}
                                        />
                                    </div>
                                </div>

                                <div className="rounded-xl border bg-card p-6 shadow-sm">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h4 className="text-lg font-medium">
                                                Save Changes
                                            </h4>
                                            <p className="text-sm text-muted-foreground">
                                                Your profile information will be
                                                updated immediately.
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            {recentlySuccessful && (
                                                <Transition
                                                    show={recentlySuccessful}
                                                    enter="transition ease-in-out"
                                                    enterFrom="opacity-0"
                                                    leave="transition ease-in-out"
                                                    leaveTo="opacity-0"
                                                >
                                                    <p className="rounded-md bg-green-50 px-3 py-1 text-sm text-green-600 dark:bg-green-900/20 dark:text-green-400">
                                                        Profile updated
                                                        successfully!
                                                    </p>
                                                </Transition>
                                            )}
                                            <Button
                                                disabled={processing}
                                                size="lg"
                                            >
                                                <svg
                                                    className="mr-2 h-4 w-4"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M5 13l4 4L19 7"
                                                    />
                                                </svg>
                                                Save Profile
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </Form>
                </div>

                <DeleteUser />
            </SettingsLayout>
        </AppLayout>
    );
}
