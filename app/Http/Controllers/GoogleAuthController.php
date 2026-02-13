<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;

class GoogleAuthController extends Controller
{
    /**
     * Redirect to Google OAuth page.
     */
    public function redirect(): RedirectResponse
    {
        return Socialite::driver('google')->redirect();
    }

    /**
     * Handle Google OAuth callback.
     */
    public function callback(): RedirectResponse
    {
        try {
            $googleUser = Socialite::driver('google')->user();

            // Check if user already exists by email
            $user = User::where('email', $googleUser->getEmail())->first();

            if ($user) {
                // User exists, log them in
                Auth::login($user);

                return redirect()->intended('/');
            }

            // Create new user with Google account information
            $user = User::create([
                'name' => $googleUser->getName(),
                'email' => $googleUser->getEmail(),
                'username' => $this->generateUniqueUsername($googleUser->getName()),
                'password' => Hash::make(Str::random(32)), // Random password since they use Google
                'email_verified_at' => now(), // Auto-verify email since Google verified it
                'google_id' => $googleUser->getId(),
            ]);

            Auth::login($user);

            return redirect()->intended('/');
        } catch (\Exception $e) {
            return redirect()->route('login')->with('error', 'Unable to login with Google. Please try again.');
        }
    }

    /**
     * Generate a unique username from the user's name.
     */
    private function generateUniqueUsername(string $name): string
    {
        // Convert name to lowercase, replace spaces with dots
        $baseUsername = Str::slug(strtolower($name), '.');

        // Check if username exists
        $username = $baseUsername;
        $counter = 1;

        while (User::where('username', $username)->exists()) {
            $username = $baseUsername.'.'.$counter;
            $counter++;
        }

        return $username;
    }
}
