<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class ReauthenticateController extends Controller
{
    public function show(): Response
    {
        return Inertia::render('admin/Reauthenticate');
    }

    public function store(Request $request): HttpResponse
    {
        $request->validate([
            'password' => ['required', 'string'],
        ]);

        if (! Hash::check($request->password, $request->user()->password)) {
            return back()->withErrors([
                'password' => 'The provided password is incorrect.',
            ]);
        }

        $request->session()->put('auth.admin_password_confirmed_at', time());

        return redirect()->intended(route('admin.dashboard'));
    }
}
