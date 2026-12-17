<?php

namespace Database\Seeders;

use App\Enums\SubmissionStatus;
use App\Models\Submission;
use App\Models\SubmissionStatusLog;
use App\Models\User;
use Illuminate\Database\Seeder;

/** Data contoh agar dashboard mahasiswa & admin tidak kosong saat dikembangkan. */
class DummyDataSeeder extends Seeder
{
    public function run(): void
    {
        $bayu = User::where('email', 'mahasiswa@repoku.test')->firstOrFail();
        $admin = User::where('email', 'admin@repoku.test')->firstOrFail();

        // Pengajuan milik Bayu, satu untuk tiap status penting
        $contoh = [
            [SubmissionStatus::Draft, 'Rancang Bangun Aplikasi Pengajuan Karya Ilmiah Berbasis Web'],
            [SubmissionStatus::Diajukan, 'Integrasi Repositori EPrints Menggunakan Protokol SWORD'],
            [SubmissionStatus::Revisi, 'Analisis Usability Sistem Informasi Akademik'],
        ];

        foreach ($contoh as [$status, $judul]) {
            $submission = Submission::factory()
                ->status($status)
                ->for($bayu, 'mahasiswa')
                ->create(['judul' => $judul]);

            $this->logHistory($submission, $bayu, $admin);
        }

        // Mahasiswa lain dengan pengajuan acak
        User::factory()->mahasiswa()->count(8)->create()->each(function (User $m) use ($admin) {
            $status = fake()->randomElement(SubmissionStatus::cases());
            $submission = Submission::factory()->status($status)->for($m, 'mahasiswa')->create();
            $this->logHistory($submission, $m, $admin);
        });
    }

    private function logHistory(Submission $s, User $mahasiswa, User $admin): void
    {
        if ($s->status === SubmissionStatus::Draft) {
            return;
        }

        SubmissionStatusLog::create([
            'submission_id' => $s->id, 'changed_by' => $mahasiswa->id,
            'from_status' => 'draft', 'to_status' => 'diajukan', 'note' => 'Pengajuan pertama',
        ]);

        if ($s->status !== SubmissionStatus::Diajukan) {
            $s->forceFill([
                'reviewed_by' => $admin->id,
                'reviewed_at' => now()->subDays(fake()->numberBetween(0, 5)),
                'catatan_admin' => $s->status === SubmissionStatus::Revisi ? 'Lengkapi abstrak dan lampirkan surat pernyataan.' : null,
            ])->save();

            SubmissionStatusLog::create([
                'submission_id' => $s->id, 'changed_by' => $admin->id,
                'from_status' => 'diajukan', 'to_status' => $s->status->value,
            ]);
        }
    }
}
