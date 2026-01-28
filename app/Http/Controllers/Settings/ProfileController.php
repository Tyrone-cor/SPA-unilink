<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        $schools = \App\Models\School::active()->with('activeCampuses')->get();

        // Load user with relationships
        $user = $request->user()->load(['school', 'campusRelation']);

        return Inertia::render('settings/profile', [
            'user' => $user,
            'mustVerifyEmail' => $user instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
            'schools' => $schools,
            'campuses' => $user->school_id
                ? \App\Models\Campus::where('school_id', $user->school_id)->active()->get()
                : [],
        ]);
    }

    /**
     * Update the user's profile settings.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        // Handle avatar upload
        if ($request->hasFile('avatar')) {
            // Delete old avatar if exists
            if ($request->user()->avatar) {
                \Storage::disk('public')->delete($request->user()->avatar);
            }

            $avatarPath = $request->file('avatar')->store('avatars', 'public');
            $validated['avatar'] = $avatarPath;
        }

        // Handle background photo upload
        if ($request->hasFile('background_photo')) {
            // Delete old background photo if exists
            if ($request->user()->background_photo) {
                \Storage::disk('public')->delete($request->user()->background_photo);
            }

            $backgroundPath = $request->file('background_photo')->store('backgrounds', 'public');
            $validated['background_photo'] = $backgroundPath;
        }

        // Handle profile visibility settings
        if (isset($validated['profile_visibility'])) {
            $profileVisibility = [];
            foreach ($validated['profile_visibility'] as $key => $value) {
                $profileVisibility[$key] = (bool) $value;
            }
            $validated['profile_visibility'] = $profileVisibility;
        }

        // Ensure arrays are properly formatted
        if (isset($validated['skills_interests']) && is_array($validated['skills_interests'])) {
            $validated['skills_interests'] = array_filter($validated['skills_interests']);
        }

        if (isset($validated['achievements']) && is_array($validated['achievements'])) {
            $validated['achievements'] = array_filter($validated['achievements']);
        }

        if (isset($validated['social_links']) && is_array($validated['social_links'])) {
            $socialLinks = [];
            foreach ($validated['social_links'] as $link) {
                if (! empty($link['platform']) && ! empty($link['url'])) {
                    $socialLinks[] = $link;
                }
            }
            $validated['social_links'] = $socialLinks;
        }

        $request->user()->fill($validated);

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        // Automatically generate QR code if profile is now complete
        if ($request->user()->isProfileComplete()) {
            $request->user()->generateQrCode();
        }

        return to_route('profile.edit')->with('status', 'profile-updated');
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
