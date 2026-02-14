import AdminLayout from '@/layouts/admin/admin-layout';
import type { AdminUser, AdminRole } from '@/types/admin';
import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import { type FormEvent } from 'react';

interface UserEditProps {
    user: AdminUser;
    availableRoles: AdminRole[];
}

export default function UserEdit({ user, availableRoles }: UserEditProps) {
    const { data, setData, put, processing, errors } = useForm({
        name: user.name,
        email: user.email,
        username: user.username ?? '',
        role: user.role,
        bio: user.bio ?? '',
        college_department: user.college_department ?? '',
        course_program: user.course_program ?? '',
        enrollment_status: user.enrollment_status ?? '',
        student_id: user.student_id ?? '',
        roles: user.roles?.map((r) => r.id) ?? ([] as number[]),
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        put(`/admin/users/${user.id}`);
    };

    return (
        <AdminLayout title="Edit User">
            <div className="space-y-6">
                {/* Back */}
                <Link
                    href={`/admin/users/${user.id}`}
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to User
                </Link>

                <form onSubmit={submit} className="space-y-6">
                    {/* Basic Info */}
                    <Section title="Basic Information">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Field
                                label="Full Name"
                                error={errors.name}
                            >
                                <input
                                    type="text"
                                    value={data.name}
                                    onChange={(e) =>
                                        setData('name', e.target.value)
                                    }
                                    className="form-input"
                                />
                            </Field>
                            <Field
                                label="Email"
                                error={errors.email}
                            >
                                <input
                                    type="email"
                                    value={data.email}
                                    onChange={(e) =>
                                        setData('email', e.target.value)
                                    }
                                    className="form-input"
                                />
                            </Field>
                            <Field
                                label="Username"
                                error={errors.username}
                            >
                                <input
                                    type="text"
                                    value={data.username}
                                    onChange={(e) =>
                                        setData('username', e.target.value)
                                    }
                                    className="form-input"
                                />
                            </Field>
                            <Field
                                label="System Role"
                                error={errors.role}
                            >
                                <select
                                    value={data.role}
                                    onChange={(e) =>
                                        setData('role', e.target.value)
                                    }
                                    className="form-input"
                                >
                                    <option value="student">Student</option>
                                    <option value="faculty">Faculty</option>
                                    <option value="admin">Admin</option>
                                </select>
                            </Field>
                        </div>
                        <Field label="Bio" error={errors.bio}>
                            <textarea
                                value={data.bio}
                                onChange={(e) =>
                                    setData('bio', e.target.value)
                                }
                                rows={3}
                                className="form-input"
                            />
                        </Field>
                    </Section>

                    {/* Academic Info */}
                    <Section title="Academic Information">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Field
                                label="Student ID"
                                error={errors.student_id}
                            >
                                <input
                                    type="text"
                                    value={data.student_id}
                                    onChange={(e) =>
                                        setData('student_id', e.target.value)
                                    }
                                    className="form-input"
                                />
                            </Field>
                            <Field
                                label="Department"
                                error={errors.college_department}
                            >
                                <input
                                    type="text"
                                    value={data.college_department}
                                    onChange={(e) =>
                                        setData(
                                            'college_department',
                                            e.target.value,
                                        )
                                    }
                                    className="form-input"
                                />
                            </Field>
                            <Field
                                label="Course/Program"
                                error={errors.course_program}
                            >
                                <input
                                    type="text"
                                    value={data.course_program}
                                    onChange={(e) =>
                                        setData(
                                            'course_program',
                                            e.target.value,
                                        )
                                    }
                                    className="form-input"
                                />
                            </Field>
                            <Field
                                label="Enrollment Status"
                                error={errors.enrollment_status}
                            >
                                <select
                                    value={data.enrollment_status}
                                    onChange={(e) =>
                                        setData(
                                            'enrollment_status',
                                            e.target.value,
                                        )
                                    }
                                    className="form-input"
                                >
                                    <option value="">— Select —</option>
                                    <option value="enrolled">Enrolled</option>
                                    <option value="graduated">Graduated</option>
                                    <option value="dropped">Dropped</option>
                                    <option value="on_leave">On Leave</option>
                                </select>
                            </Field>
                        </div>
                    </Section>

                    {/* RBAC Roles */}
                    {availableRoles.length > 0 && (
                        <Section title="RBAC Roles">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                {availableRoles.map((role) => (
                                    <label
                                        key={role.id}
                                        className="flex cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2.5 transition-colors hover:bg-accent/50 has-[:checked]:border-primary/50 has-[:checked]:bg-primary/5"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={data.roles.includes(
                                                role.id,
                                            )}
                                            onChange={(e) => {
                                                const next = e.target.checked
                                                    ? [...data.roles, role.id]
                                                    : data.roles.filter(
                                                          (id) =>
                                                              id !== role.id,
                                                      );
                                                setData('roles', next);
                                            }}
                                            className="sr-only"
                                        />
                                        <div
                                            className="h-3 w-3 rounded-full"
                                            style={{
                                                backgroundColor: role.color,
                                            }}
                                        />
                                        <div>
                                            <p className="text-sm font-medium text-foreground">
                                                {role.name}
                                            </p>
                                            {role.description && (
                                                <p className="text-xs text-muted-foreground">
                                                    {role.description}
                                                </p>
                                            )}
                                        </div>
                                        <div className="ml-auto">
                                            <div
                                                className={`h-4 w-4 rounded border ${
                                                    data.roles.includes(
                                                        role.id,
                                                    )
                                                        ? 'border-primary bg-primary'
                                                        : 'border-border'
                                                } flex items-center justify-center`}
                                            >
                                                {data.roles.includes(
                                                    role.id,
                                                ) && (
                                                    <svg
                                                        className="h-3 w-3 text-white"
                                                        fill="none"
                                                        viewBox="0 0 24 24"
                                                        stroke="currentColor"
                                                        strokeWidth={3}
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            d="M5 13l4 4L19 7"
                                                        />
                                                    </svg>
                                                )}
                                            </div>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </Section>
                    )}

                    {/* Submit */}
                    <div className="flex justify-end border-t border-border pt-4">
                        <button
                            type="submit"
                            disabled={processing}
                            className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
                        >
                            <Save className="h-4 w-4" />
                            {processing ? 'Saving…' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}

function Section({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}) {
    return (
        <div className="space-y-4 rounded-xl border border-border bg-card p-6">
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            {children}
        </div>
    );
}

function Field({
    label,
    error,
    children,
}: {
    label: string;
    error?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="space-y-1.5">
            <label className="block text-sm font-medium text-foreground">
                {label}
            </label>
            <div className="[&_.form-input]:w-full [&_.form-input]:rounded-lg [&_.form-input]:border [&_.form-input]:border-border [&_.form-input]:bg-background [&_.form-input]:px-3 [&_.form-input]:py-2 [&_.form-input]:text-sm [&_.form-input]:text-foreground [&_.form-input]:outline-none [&_.form-input]:transition-colors [&_.form-input]:focus:border-primary [&_.form-input]:focus:ring-1 [&_.form-input]:focus:ring-primary/30">
                {children}
            </div>
            {error && (
                <p className="text-xs text-destructive">{error}</p>
            )}
        </div>
    );
}
