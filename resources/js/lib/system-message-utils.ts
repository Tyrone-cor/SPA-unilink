import { type ChatMessage } from '@/types/chat';

/**
 * Personalize system messages based on the current user's perspective:
 * - "You" when the current user is the actor
 * - "you" when the current user is the target
 * - "Name" for other users
 */
export function personalizeSystemMessage(
    message: ChatMessage,
    currentUserId: number,
): string {
    if (message.type !== 'system' || !message.metadata) {
        return message.content || '';
    }

    const metadata = message.metadata as Record<string, unknown>;
    const action = metadata.action as string | undefined;

    // Get common metadata fields
    const actorId = metadata.actor_id as number | undefined;
    const actorName = metadata.actor_name as string | undefined;
    const addedById = metadata.added_by_id as number | undefined;
    const addedByName = metadata.added_by_name as string | undefined;

    // Determine if current user is the actor
    const isCurrentUserActor =
        actorId === currentUserId || addedById === currentUserId;
    const actorDisplayName = isCurrentUserActor
        ? 'You'
        : actorName || addedByName || 'Someone';

    switch (action) {
        case 'added_to_group': {
            const addedUserIds = metadata.added_user_ids as
                | number[]
                | undefined;
            const addedUserNames = metadata.added_user_names as
                | string[]
                | undefined;

            if (!addedUserIds || !addedUserNames) {
                return message.content || '';
            }

            // Build list of added users with personalization
            const personalizedNames = addedUserNames.map((name, index) =>
                addedUserIds[index] === currentUserId ? 'you' : name,
            );
            const namesString = personalizedNames.join(', ');

            return `${actorDisplayName} added ${namesString} to the group`;
        }

        case 'removed_from_group': {
            const removedUserId = metadata.removed_user_id as
                | number
                | undefined;
            const removedUserName = metadata.removed_user_name as
                | string
                | undefined;

            if (!removedUserId || !removedUserName) {
                return message.content || '';
            }

            const targetDisplayName =
                removedUserId === currentUserId ? 'you' : removedUserName;

            return `${actorDisplayName} removed ${targetDisplayName} from the group`;
        }

        case 'left_group': {
            return `${actorDisplayName} left the group`;
        }

        case 'made_admin': {
            const targetUserId = metadata.target_user_id as number | undefined;
            const targetUserName = metadata.target_user_name as
                | string
                | undefined;

            if (!targetUserId || !targetUserName) {
                return message.content || '';
            }

            const targetDisplayName =
                targetUserId === currentUserId ? 'you' : targetUserName;

            return `${actorDisplayName} made ${targetDisplayName} an admin`;
        }

        case 'removed_admin': {
            const targetUserId = metadata.target_user_id as number | undefined;
            const targetUserName = metadata.target_user_name as
                | string
                | undefined;

            if (!targetUserId || !targetUserName) {
                return message.content || '';
            }

            const targetDisplayName =
                targetUserId === currentUserId ? 'you' : targetUserName;

            return `${actorDisplayName} removed ${targetDisplayName} as admin`;
        }

        case 'group_updated': {
            const fields = metadata.fields as string[] | undefined;
            const field = metadata.field as string | undefined;

            // Handle multiple fields
            if (fields && fields.length > 1) {
                const fieldNames = fields.map((f) => {
                    if (f === 'name') return 'group name';
                    if (f === 'description') return 'group description';
                    if (f === 'avatar') return 'group photo';
                    return f;
                });
                return `${actorDisplayName} updated the ${fieldNames.join(' and ')}`;
            }

            // Handle single field
            const singleField = field || (fields && fields[0]);
            if (singleField === 'name') {
                return `${actorDisplayName} updated the group name`;
            } else if (singleField === 'description') {
                return `${actorDisplayName} updated the group description`;
            } else if (singleField === 'avatar') {
                return `${actorDisplayName} changed the group photo`;
            }

            return `${actorDisplayName} updated the group`;
        }

        default:
            // For messages without recognized actions, try basic personalization
            if (message.content && actorName && currentUserId === actorId) {
                // Replace actor's name at the start with "You"
                return message.content.replace(
                    new RegExp(`^${escapeRegExp(actorName)}`),
                    'You',
                );
            }
            return message.content || '';
    }
}

/**
 * Helper to escape special regex characters
 */
function escapeRegExp(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Get a short preview of a personalized system message for the sidebar
 */
export function getSystemMessagePreview(
    message: ChatMessage,
    currentUserId: number,
): string {
    const personalized = personalizeSystemMessage(message, currentUserId);

    // Truncate if too long
    if (personalized.length > 50) {
        return personalized.slice(0, 47) + '...';
    }

    return personalized;
}
