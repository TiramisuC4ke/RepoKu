<?php

namespace Database\Factories;

use App\Enums\JenisKarya;
use App\Enums\SubmissionStatus;
use App\Enums\SwordStatus;
use App\Models\Submission;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Submission>
 */
class SubmissionFactory extends Factory
{
    public function definition(): array
    {
        return [
            'mahasiswa_id' => User::factory()->mahasiswa(),
            'judul' => rtrim(fake()->sentence(8), '.'),
            'abstrak' => fake()->paragraphs(2, true),
            'kata_kunci' => implode(', ', fake()->words(4)),
            'jenis_karya' => JenisKarya::Skripsi,
            'pembimbing' => fake()->name(),
            'tahun' => fake()->numberBetween(2023, 2026),
            'status' => SubmissionStatus::Draft,
        ];
    }

    public function status(SubmissionStatus $status): static
    {
        return $this->state(function () use ($status) {
            $state = ['status' => $status];

            if ($status !== SubmissionStatus::Draft) {
                $state['submitted_at'] = fake()->dateTimeBetween('-30 days', '-1 day');
            }

            if ($status === SubmissionStatus::Dipublikasikan) {
                $state += [
                    'eprint_id' => fake()->unique()->numberBetween(1, 99999),
                    'eprint_status' => 'archive',
                    'sword_status' => SwordStatus::Terkirim,
                    'sword_attempts' => 1,
                    'sword_deposited_at' => now()->subDay(),
                ];
            }

            return $state;
        });
    }
}
