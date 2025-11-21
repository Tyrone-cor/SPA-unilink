<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class SchoolSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Create Sultan Kudarat State University
        $sksu = \App\Models\School::create([
            'name' => 'Sultan Kudarat State University',
            'code' => 'SKSU',
            'description' => 'Sultan Kudarat State University is a state university in the Philippines. It was established in 1993 and is located in the province of Sultan Kudarat.',
            'address' => 'EJC Montilla, Tacurong City, Sultan Kudarat, Philippines',
            'status' => 'active',
        ]);

        // Create SKSU Campuses
        $campuses = [
            [
                'name' => 'ACCESS Campus (Main Campus)',
                'code' => 'ACCESS',
                'description' => 'The main campus of Sultan Kudarat State University located in Tacurong City.',
                'address' => 'EJC Montilla, Tacurong City, Sultan Kudarat, Philippines',
            ],
            [
                'name' => 'Isulan Campus',
                'code' => 'ISULAN',
                'description' => 'SKSU Isulan Campus located in Isulan, Sultan Kudarat.',
                'address' => 'Isulan, Sultan Kudarat, Philippines',
            ],
            [
                'name' => 'Bagumbayan Campus',
                'code' => 'BAGUMBAYAN',
                'description' => 'SKSU Bagumbayan Campus located in Bagumbayan, Sultan Kudarat.',
                'address' => 'Bagumbayan, Sultan Kudarat, Philippines',
            ],
            [
                'name' => 'Lutayan Campus',
                'code' => 'LUTAYAN',
                'description' => 'SKSU Lutayan Campus located in Lutayan, Sultan Kudarat.',
                'address' => 'Lutayan, Sultan Kudarat, Philippines',
            ],
            [
                'name' => 'Kalamansig Campus',
                'code' => 'KALAMANSIG',
                'description' => 'SKSU Kalamansig Campus located in Kalamansig, Sultan Kudarat.',
                'address' => 'Kalamansig, Sultan Kudarat, Philippines',
            ],
            [
                'name' => 'Palimbang Campus',
                'code' => 'PALIMBANG',
                'description' => 'SKSU Palimbang Campus located in Palimbang, Sultan Kudarat.',
                'address' => 'Palimbang, Sultan Kudarat, Philippines',
            ],
            [
                'name' => 'Tacurong Campus',
                'code' => 'TACURONG',
                'description' => 'SKSU Tacurong Campus located in Tacurong City, Sultan Kudarat.',
                'address' => 'Tacurong City, Sultan Kudarat, Philippines',
            ],
        ];

        foreach ($campuses as $campusData) {
            \App\Models\Campus::create([
                'school_id' => $sksu->id,
                'name' => $campusData['name'],
                'code' => $campusData['code'],
                'description' => $campusData['description'],
                'address' => $campusData['address'],
                'status' => 'active',
            ]);
        }
    }
}
