import { GroupCard } from '@/components/groups';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { Group } from '@/types/group';
import { Head, Link } from '@inertiajs/react';
import { Clock, Plus, Users } from 'lucide-react';

interface MyGroupsProps {
    myGroups: Group[];
    pendingGroups: Group[];
}

export default function MyGroups({ myGroups, pendingGroups }: MyGroupsProps) {
    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Groups', href: '/groups' },
                { title: 'My Groups', href: '/groups/my' },
            ]}
        >
            <Head title="My Groups" />

            <div className="space-y-6 p-4 px-2 sm:px-0 sm:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">
                            My Groups
                        </h1>
                        <p className="mt-1 text-muted-foreground">
                            Groups you're a member of
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button asChild variant="outline" size="sm">
                            <Link href="/groups">Browse Groups</Link>
                        </Button>
                        <Button asChild size="sm">
                            <Link href="/groups/create">
                                <Plus className="mr-1 h-4 w-4" />
                                Create Group
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Pending Groups */}
                {pendingGroups.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-lg">
                                <Clock className="h-5 w-5 text-yellow-500" />
                                Pending Requests ({pendingGroups.length})
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                                {pendingGroups.map((group) => (
                                    <GroupCard key={group.id} group={group} />
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* My Groups */}
                {myGroups.length > 0 ? (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {myGroups.map((group) => (
                            <GroupCard key={group.id} group={group} />
                        ))}
                    </div>
                ) : (
                    <div className="py-12 text-center">
                        <Users className="mx-auto h-12 w-12 text-muted-foreground" />
                        <h3 className="mt-4 text-lg font-semibold text-foreground">
                            You haven't joined any groups yet
                        </h3>
                        <p className="mt-2 text-muted-foreground">
                            Browse groups to find communities that interest you
                        </p>
                        <div className="mt-4 flex justify-center gap-2">
                            <Button asChild variant="outline">
                                <Link href="/groups">Browse Groups</Link>
                            </Button>
                            <Button asChild>
                                <Link href="/groups/create">
                                    <Plus className="mr-1 h-4 w-4" />
                                    Create Group
                                </Link>
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
