<?php

namespace App\Http\Controllers;

use App\Http\Requests\ConfirmUsernameRequest;
use App\Services\UsernameService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class UsernameController extends Controller
{
    public function __construct(protected UsernameService $usernameService) {}

    /**
     * Check if a username is available.
     */
    public function check(Request $request): JsonResponse
    {
        $username = $request->input('username', '');
        $excludeUserId = $request->user()?->id;

        $validation = $this->usernameService->validate($username, $excludeUserId);

        return response()->json([
            'available' => $validation['valid'],
            'errors' => $validation['errors'],
        ]);
    }

    /**
     * Confirm the user's username.
     */
    public function confirm(ConfirmUsernameRequest $request): RedirectResponse
    {
        $user = $request->user();
        $username = $request->validated('username');

        $user->update(['username' => $username]);
        $user->confirmUsername();

        return redirect()->back()->with('success', 'Username confirmed successfully!');
    }

    /**
     * Get suggestions for available usernames based on a name.
     */
    public function suggestions(Request $request): JsonResponse
    {
        $name = $request->input('name', $request->user()?->name ?? '');
        $suggestions = [];

        // Generate base username
        $baseUsername = $this->usernameService->normalizeToUsername($name);

        // Add variations
        $variations = [
            $baseUsername,
            str_replace('.', '_', $baseUsername),
            str_replace('.', '', $baseUsername),
        ];

        foreach ($variations as $variation) {
            if (strlen($variation) >= 3) {
                $username = $variation;
                $counter = 1;

                // Find available variations
                while (count($suggestions) < 5) {
                    $testUsername = $counter === 1 ? $username : $username.$counter;

                    if (! $this->usernameService->isReserved($testUsername) &&
                        ! $this->usernameService->exists($testUsername, $request->user()?->id)) {
                        if (! in_array($testUsername, $suggestions, true)) {
                            $suggestions[] = $testUsername;
                        }
                    }

                    $counter++;

                    if ($counter > 10) {
                        break;
                    }
                }
            }
        }

        return response()->json([
            'suggestions' => array_slice(array_unique($suggestions), 0, 5),
        ]);
    }
}
