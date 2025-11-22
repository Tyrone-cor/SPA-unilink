<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class QrCodeController extends Controller
{
    /**
     * Display QR code for authenticated user
     */
    public function show()
    {
        $user = auth()->user();

        // Check if profile is complete
        if (! $user->isProfileComplete()) {
            return redirect()->route('profile.edit')
                ->with('error', 'Please complete your profile before generating a QR code.');
        }

        // Generate QR code if it doesn't exist
        if (! $user->hasQrCode()) {
            $user->generateQrCode();
        }

        return view('profile.qr-code', compact('user'));
    }

    /**
     * Download QR code
     */
    public function download()
    {
        $user = auth()->user();

        if (! $user->hasQrCode()) {
            return redirect()->route('profile.qr-code')
                ->with('error', 'QR code not found. Please generate one first.');
        }

        $path = $user->getQrCodePath();
        $filename = 'qr_code_' . $user->username . '.png';

        // Resolve to absolute storage path
        $fullPath = storage_path('app/public/' . $path);

        if (! file_exists($fullPath)) {
            return redirect()->route('profile.qr-code')
                ->with('error', 'QR code file missing on disk. Please regenerate.');
        }

        return response()->download($fullPath, $filename, [
            'Content-Type' => 'image/png',
        ]);
    }

    /**
     * Display user basic information from QR code scan
     */
    public function userInfo(User $user)
    {
        // Eager load relationships to avoid N+1 queries
        $user->load(['school', 'campusRelation']);
        
        // Check if user profile is complete
        if (! $user->isProfileComplete()) {
            abort(404, 'User profile not found or incomplete.');
        }

        // Get user's required fields based on role
        $basicInfo = $this->getUserBasicInfo($user);

        return view('profile.qr-info', compact('user', 'basicInfo'));
    }

    /**
     * Generate QR code (POST) for authenticated user
     */
    public function generate(Request $request)
    {
        $user = $request->user();

        if (! $user->isProfileComplete()) {
            return back()->with('error', 'Please complete your profile before generating a QR code.');
        }

        if ($user->generateQrCode()) {
            return back()->with('success', 'QR code generated successfully!');
        }

        return back()->with('error', 'Failed to generate QR code. Please try again.');
    }

    /**
     * Get user's basic information (required fields only)
     * 
     * @param User $user
     * @return array
     */
    private function getUserBasicInfo(User $user): array
    {
        $info = [
            'Name' => $user->name,
            'Email' => $user->email,
            'Username' => $user->username,
        ];

        // Add role-specific required fields
        if ($user->isTeacherOrPending()) {
            if ($user->faculty_id) {
                $info['Faculty ID'] = $user->faculty_id;
            }
            if ($user->school_id && $user->school) {
                $info['School'] = $user->school->name;
            }
            if ($user->campus_id && $user->campusRelation) {
                $info['Campus'] = $user->campusRelation->name;
            } elseif ($user->campus) {
                $info['Campus'] = $user->campus;
            }
            if ($user->college_department) {
                $info['Department'] = $user->college_department;
            }
        } else {
            if ($user->student_id) {
                $info['Student ID'] = $user->student_id;
            }
            if ($user->school_id && $user->school) {
                $info['School'] = $user->school->name;
            }
            if ($user->campus_id && $user->campusRelation) {
                $info['Campus'] = $user->campusRelation->name;
            } elseif ($user->campus) {
                $info['Campus'] = $user->campus;
            }
            if ($user->course_program) {
                $info['Program'] = $user->course_program;
            }
            if ($user->year_level) {
                $info['Year Level'] = $user->year_level;
            }
            if ($user->section) {
                $info['Section'] = $user->section;
            }
            if ($user->enrollment_status) {
                $info['Status'] = ucfirst($user->enrollment_status);
            }
        }

        return $info;
    }
}
