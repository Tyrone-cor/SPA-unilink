<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use App\Services\Admin\AuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SystemSettingController extends Controller
{
    public function index(): Response
    {
        $settings = SystemSetting::orderBy('group')->orderBy('key')->get();

        $grouped = $settings->groupBy('group')->map(fn ($items) => $items->map(fn (SystemSetting $s) => [
            'id' => $s->id,
            'key' => $s->key,
            'value' => $s->value,
            'type' => $s->type,
            'group' => $s->group,
            'description' => $s->description,
            'is_public' => $s->is_public,
        ]));

        return Inertia::render('admin/Settings/Index', [
            'settings' => $grouped,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $request->validate([
            'settings' => ['required', 'array'],
            'settings.*.key' => ['required', 'string'],
            'settings.*.value' => ['nullable'],
        ]);

        foreach ($request->input('settings') as $item) {
            $setting = SystemSetting::where('key', $item['key'])->first();
            if ($setting) {
                $oldValue = $setting->value;
                $setting->update(['value' => $item['value']]);

                if ($oldValue !== $item['value']) {
                    AuditService::log(
                        'update',
                        "Updated setting: {$item['key']}",
                        SystemSetting::class,
                        $setting->id,
                        ['value' => $oldValue],
                        ['value' => $item['value']],
                    );
                }
            }
        }

        return back()->with('success', 'Settings saved successfully.');
    }
}
